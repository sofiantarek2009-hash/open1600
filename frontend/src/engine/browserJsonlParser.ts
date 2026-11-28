/**
 * Local importer for a question-bank JSONL file (one JSON record per line:
 * {"id", "source", "raw"}), optionally gzipped. Everything runs in the browser;
 * nothing is uploaded and nothing is bundled with the app.
 *
 * Math records whose equations were exported as images (blank gaps in the text)
 * cannot be shown correctly, so they are skipped and counted in the warnings.
 */
import type { ArchetypeDef, Choice, Question, SectionId } from "../types";

const DOMAINS: Array<[string, string, string, SectionId]> = [
  ["Information and Ideas", "info_ideas", "Information and Ideas", "reading_writing"],
  ["Craft and Structure", "craft_structure", "Craft and Structure", "reading_writing"],
  ["Expression of Ideas", "expression_ideas", "Expression of Ideas", "reading_writing"],
  ["Standard English Conventions", "standard_english", "Standard English Conventions", "reading_writing"],
  ["Algebra", "algebra", "Algebra", "math"],
  ["Advanced Math", "advanced_math", "Advanced Math", "math"],
  ["Problem-Solving and Data Analysis", "problem_solving_data", "Problem-Solving and Data Analysis", "math"],
  ["Geometry and Trigonometry", "geometry_trig", "Geometry and Trigonometry", "math"],
];

// The source PDF splits some "rt" letter pairs ("repor ted"); rejoin the common stems.
const SPLIT_RT = /\b(Mar|[Rr]epor|[Pp]ar|[Vv]er|[Ii]nver|[Uu]ncer|[Ii]mpor|[Ss]uppor|[Ee]xpor|[Cc]er|[Ss]hor|[Ee]xper|[Ss]or|[Pp]or|[Aa]r|[Dd]ep|[Aa]ler|[Ee]ffor|[Ss]tar|[Ss]por|[Ss]ummar) (t[a-z]*)\b/g;
function fixSplit(t: string): string {
  return t.replace(SPLIT_RT, (_m, a, b) => a + b);
}

const HAS_GAP = /\s[,.?](\s|$)/;

export function isJsonlFile(name: string): boolean {
  return /\.(jsonl|ndjson)(\.gz)?$/i.test(name) || /\.gz$/i.test(name);
}

async function readText(file: File): Promise<string> {
  if (/\.gz$/i.test(file.name)) {
    const stream = file.stream().pipeThrough(new DecompressionStream("gzip"));
    return await new Response(stream).text();
  }
  return await file.text();
}

function pickArchetype(skill: string, domainId: string, archetypes: ArchetypeDef[]): { code: string; name: string } {
  const cands = archetypes.filter((a) => a.domain_id === domainId);
  const s = skill.toLowerCase();
  const words = s.split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
  let best: ArchetypeDef | undefined;
  let bestScore = 0;
  for (const a of cands) {
    const hay = `${a.name} ${(a as { skill?: string }).skill ?? ""}`.toLowerCase();
    const score = words.filter((w) => hay.includes(w)).length;
    if (score > bestScore) {
      best = a;
      bestScore = score;
    }
  }
  const pick = best ?? cands[0];
  return pick ? { code: pick.code, name: pick.name } : { code: "", name: "" };
}

