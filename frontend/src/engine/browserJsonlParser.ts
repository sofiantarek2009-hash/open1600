/**
 * Local importer for a question-bank JSONL file (one JSON record per line:
 * {"id", "source", "raw"}), optionally gzipped. Everything runs in the browser;
 * nothing is uploaded and nothing is bundled with the app.
 *
 * Math records whose equations exist only as PDF vector drawings (blank gaps in
 * text-only JSONL exports) are skipped with a clear prompt to drop the original
 * College Board PDF directly instead so 100% of math equations render cleanly.
 */
import type { ArchetypeDef, Choice, Question, SectionId } from "../types";
import {
  extractAcceptedAnswersFromBlock,
  extractTrapsFromRationale,
  fixPdfSplitGlyphs,
  matchArchetypeForSkill,
  normalizeCbSkillName,
} from "./browserPdfParser";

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
    const raw = fixPdfSplitGlyphs((rec.raw ?? "").replace(/\r/g, ""));
    const id = rec.id ?? "";
    const header = /Difficulty\n(?:SAT\n)?([^\n]+)\n([\s\S]+?)\n(Easy|Medium|Hard)\nQuestion\n/.exec(raw);
    if (!id || !header) {
      skippedOther++;
      continue;
    }
    const rest = header[2].replace(/\s*\n\s*/g, " ").trim();
    const difficulty = header[3] as Question["difficulty"];
    const dom = DOMAINS.find((d) => rest.toLowerCase().startsWith(d[0].toLowerCase()));
    if (!dom) {
      skippedOther++;
      continue;
    }
    const skill = normalizeCbSkillName(rest.slice(dom[0].length).trim() || dom[2], dom[2], raw);
    if (dom[3] === "math" && HAS_GAP.test(raw)) {
      skippedImages++;
      continue;
    }

    const body = raw.slice(header.index + header[0].length);
    const ans = /Correct\s*Answer:\s*([^\n]+)/i.exec(body);
    const ratSplit = /\nRationale\b/i.exec(body);

    const splitIdx = ans ? ans.index : ratSplit ? ratSplit.index : -1;
    if (splitIdx < 0) {
      skippedOther++;
      continue;
    }

    const before = body.slice(0, splitIdx);
    const afterRaw = body.slice(splitIdx + (ans ? ans[0].length : 0));
    const rationale = afterRaw
      .replace(/^\s*Rationale\b[:\s]*/i, "")
      .replace(/\n/g, " ")
      .replace(/\s+/g, " ")
      .trim();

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
    const qType: "mcq" | "spr" = isMcq ? "mcq" : dom[3] === "math" ? "spr" : "mcq";

    const { correct, accepted } = extractAcceptedAnswersFromBlock(ans ? ans[1].trim() : "", rationale, qType);
    if (!correct) {
      skippedImages++;
      continue;
    }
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
        if (/^(Which|What|Based on|According|The (student|writer)|Given|Why|How)/i.test(stemLines[i])) {
          qi = i;
          break;
        }
      }
      if (qi > 0) {
        passage = stemLines.slice(0, qi).join(" ");
        prompt = stemLines.slice(qi).join(" ");
      }
    }

    const arch = matchArchetypeForSkill(skill, dom[1], `${passage} ${prompt}`, archetypes);
    const traps = extractTrapsFromRationale(rationale, correct);

    questions.push({
      id: id.trim().toLowerCase(),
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
      question_type: qType,
      passage,
      prompt,
      choices,
      correct_answer: correct,
      accepted_answers: accepted,
      rationale: rationale || "No rationale in the imported file.",
      trap_analysis: traps,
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
  if (skippedImages) {
    warnings.push(
      `${skippedImages} Math questions in this text-only JSONL were skipped because equations in the source PDF are graphics. Drop your College Board Math PDF file directly here instead to render 100% of math questions.`
    );
  }
  if (skippedOther) warnings.push(`${skippedOther} records skipped (unrecognized format).`);
  return { questions, warnings };
}
