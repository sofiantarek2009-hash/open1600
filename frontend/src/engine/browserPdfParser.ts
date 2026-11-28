/**
 * Browser-Native College Board Question Bank PDF Parser (`pdfjs-dist`).
 * Runs 100% locally in the user's browser — works on Vercel static hosting with zero backend uploads.
 */

import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { ArchetypeDef, Choice, Question, SectionId } from "../types";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const DOMAIN_NAME_TO_ID: Array<[RegExp, string, string, SectionId]> = [
  [/information and ideas/i, "info_ideas", "Information and Ideas", "reading_writing"],
  [/craft and structure/i, "craft_structure", "Craft and Structure", "reading_writing"],
  [/expression of ideas/i, "expression_ideas", "Expression of Ideas", "reading_writing"],
  [/standard english/i, "standard_english", "Standard English Conventions", "reading_writing"],
  [/problem[- ]solving.*data/i, "problem_solving_data", "Problem-Solving and Data Analysis", "math"],
  [/geometry.*trigonometry/i, "geometry_trig", "Geometry and Trigonometry", "math"],
  [/advanced math/i, "advanced_math", "Advanced Math", "math"],
  [/\balgebra\b/i, "algebra", "Algebra", "math"],
];

function detectDomain(text: string): { id: string; name: string; section: SectionId } {
  for (const [rx, id, name, section] of DOMAIN_NAME_TO_ID) {
    if (rx.test(text)) return { id, name, section };
  }
  return { id: "algebra", name: "Algebra", section: "math" };
}

function classifyFallbackArchetype(
  text: string,
  domainId: string,
  archetypes: ArchetypeDef[]
): { code: string; name: string } {
  const lower = text.toLowerCase();
  const candidates = archetypes.filter((a) => a.domain_id === domainId);
  if (candidates.length === 0) return { code: "", name: "" };

  for (const arch of candidates) {
    const words = arch.name
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4);
    if (words.some((w) => lower.includes(w))) {
      return { code: arch.code, name: arch.name };
    }
  }
  return { code: candidates[0].code, name: candidates[0].name };
}

export async function parsePdfFileInBrowser(
  file: File,
  archetypes: ArchetypeDef[]
): Promise<{ questions: Question[]; warnings: string[] }> {
  const warnings: string[] = [];
  const buf = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
  const pdf = await loadingTask.promise;

  const pageTexts: string[] = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    const strings = tc.items
      .map((item) => ("str" in item ? item.str : ""))
      .filter(Boolean);
    pageTexts.push(strings.join(" "));
  }

  const fullText = pageTexts.join("\n---PAGE---\n");
  const isLinear = /nonadaptive|linear\s+sat\s+practice/i.test(fullText);

  // Split by College Board Question ID markers
  const blockRx = /(?:Question ID\s*([a-f0-9]{6,10})|ID:\s*([a-f0-9]{6,10}))/gi;
  const matches = Array.from(fullText.matchAll(blockRx));
  const questions: Question[] = [];

  if (matches.length === 0) {
    warnings.push(
      `No standard College Board Question IDs found in ${file.name}. Try exporting directly from satsuitequestionbank.collegeboard.org.`
    );
    return { questions, warnings };
  }

  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const rawId = (m[1] || m[2] || "").trim();
    const startIdx = m.index ?? 0;
    const endIdx = i + 1 < matches.length ? (matches[i + 1].index ?? fullText.length) : fullText.length;
    const chunk = fullText.slice(startIdx, endIdx).replace(/---PAGE---/g, "\n").trim();

    const dom = detectDomain(chunk);
    const diffMatch = /\bDifficulty\s*:?\s*(Easy|Medium|Hard)\b/i.exec(chunk);
    const difficulty = (
      diffMatch
        ? diffMatch[1].charAt(0).toUpperCase() + diffMatch[1].slice(1).toLowerCase()
        : "Medium"
    ) as Question["difficulty"];

    const ansMatch = /Correct Answer\s*:?\s*([A-D]|[+-]?\d+(?:\/\d+|\.\d+)?)/i.exec(chunk);
    const correctAnswer = ansMatch ? ansMatch[1].trim() : "";

    const ratMatch = /Rationale\s*:?\s*([\s\S]+?)(?:Question Difficulty|$)/i.exec(chunk);
    const rationale = ratMatch ? ratMatch[1].trim().slice(0, 1800) : "";

    // Extract prompt before choices / Correct Answer
    const answerSplit = chunk.split(/Correct Answer|Rationale/i)[0] || chunk;
    const choiceMatches = Array.from(
      answerSplit.matchAll(/\b([A-D])[.)]\s+([\s\S]+?)(?=\b[A-D][.)]\s+|$)/g)
    );
    const choices: Choice[] = [];
    if (choiceMatches.length >= 4) {
      for (const cm of choiceMatches.slice(0, 4)) {
        choices.push({ label: cm[1].toUpperCase(), text: cm[2].trim().replace(/\s+/g, " ") });
      }
    }

    let stemText = answerSplit;
    if (choices.length === 4 && choiceMatches[0]?.index !== undefined) {
      stemText = answerSplit.slice(0, choiceMatches[0].index);
    }
    stemText = stemText
      .replace(/Question ID\s*[a-f0-9]+/gi, "")
      .replace(/Assessment\s+SAT\s+Test[\s\S]{0,160}?Difficulty\s*(?:Easy|Medium|Hard)?/i, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!stemText) continue;

    const arch = classifyFallbackArchetype(chunk, dom.id, archetypes);
    const qType: "mcq" | "spr" = choices.length === 4 ? "mcq" : "spr";

    questions.push({
      id: `cb_${rawId}`,
      source: isLinear ? "college_board_linear" : "college_board_qb",
      assessment: "SAT",
      section: dom.section,
      domain_id: dom.id,
      domain_name: dom.name,
      skill: arch.name || dom.name,
      archetype_code: arch.code,
      archetype_name: arch.name,
      module_tier: difficulty === "Hard" ? "module_2_hard" : difficulty === "Easy" ? "module_1" : "both",
      is_non_official: false,
      difficulty,
      question_type: qType,
      passage: "",
      prompt: stemText,
      choices,
      correct_answer: correctAnswer || (qType === "mcq" ? "A" : "0"),
      accepted_answers: correctAnswer ? [correctAnswer] : ["0"],
      rationale: rationale || "See official College Board answer rationale.",
      trap_analysis: {},
      desmos_tip: "",
      desmos_expressions: [],
      rule_tag: arch.code ? `${arch.code}: ${arch.name}` : dom.name,
      has_visual: /figure not drawn to scale|shown in the table|graph of/i.test(chunk),
      image_path: "",
      rationale_image_path: "",
      source_pdf: file.name,
      is_bluebook_active: isLinear,
      bookmarked: false,
      user_notes: "",
      gemini_notes: "",
    });
  }

  return { questions, warnings };
}