export async function parseJsonlFileInBrowser(
  file: File,
  archetypes: ArchetypeDef[]
): Promise<{ questions: Question[]; warnings: string[] }> {
  const text = await readText(file);
  const questions: Question[] = [];
  let skippedImages = 0;
  let skippedOther = 0;

  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    let rec: { id?: string; raw?: string };
    try {
      rec = JSON.parse(line);
    } catch {
      skippedOther++;
      continue;
    }
    const raw = fixSplit((rec.raw ?? "").replace(/\r/g, ""));
    const id = rec.id ?? "";
    const header = /Difficulty\n(?:SAT\n)?([^\n]+)\n([\s\S]+?)\n(Easy|Medium|Hard)\nQuestion\n/.exec(raw);
    if (!id || !header) {
      skippedOther++;
      continue;
    }
    // Domain and skill names can wrap over several lines, so match on the joined text.
    const rest = header[2].replace(/\s*\n\s*/g, " ").trim();
    const difficulty = header[3] as Question["difficulty"];
    const dom = DOMAINS.find((d) => rest.toLowerCase().startsWith(d[0].toLowerCase()));
    if (!dom) {
      skippedOther++;
      continue;
    }
    const skill = rest.slice(dom[0].length).trim() || dom[2];
    if (dom[3] === "math" && HAS_GAP.test(raw)) {
      skippedImages++;
      continue;
    }
    const body = raw.slice(header.index + header[0].length);
    const ans = /Correct Answer:\s*([^\n]+)/.exec(body);
    if (!ans) {
      skippedOther++;
      continue;
    }
    const before = body.slice(0, ans.index);
    const after = body.slice(ans.index + ans[0].length);
    const rationale = after.replace(/^\s*Rationale\n/, "").replace(/\n/g, " ").replace(/\s+/g, " ").trim();
    const correct = ans[1].trim();

    let stem = before;
    const choices: Choice[] = [];
    const split = before.split(/\nAnswer\n/);
    if (split.length === 2) {
      stem = split[0];
      const parts = split[1].split(/(?:^|\n)([A-D])\.\s+/).slice(1);
      for (let i = 0; i + 1 < parts.length; i += 2) {
        choices.push({ label: parts[i], text: parts[i + 1].replace(/\n/g, " ").replace(/\s+/g, " ").trim() });
      }
    }
    const isMcq = choices.length === 4;
    if (!isMcq && /^[A-D]$/.test(correct)) {
      skippedImages++;
      continue;
    }
    const stemLines = stem.split("\n").map((l) => l.trim()).filter(Boolean);
    let passage = "";
    let prompt = stemLines.join(" ");
    if (dom[3] === "reading_writing" && stemLines.length > 1) {
      let qi = -1;
      for (let i = stemLines.length - 1; i >= 0; i--) {
        if (/^(Which|What|Based on|According|The (student|writer)|Given)/i.test(stemLines[i])) {
          qi = i;
          break;
        }
      }
      if (qi > 0) {
        passage = stemLines.slice(0, qi).join(" ");
        prompt = stemLines.slice(qi).join(" ");
      }
    }
    const arch = pickArchetype(skill, dom[1], archetypes);
    questions.push({
      id: `cb_${id}`,
      source: "college_board_qb",
      assessment: "SAT",
      section: dom[3],
      domain_id: dom[1],
      domain_name: dom[2],
      skill,
      archetype_code: arch.code,
      archetype_name: arch.name,
      module_tier: difficulty === "Hard" ? "module_2_hard" : difficulty === "Easy" ? "module_1" : "both",
      is_non_official: false,
      difficulty,
      question_type: isMcq ? "mcq" : "spr",
      passage,
      prompt,
      choices,
      correct_answer: correct,
      accepted_answers: [correct],
      rationale: rationale || "No rationale in the imported file.",
      trap_analysis: {},
      desmos_tip: "",
      desmos_expressions: [],
      rule_tag: arch.code ? `${arch.code}: ${arch.name}` : dom[2],
      has_visual: /figure|graph|table|scatterplot/i.test(prompt),
      image_path: "",
      rationale_image_path: "",
      source_pdf: file.name,
      is_bluebook_active: false,
      bookmarked: false,
      user_notes: "",
      gemini_notes: "",
    } as Question);
  }

  const warnings: string[] = [];
  if (skippedImages) warnings.push(`${skippedImages} math questions skipped: their equations are images in the source, so the text is incomplete.`);
  if (skippedOther) warnings.push(`${skippedOther} records skipped (unrecognized format).`);
  return { questions, warnings };
}
