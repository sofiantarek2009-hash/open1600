/**
 * Browser-Native College Board Question Bank & Linear Practice Test PDF Parser (`pdfjs-dist`).
 * Runs 100% locally in the user's browser — works on Vercel static hosting with zero backend uploads.
 *
 * Features:
 * - Column-aware table metadata parsing (handles multi-line wrapped Domain & Skill names cleanly)
 * - Exact page-span coordinate tracking (`stem_spans` strictly above answers/rationales, `rationale_spans` below)
 * - Vector math & diagram detection + persistent IndexedDB PDF blob caching for instant crisp HiDPI rendering
 * - 3-tier answer extraction including SPR rationales without a "Correct Answer:" header line
 * - Automatic extraction of `trap_analysis` ("Choice X is incorrect...") from CB rationales
 */

import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { ArchetypeDef, Choice, PdfPageSpan, Question, SectionId } from "../types";
import { savePdfBlob } from "./importedBankStore";

if (typeof window !== "undefined") {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

export interface PdfParseProgress {
  filename: string;
  page: number;
  totalPages: number;
  parsed: number;
  stage: string;
}

interface PositionedSpan {
  x: number;
  xEnd: number;
  yBase: number;
  y0: number;
  y1: number;
  str: string;
}

interface PositionedLine {
  page: number; // 0-based page index
  y0: number;
  y1: number;
  x0: number;
  text: string;
  spans: PositionedSpan[];
}

const DOMAIN_DEFS: Array<[string, string, string, SectionId, RegExp]> = [
  ["Information and Ideas", "info_ideas", "Information and Ideas", "reading_writing", /information\s+and\s+ideas/i],
  ["Craft and Structure", "craft_structure", "Craft and Structure", "reading_writing", /craft\s+and\s+structure/i],
  ["Expression of Ideas", "expression_ideas", "Expression of Ideas", "reading_writing", /expression\s+of\s+ideas/i],
  ["Standard English Conventions", "standard_english", "Standard English Conventions", "reading_writing", /standard\s+english/i],
  ["Algebra", "algebra", "Algebra", "math", /\balgebra\b/i],
  ["Advanced Math", "advanced_math", "Advanced Math", "math", /advanced\s+math/i],
  ["Problem-Solving and Data Analysis", "problem_solving_data", "Problem-Solving and Data Analysis", "math", /problem[- ]solving.*data/i],
  ["Geometry and Trigonometry", "geometry_trig", "Geometry and Trigonometry", "math", /geometry.*trig/i],
];

// PDF glyph kerning occasionally injects a space inside "rt" ligatures ("repor ted", "proper ty").
const SPLIT_RT_RE =
  /\b(Mar|[Rr]epor|[Pp]ar|[Vv]er|[Ii]nver|[Uu]ncer|[Ii]mpor|[Ss]uppor|[Ee]xpor|[Cc]er|[Ss]hor|[Ee]xper|[Ss]or|[Pp]or|[Pp]ropor|[Aa]r|[Dd]ep|[Aa]ler|[Ee]ffor|[Ss]tar|[Ss]por|[Ss]ummar|[Cc]our) (t[a-z]*)\b/g;

export function fixPdfSplitGlyphs(text: string): string {
  return text.replace(SPLIT_RT_RE, (_m, a, b) => `${a}${b}`).replace(/\u00a0/g, " ");
}

const CANONICAL_CB_SKILLS: Array<[RegExp, string]> = [
  [/^cross[- ]text connections$/i, "Cross-Text Connections"],
  [/^words in context$/i, "Words in Context"],
  [/^text structure and purpose$/i, "Text Structure and Purpose"],
  [/^central ideas and details$/i, "Central Ideas and Details"],
  [/^inferences$/i, "Inferences"],
  [/^command of evidence:\s*quantitative$/i, "Command of Evidence: Quantitative"],
  [/^command of evidence:\s*textual$/i, "Command of Evidence: Textual"],
  [/^command of evidence$/i, "Command of Evidence"],
  [/^rhetorical synthesis$/i, "Rhetorical Synthesis"],
  [/^transitions$/i, "Transitions"],
  [/^boundaries$/i, "Boundaries"],
  [/^form,\s*structure,\s*and\s*sense$/i, "Form, Structure, and Sense"],
  [/^linear equations in one variable$/i, "Linear equations in one variable"],
  [/^linear equations in two variables$/i, "Linear equations in two variables"],
  [/^linear functions$/i, "Linear functions"],
  [/^linear inequalities in one or two variables$/i, "Linear inequalities in one or two variables"],
  [/^systems of two linear equations in two variables$/i, "Systems of two linear equations in two variables"],
  [/^equivalent expressions$/i, "Equivalent expressions"],
  [/^nonlinear equations in one variable and systems of equations in two variables$/i, "Nonlinear equations in one variable and systems of equations in two variables"],
  [/^nonlinear equations in one variable$/i, "Nonlinear equations in one variable"],
  [/^systems of equations in two variables$/i, "Systems of equations in two variables"],
  [/^nonlinear functions$/i, "Nonlinear functions"],
  [/^area and volume$/i, "Area and volume"],
  [/^circles$/i, "Circles"],
  [/^lines,\s*angles,\s*and\s*triangles$/i, "Lines, angles, and triangles"],
  [/^right triangles and trigonometry$/i, "Right triangles and trigonometry"],
  [/^ratios,\s*rates,\s*proportional relationships,\s*and units$/i, "Ratios, rates, proportional relationships, and units"],
  [/^percentages$/i, "Percentages"],
  [/^probability and conditional probability$/i, "Probability and conditional probability"],
  [/^inference from sample statistics and margin of error$/i, "Inference from sample statistics and margin of error"],
  [/^one-variable data/i, "One-variable data: Distributions and measures of center and spread"],
  [/^two-variable data/i, "Two-variable data: Models and scatterplots"],
  [/^evaluating statistical claims/i, "Evaluating statistical claims: Observational studies and experiments"],
];

export function normalizeCbSkillName(rawSkill: string, domainName: string, chunkText = ""): string {
  const cleaned = fixPdfSplitGlyphs(rawSkill || "").replace(/\s+/g, " ").trim();
  if (!cleaned) return domainName;
  for (const [rx, canonical] of CANONICAL_CB_SKILLS) {
    if (rx.test(cleaned)) {
      if (canonical === "Command of Evidence" && chunkText) {
        return /\b(table|graph|chart|figure|plot|bar|survey|data from)\b/i.test(chunkText)
          ? "Command of Evidence: Quantitative"
          : "Command of Evidence: Textual";
      }
      return canonical;
    }
  }
  return cleaned;
}

function joinSpansTightly(spans: PositionedSpan[]): string {
  if (spans.length === 0) return "";
  const sorted = [...spans].sort((a, b) => a.x - b.x);
  let out = "";
  let prevEnd = -1e9;
  for (const sp of sorted) {
    const clean = sp.str;
    if (!clean.trim()) continue;
    const trimmed = clean.trim();
    if (!out) {
      out = trimmed;
    } else if (sp.x - prevEnd > 2.2) {
      out += ` ${trimmed}`;
    } else {
      out += trimmed;
    }
    prevEnd = Math.max(prevEnd, sp.xEnd > sp.x ? sp.xEnd : sp.x + clean.length * 4.2);
  }
  return fixPdfSplitGlyphs(out.replace(/\s+/g, " ").trim());
}

export function extractTrapsFromRationale(rationale: string, correctAnswer: string): Record<string, string> {
  const traps: Record<string, string> = {};
  if (!rationale) return traps;
  const rx = /(?:Choice|Option)\s+([A-D])\s+(?:is\s+incorrect|fails|does\s+not)([\s\S]+?)(?=(?:Choice|Option)\s+[A-D]\s+(?:is\s+(?:correct|incorrect)|fails|does\s+not)|Alternate\s+approach|$)/gi;
  let m: RegExpExecArray | null;
  while ((m = rx.exec(rationale)) !== null) {
    const lbl = m[1].toUpperCase();
    if (lbl === correctAnswer.toUpperCase()) continue;
    const sentence = m[0].replace(/\s+/g, " ").trim();
    if (sentence.length > 15) {
      traps[lbl] = sentence;
    }
  }
  return traps;
}

export function extractAcceptedAnswersFromBlock(
  rawCorrectLine: string,
  rationale: string,
  qType: "mcq" | "spr"
): { correct: string; accepted: string[] } {
  const parseList = (raw: string): string[] => {
    const protectedCommas = raw.replace(/(?<=\d),(?=\d{3}\b)/g, "__COMMA__");
    const tokens = protectedCommas
      .split(/\s*(?:,|;|\bor\b|\band\b)\s*/i)
      .map((t) => t.replace(/__COMMA__/g, ",").replace(/\s*\([^)]*\)\s*$/, "").trim())
      .filter((t) => Boolean(t) && /^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+|\/\d+)?$|^[+-]?\.\d+$/.test(t));
    return Array.from(new Set(tokens));
  };

  const cleanLine = rawCorrectLine.trim();
  if (cleanLine) {
    if (qType === "mcq") {
      const mMcq = /^([A-D])\b/i.exec(cleanLine);
      if (mMcq) {
        const l = mMcq[1].toUpperCase();
        return { correct: l, accepted: [l] };
      }
    }
    const list = parseList(cleanLine);
    if (list.length > 0) {
      return { correct: list[0], accepted: list };
    }
    return { correct: cleanLine, accepted: [cleanLine] };
  }

  // Fallback for the ~81 CB Math SPR PDF pages that omit "Correct Answer:" and put the values inside Rationale
  if (qType === "mcq") {
    const mChoice = /\bChoice\s+([A-D])\s+is\s+correct\b/i.exec(rationale);
    if (mChoice) {
      const l = mChoice[1].toUpperCase();
      return { correct: l, accepted: [l] };
    }
  }

  const mNote = /Note\s+that\s+([^;!\n]{1,65}?)\s+(?:is\s+an\s+example|are\s+examples)\s+of\s+ways\s+to\s+enter\s+a\s+correct\s+answer/i.exec(rationale);
  if (mNote) {
    const list = parseList(mNote[1]);
    if (list.length > 0) {
      return { correct: list[0], accepted: list };
    }
  }

  const mThe = /The\s+correct\s+answer\s+is\s+([A-D]\b|[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+|\/\d+)?|[+-]?\.\d+)(?!\d)/i.exec(rationale);
  if (mThe) {
    const val = mThe[1].trim();
    if (val) {
      return { correct: val, accepted: [val] };
    }
  }

  return { correct: "", accepted: [] };
}

function pickDeterministicArchetypeCode(skill: string, domainId: string, chunkText: string): string | null {
  const s = normalizeCbSkillName(skill, domainId, chunkText).toLowerCase().trim();
  const txt = chunkText.toLowerCase();

  // Algebra (exact/non-overlapping checks so "nonlinear" and "systems" never collide)
  if (s === "linear equations in one variable") {
    return /absolute value|\|\s*[^|]+\|/.test(txt) ? "A3" : "A1";
  }
  if (s.startsWith("systems of two linear equations")) {
    return /no solution|infinitely many|\bconstant\b|value of [a-z] for which/.test(txt) ? "A2" : "A7";
  }
  if (s === "linear equations in two variables") return "A6";
  if (s === "linear functions") {
    return /\b(table|ordered pair|passes through|f\(\d|points\s*\()/.test(txt) ? "A5" : "A4";
  }
  if (s.startsWith("linear inequalities")) return "A8";

  // Advanced Math
  if (s === "equivalent expressions") {
    return /radical|square root|cube root|fractional exponent|rational exponent|\^\{\s*\\frac/.test(txt) ? "M2" : "M1";
  }
  if (s.startsWith("nonlinear equations") || s.startsWith("systems of equations")) {
    if (domainId === "advanced_math" || s.startsWith("nonlinear") || s.startsWith("systems of equations")) {
      if (/\bsystem|intersect|xy-plane/.test(txt) && s !== "nonlinear equations in one variable") return "M7";
      if (/no real|one real|two real|distinct real|exactly one real|discriminant/.test(txt)) return "M5";
      if (/for all values|for all real|identity|is equivalent to/.test(txt)) return "M6";
      if (/extraneous|square root|cube root|radical|\bdenominator/.test(txt)) return "M4";
      return s.startsWith("systems of equations") ? "M7" : "M3";
    }
  }
  if (s === "nonlinear functions") {
    return /exponential|growth|decay|doubles|triples|halves|compound|every \d+ (year|month|day|hour)/.test(txt) ? "M9" : "M8";
  }

  // Problem-Solving & Data Analysis
  if (s.startsWith("ratios, rates")) return "S1";
  if (s === "percentages") return "S2";
  if (s.startsWith("one-variable data")) return "S3";
  if (s.startsWith("two-variable data")) return "S4";
  if (s.startsWith("probability")) return "S5";
  if (s.startsWith("inference from sample") || s.includes("margin of error")) return "S6";
  if (s.startsWith("evaluating statistical claims") || s.startsWith("observational studies")) return "S7";

  // Geometry & Trigonometry
  if (s === "area and volume") {
    return /\bscale\b|doubled|tripled|times as large|similar solids|inscribed|ratio of/.test(txt) ? "G2" : "G1";
  }
  if (s === "lines, angles, and triangles") {
    return /\bsimilar\b|correspond|proportional/.test(txt) ? "G4" : "G3";
  }
  if (s === "right triangles and trigonometry") {
    return /\b(sin|cos|tan|sine|cosine|tangent|complementary)\b/.test(txt) ? "G6" : "G5";
  }
  if (s === "circles") {
    return /\b(arc|radian|sector|central angle|circumference)\b/.test(txt) ? "G8" : "G7";
  }

  // Reading & Writing
  if (s === "boundaries") {
    return /\bcolon\b|—|--|nonessential|appositive/.test(txt) ? "E2" : "E1";
  }
  if (s.startsWith("form, structure")) {
    if (/^(?:having|being|while|although|when|after|before|despite|known|born|built|using)\b/i.test(chunkText.trim())) return "E5";
    return /\b(are|were|have|has|is|was)\b/.test(txt) ? "E3" : "E4";
  }
  if (s === "transitions") return "X1";
  if (s === "rhetorical synthesis") return "X2";
  if (s.startsWith("central ideas")) return "I1";
  if (s === "inferences") return "I2";
  if (s.startsWith("command of evidence")) {
    return s.includes("quantitative") || /\b(table|graph|chart|figure|plot|bar|survey|data from)\b/.test(txt) ? "I4" : "I3";
  }
  if (s === "words in context") return "C1";
  if (s.startsWith("text structure")) return "C2";
  if (s.startsWith("cross-text")) return "C3";

  return null;
}

export function matchArchetypeForSkill(
  skill: string,
  domainId: string,
  chunkText: string,
  archetypes: ArchetypeDef[]
): { code: string; name: string } {
  const candidates = archetypes.filter((a) => a.domain_id === domainId);
  if (candidates.length === 0) return { code: "", name: "" };

  const exactCode = pickDeterministicArchetypeCode(skill, domainId, chunkText);
  if (exactCode) {
    const found = archetypes.find((a) => a.code === exactCode);
    if (found) return { code: found.code, name: found.name };
  }

  const normSkill = normalizeCbSkillName(skill, domainId, chunkText)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ");
  const skillWords = normSkill.split(/\s+/).filter((w) => w.length >= 4);
  const fullLower = `${skill} ${chunkText.slice(0, 600)}`.toLowerCase();

  let best = candidates[0];
  let bestScore = -1;

  for (const arch of candidates) {
    const aSkill = arch.skill.toLowerCase();
    const aName = arch.name.toLowerCase();
    let score = 0;

    if (normSkill && aSkill && (normSkill.includes(aSkill) || aSkill.includes(normSkill.trim()))) {
      score += 20;
    }
    for (const w of skillWords) {
      if (aSkill.includes(w)) score += 4;
      if (aName.includes(w)) score += 3;
      if (arch.how_to_spot.toLowerCase().includes(w)) score += 1;
    }
    const nameWords = aName.split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
    for (const nw of nameWords) {
      if (fullLower.includes(nw)) score += 1.5;
    }
    if (score > bestScore) {
      bestScore = score;
      best = arch;
    }
  }

  return { code: best.code, name: best.name };
}

export function reclassifyQuestionTopic(q: Question, archetypes: ArchetypeDef[]): Question {
  const cleanSkill = normalizeCbSkillName(q.skill || q.domain_name, q.domain_name, `${q.passage} ${q.prompt} ${q.rationale}`);
  const arch = matchArchetypeForSkill(cleanSkill, q.domain_id, `${q.passage} ${q.prompt} ${q.rationale}`, archetypes);
  if (q.skill === cleanSkill && q.archetype_code === arch.code && q.archetype_name === arch.name) {
    return q;
  }
  return {
    ...q,
    skill: cleanSkill,
    archetype_code: arch.code,
    archetype_name: arch.name,
    rule_tag: arch.code ? `${arch.code}: ${arch.name}` : cleanSkill || q.domain_name,
  };
}

function detectDomainAndSkillFromHeader(
  headerLines: PositionedLine[],
  fallbackText: string
): { domainId: string; domainName: string; section: SectionId; skill: string; difficulty: Question["difficulty"] } {
  // Check column coordinates from header ("Assessment / Test / Domain / Skill / Difficulty")
  let colTestX = 135;
  let colDomX = 250;
  let colSkillX = 365;
  let colDiffX = 480;

  for (const ln of headerLines) {
    for (const sp of ln.spans) {
      const t = sp.str.trim().toLowerCase();
      if (t === "domain") colDomX = sp.x - 10;
      else if (t === "skill") colSkillX = sp.x - 10;
      else if (t === "difficulty") colDiffX = sp.x - 10;
      else if (t === "test" || (t === "t" && ln.text.toLowerCase().includes("assessment"))) colTestX = sp.x - 10;
    }
  }

  const testSpans: PositionedSpan[] = [];
  const domSpans: PositionedSpan[] = [];
  const skillSpans: PositionedSpan[] = [];
  const diffSpans: PositionedSpan[] = [];

  for (const ln of headerLines) {
    const low = ln.text.toLowerCase();
    if (/question\s*id\b/.test(low) || (low.includes("assessment") && low.includes("difficulty"))) {
      continue;
    }
    for (const sp of ln.spans) {
      if (!sp.str.trim()) continue;
      if (sp.x >= colDiffX) diffSpans.push(sp);
      else if (sp.x >= colSkillX) skillSpans.push(sp);
      else if (sp.x >= colDomX) domSpans.push(sp);
      else if (sp.x >= colTestX) testSpans.push(sp);
    }
  }

  const groupColText = (spans: PositionedSpan[]) => {
    if (!spans.length) return "";
    const byY = new Map<number, PositionedSpan[]>();
    for (const sp of spans) {
      const ky = Math.round(sp.yBase / 5) * 5;
      const arr = byY.get(ky) || [];
      arr.push(sp);
      byY.set(ky, arr);
    }
    return Array.from(byY.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([, row]) => joinSpansTightly(row))
      .filter(Boolean)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
  };

  const colTest = groupColText(testSpans);
  const colDom = groupColText(domSpans);
  const colSkill = groupColText(skillSpans);
  const colDiff = groupColText(diffSpans);
  const fullHdr = headerLines.map((l) => l.text).join(" ");

  let matchedDom = DOMAIN_DEFS.find((d) => colDom && d[4].test(colDom));
  if (!matchedDom) {
    matchedDom = DOMAIN_DEFS.find((d) => d[4].test(fullHdr));
  }
  if (!matchedDom) {
    matchedDom = DOMAIN_DEFS.find((d) => d[4].test(fallbackText));
  }
  const sectionHint: SectionId = /reading/i.test(`${colTest} ${fullHdr}`)
    ? "reading_writing"
    : /math/i.test(`${colTest} ${fullHdr}`)
    ? "math"
    : matchedDom?.[3] || "math";

  const finalDom =
    matchedDom ||
    (sectionHint === "reading_writing" ? DOMAIN_DEFS[0] : DOMAIN_DEFS[4]);

  const diffMatch = /\b(Easy|Medium|Hard)\b/i.exec(`${colDiff} ${fullHdr}`);
  const difficulty = (
    diffMatch
      ? diffMatch[1].charAt(0).toUpperCase() + diffMatch[1].slice(1).toLowerCase()
      : "Medium"
  ) as Question["difficulty"];

  return {
    domainId: finalDom[1],
    domainName: finalDom[2],
    section: finalDom[3],
    skill: normalizeCbSkillName(colSkill || finalDom[2], finalDom[2], fallbackText),
    difficulty,
  };
}

function linesToPageSpans(lines: PositionedLine[], startYOverride?: { page: number; y0: number }, endYOverride?: { page: number; y1: number }): PdfPageSpan[] {
  if (lines.length === 0) return [];
  const byPage = new Map<number, { y0: number; y1: number }>();
  for (const ln of lines) {
    const cur = byPage.get(ln.page);
    if (!cur) {
      byPage.set(ln.page, { y0: ln.y0, y1: ln.y1 });
    } else {
      cur.y0 = Math.min(cur.y0, ln.y0);
      cur.y1 = Math.max(cur.y1, ln.y1);
    }
  }
  if (startYOverride) {
    const cur = byPage.get(startYOverride.page);
    if (cur) cur.y0 = Math.min(cur.y0, startYOverride.y0);
    else byPage.set(startYOverride.page, { y0: startYOverride.y0, y1: startYOverride.y0 + 80 });
  }
  if (endYOverride) {
    const cur = byPage.get(endYOverride.page);
    if (cur) cur.y1 = Math.max(cur.y1, endYOverride.y1);
  }
  return Array.from(byPage.entries())
    .sort((a, b) => a[0] - b[0])
    .filter(([, r]) => r.y1 > r.y0 + 2)
    .map(([page, r]) => ({ page, y0: Math.max(0, r.y0), y1: r.y1 }));
}

function splitRwPassageAndPrompt(stemLines: string[], section: SectionId): { passage: string; prompt: string } {
  const joined = stemLines.join("\n").trim();
  if (!joined) return { passage: "", prompt: "Refer to the attached PDF question above." };
  if (section !== "reading_writing") {
    return { passage: "", prompt: stemLines.join(" ").replace(/\s+/g, " ").trim() };
  }

  for (let i = stemLines.length - 1; i >= 1; i--) {
    if (/^(Which|What|Based on|According|The student|Why does|How does|In the text|It can reasonably)/i.test(stemLines[i].trim())) {
      const passage = stemLines.slice(0, i).join(" ").replace(/\s+/g, " ").trim();
      const prompt = stemLines.slice(i).join(" ").replace(/\s+/g, " ").trim();
      if (passage.length > 20) return { passage, prompt };
    }
  }
  return { passage: "", prompt: stemLines.join(" ").replace(/\s+/g, " ").trim() };
}

export async function parsePdfFileInBrowser(
  file: File,
  archetypes: ArchetypeDef[],
  onProgress?: (info: PdfParseProgress) => void
): Promise<{ questions: Question[]; warnings: string[]; pdfKey: string }> {
  const warnings: string[] = [];
  const rawBytes = await file.arrayBuffer();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const pdfKey = `pdf_${safeName}_${rawBytes.byteLength}`;

  // Cache the intact ArrayBuffer in IndexedDB before transferring a slice to pdf.js
  await savePdfBlob(pdfKey, file.name, rawBytes);

  onProgress?.({ filename: file.name, page: 0, totalPages: 1, parsed: 0, stage: "Opening PDF..." });

  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(rawBytes.slice(0)), verbosity: 0 });
  const pdf = await loadingTask.promise;
  const totalPages = pdf.numPages;

  const allLines: PositionedLine[] = [];
  for (let p = 1; p <= totalPages; p++) {
    const page = await pdf.getPage(p);
    const vp = page.getViewport({ scale: 1.0 });
    const tc = await page.getTextContent();

    const rowBuckets = new Map<number, PositionedSpan[]>();
    for (const rawItem of tc.items) {
      if (!("str" in rawItem) || !("transform" in rawItem)) continue;
      const item = rawItem as { str: string; transform: number[]; width?: number; height?: number };
      if (!item.str) continue;
      const [vx, vy] = vp.convertToViewportPoint(item.transform[4], item.transform[5]);
      const h = Math.max(Math.abs(item.height || 0), Math.abs(item.transform[3] || 0), 10);
      const span: PositionedSpan = {
        x: vx,
        xEnd: vx + (item.width || 0),
        yBase: vy,
        y0: vy - h,
        y1: vy + 3,
        str: item.str,
      };
      const rowKey = Math.round(vy / 3.5) * 3.5;
      const bucket = rowBuckets.get(rowKey);
      if (bucket) bucket.push(span);
      else rowBuckets.set(rowKey, [span]);
    }

    const sortedRows = Array.from(rowBuckets.entries()).sort((a, b) => a[0] - b[0]);
    for (const [, spans] of sortedRows) {
      const text = joinSpansTightly(spans);
      if (!text) continue;
      spans.sort((a, b) => a.x - b.x);
      allLines.push({
        page: p - 1,
        y0: Math.min(...spans.map((s) => s.y0)),
        y1: Math.max(...spans.map((s) => s.y1)),
        x0: spans[0].x,
        text,
        spans,
      });
    }

    if (p % 25 === 0 || p === totalPages) {
      onProgress?.({
        filename: file.name,
        page: p,
        totalPages,
        parsed: allLines.length,
        stage: `Reading page ${p.toLocaleString()} of ${totalPages.toLocaleString()}...`,
      });
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  onProgress?.({
    filename: file.name,
    page: totalPages,
    totalPages,
    parsed: 0,
    stage: "Extracting questions, answers & rationales...",
  });
  await new Promise((r) => setTimeout(r, 0));

  // Check if CB Question Bank export ("Question ID: xxxxxxxx" / "Question ID xxxxxxxx")
  const QID_RX = /(?:Question\s*ID\s*:?\s*([a-f0-9]{6,12}))/i;
  const qStarts: Array<{ lineIdx: number; qid: string }> = [];
  for (let i = 0; i < allLines.length; i++) {
    const ln = allLines[i].text;
    if (/^\s*ID\s*:\s*[a-f0-9]+\s+Answer\b/i.test(ln)) continue;
    const m = QID_RX.exec(ln);
    if (m) {
      qStarts.push({ lineIdx: i, qid: m[1].toLowerCase() });
    }
  }

  const questions: Question[] = [];

  if (qStarts.length > 0) {
    let vectorMathCount = 0;
    for (let qi = 0; qi < qStarts.length; qi++) {
      const { lineIdx: startIdx, qid } = qStarts[qi];
      const endIdx = qi + 1 < qStarts.length ? qStarts[qi + 1].lineIdx : allLines.length;
      const block = allLines.slice(startIdx, endIdx);
      if (block.length === 0) continue;

      // Locate "Question" standalone marker line & header metadata lines above it
      let qMarkerPos = -1;
      for (let j = 1; j < Math.min(block.length, 18); j++) {
        if (/^Question$/i.test(block[j].text.trim())) {
          qMarkerPos = j;
          break;
        }
      }
      const headerEnd = qMarkerPos > 0 ? qMarkerPos : Math.min(block.length, 5);
      const headerLines = block.slice(0, headerEnd);
      const afterHeader = block.slice(qMarkerPos >= 0 ? qMarkerPos + 1 : headerEnd);

      // Find split strictly above Correct Answer / Inline Answer / Rationale so answers NEVER appear in stem crop
      let splitPos = afterHeader.length;
      for (let j = 0; j < afterHeader.length; j++) {
        const t = afterHeader[j].text.trim();
        if (
          /^Correct\s*Answer\s*:/i.test(t) ||
          /^\s*ID\s*:\s*[a-f0-9]+\s+Answer\b/i.test(t) ||
          /^\s*Rationale(?:\s*:|\s*$)/.test(t)
        ) {
          splitPos = j;
          break;
        }
      }

      const stemAndChoicesLines = afterHeader.slice(0, splitPos);
      const answerAndRationaleLines = afterHeader.slice(splitPos);

      // Compute spoiler-free stem spans (starting right below "Question" marker, ending cleanly above Correct Answer / Rationale)
      const qMarkerLine = qMarkerPos >= 0 ? block[qMarkerPos] : headerLines[headerLines.length - 1];
      const splitLine = answerAndRationaleLines[0];
      let stemSpans = linesToPageSpans(
        stemAndChoicesLines,
        qMarkerLine ? { page: qMarkerLine.page, y0: qMarkerLine.y1 + 2 } : undefined
      );
      if (stemSpans.length === 0 && qMarkerLine && splitLine && splitLine.page === qMarkerLine.page) {
        stemSpans = [{ page: qMarkerLine.page, y0: qMarkerLine.y1 + 2, y1: Math.max(qMarkerLine.y1 + 24, splitLine.y0 - 6) }];
      }
      if (splitLine && stemSpans.length > 0) {
        const lastStem = stemSpans[stemSpans.length - 1];
        if (lastStem.page === splitLine.page) {
          lastStem.y1 = Math.min(lastStem.y1 + 8, splitLine.y0 - 5);
          if (lastStem.y1 <= lastStem.y0) lastStem.y1 = lastStem.y0 + 18;
        }
      }

      const rationaleSpans = linesToPageSpans(
        answerAndRationaleLines,
        splitLine ? { page: splitLine.page, y0: Math.max(0, splitLine.y0 - 3) } : undefined
      );

      // Parse choices from stemAndChoicesLines
      const stemTextLines: string[] = [];
      const choiceBuckets: Record<string, string[]> = {};
      let activeChoice: string | null = null;
      let sawAnswerHeading = false;

      for (const ln of stemAndChoicesLines) {
        const rawT = ln.text.trim();
        if (/^Answer\s*$/i.test(rawT)) {
          sawAnswerHeading = true;
          continue;
        }
        const t = rawT.replace(/^Answer\s+(?=[A-D][.)]\s*)/i, "");
        if (t !== rawT) sawAnswerHeading = true;
        const mCh = /^([A-D])\.\s*(.*)$/.exec(t) || (sawAnswerHeading ? /^([A-D])\)\s*(.*)$/.exec(t) : null);
        if (mCh && (mCh[1] === "A" || activeChoice !== null || sawAnswerHeading)) {
          activeChoice = mCh[1].toUpperCase();
          choiceBuckets[activeChoice] = choiceBuckets[activeChoice] || [];
          if (mCh[2].trim()) choiceBuckets[activeChoice].push(mCh[2].trim());
          continue;
        }
        if (activeChoice) {
          choiceBuckets[activeChoice].push(t);
        } else {
          stemTextLines.push(t);
        }
      }

      const rawFullText = block.map((l) => l.text).join("\n");
      const meta = detectDomainAndSkillFromHeader(headerLines, rawFullText);

      const hasChoiceKeys = Object.keys(choiceBuckets).length >= 2 || sawAnswerHeading;
      const qType: "mcq" | "spr" = hasChoiceKeys ? "mcq" : meta.section === "math" ? "spr" : "mcq";

      let blankChoiceCount = 0;
      const choices: Choice[] =
        qType === "mcq"
          ? (["A", "B", "C", "D"] as const)
              .filter((lbl) => sawAnswerHeading || lbl in choiceBuckets)
              .map((lbl) => {
                const txt = (choiceBuckets[lbl] || []).join(" ").replace(/\s+/g, " ").trim();
                if (!txt) blankChoiceCount += 1;
                return {
                  label: lbl,
                  text: txt || "(See equation / expression in the official PDF above)",
                };
              })
          : [];

      // Guarantee A-D buttons if sawAnswerHeading
      if (qType === "mcq" && choices.length > 0 && choices.length < 4 && sawAnswerHeading) {
        for (const lbl of ["A", "B", "C", "D"] as const) {
          if (!choices.some((c) => c.label === lbl)) {
            choices.push({ label: lbl, text: "(See option in PDF above)" });
          }
        }
      }

      const { passage, prompt } = splitRwPassageAndPrompt(stemTextLines, meta.section);

      // Parse answer line + full untruncated rationale
      let rawCorrectLine = "";
      const ratLines: string[] = [];
      let inRationale = false;
      for (const ln of answerAndRationaleLines) {
        const t = ln.text.trim();
        const mCa = /^Correct\s*Answer\s*:\s*(.*)$/i.exec(t);
        if (mCa && !rawCorrectLine) {
          rawCorrectLine = mCa[1].trim();
          continue;
        }
        if (/^Rationale\b[:\s]*/i.test(t)) {
          inRationale = true;
          const rest = t.replace(/^Rationale\b[:\s]*/i, "").trim();
          if (rest) ratLines.push(rest);
          continue;
        }
        if (/^Question\s*Difficulty\s*:/i.test(t)) {
          inRationale = false;
          continue;
        }
        if (inRationale || (!rawCorrectLine && !/^ID\s*:/i.test(t))) {
          ratLines.push(t);
        }
      }
      const rationale = ratLines.join(" ").replace(/\s+/g, " ").trim();
      const { correct, accepted } = extractAcceptedAnswersFromBlock(rawCorrectLine, rationale, qType);
      const traps = extractTrapsFromRationale(rationale, correct);
      const arch = matchArchetypeForSkill(meta.skill, meta.domainId, `${passage} ${prompt}`, archetypes);

      // Detect vector math / blank equation gaps / diagrams so the PDF canvas opens cleanly on those questions!
      const stemRaw = stemTextLines.join(" ");
      const hasMathGaps =
        meta.section === "math" &&
        (/\s+[,.?]/.test(stemRaw) ||
          /^[,.?]/.test(stemRaw) ||
          /(?:\b(?:equation|expression|inequality|system|defined by|represents|equals|above|shown)\b|\b[a-z]\b)\s*[,.?]/i.test(stemRaw) ||
          blankChoiceCount > 0 ||
          stemRaw.length < 18);
      const mentionsVisual = /figure\s+not\s+drawn|shown\s+in\s+the\s+table|in\s+the\s+xy-plane|scatterplot|graph\s+of|the\s+table\s+shows|bar\s+graph|histogram/i.test(
        `${stemRaw} ${rationale}`
      );
      const hasVectorMath = meta.section === "math" && (hasMathGaps || mentionsVisual || /\s+[,.?]/.test(rationale));
      if (hasVectorMath) vectorMathCount += 1;

      questions.push({
        id: qid,
        source: "college_board_qb",
        assessment: "SAT",
        section: meta.section,
        domain_id: meta.domainId,
        domain_name: meta.domainName,
        skill: meta.skill,
        archetype_code: arch.code,
        archetype_name: arch.name,
        module_tier: meta.difficulty === "Hard" ? "module_2_hard" : meta.difficulty === "Easy" ? "module_1" : "both",
        is_non_official: false,
        difficulty: meta.difficulty,
        question_type: qType,
        passage,
        prompt,
        choices,
        correct_answer: correct || (qType === "mcq" ? "A" : ""),
        accepted_answers: accepted,
        rationale: rationale || "See the Official College Board Explanation below.",
        trap_analysis: traps,
        desmos_tip: "",
        desmos_expressions: [],
        rule_tag: arch.code ? `${arch.code}: ${arch.name}` : meta.skill || meta.domainName,
        has_visual: Boolean(hasVectorMath || mentionsVisual),
        image_path: "",
        rationale_image_path: "",
        source_pdf: file.name,
        is_bluebook_active: false,
        bookmarked: false,
        user_notes: "",
        gemini_notes: "",
        pdf_ref: {
          pdf_key: pdfKey,
          stem_spans: stemSpans,
          rationale_spans: rationaleSpans,
          has_vector_math: hasVectorMath,
        },
      });
    }

    if (vectorMathCount > 0) {
      warnings.push(
        `${vectorMathCount} Math questions contain PDF vector equations or figures — Open1600 renders them crisp directly from your cached PDF.`
      );
    }
  } else {
    // Fallback for Linear Nonadaptive SAT Practice Test PDFs
    const slug = file.name.replace(/\.pdf$/i, "").replace(/[^a-z0-9]+/gi, "_").toLowerCase().slice(0, 20) || "linear";
    let curSection: SectionId = "reading_writing";
    const numberedIdx: Array<{ idx: number; qnum: string; section: SectionId }> = [];
    for (let i = 0; i < allLines.length; i++) {
      const low = allLines[i].text.toLowerCase();
      if (low.includes("math") && (low.includes("section") || low.includes("module"))) curSection = "math";
      else if (low.includes("reading and writing") && (low.includes("section") || low.includes("module"))) curSection = "reading_writing";
      const mQ = /^(\d{1,2})\s*[\.\)]\s+(.+)$/.exec(allLines[i].text);
      if (mQ && Number(mQ[1]) >= 1 && Number(mQ[1]) <= 33) {
        numberedIdx.push({ idx: i, qnum: mQ[1], section: curSection });
      }
    }
    if (numberedIdx.length === 0) {
      warnings.push(
        `No College Board Question IDs found in ${file.name}. Export Domain PDFs from satsuitequestionbank.collegeboard.org.`
      );
      return { questions, warnings, pdfKey };
    }
    warnings.push(`${file.name} parsed as a Linear Practice Test (marked Bluebook-active).`);
    for (let i = 0; i < numberedIdx.length; i++) {
      const start = numberedIdx[i].idx;
      const end = i + 1 < numberedIdx.length ? numberedIdx[i + 1].idx : allLines.length;
      const blk = allLines.slice(start, end);
      const sec = numberedIdx[i].section;
      const textChunk = blk.map((l) => l.text).join("\n");
      const domDef = DOMAIN_DEFS.find((d) => d[3] === sec && d[4].test(textChunk)) || (sec === "math" ? DOMAIN_DEFS[4] : DOMAIN_DEFS[0]);
      const arch = matchArchetypeForSkill(domDef[2], domDef[1], textChunk, archetypes);
      const stemSpans = linesToPageSpans(blk);
      questions.push({
        id: `lin_${slug}_${numberedIdx[i].qnum}_${i}`,
        source: "college_board_linear",
        assessment: "SAT",
        section: sec,
        domain_id: domDef[1],
        domain_name: domDef[2],
        skill: arch.name || domDef[2],
        archetype_code: arch.code,
        archetype_name: arch.name,
        module_tier: "both",
        is_non_official: false,
        difficulty: "Medium",
        question_type: "mcq",
        passage: "",
        prompt: textChunk.replace(/^\d{1,2}\s*[\.\)]\s+/, ""),
        choices: ["A", "B", "C", "D"].map((lbl) => ({ label: lbl, text: `(Choice ${lbl})` })),
        correct_answer: "",
        accepted_answers: [],
        rationale: "Check the official College Board answer explanations PDF for this linear form.",
        trap_analysis: {},
        desmos_tip: "",
        desmos_expressions: [],
        rule_tag: arch.code ? `${arch.code}: ${arch.name}` : domDef[2],
        has_visual: true,
        image_path: "",
        rationale_image_path: "",
        source_pdf: file.name,
        is_bluebook_active: true,
        bookmarked: false,
        user_notes: "",
        gemini_notes: "",
        pdf_ref: { pdf_key: pdfKey, stem_spans: stemSpans, rationale_spans: [], has_vector_math: sec === "math" },
      });
    }
  }

  onProgress?.({
    filename: file.name,
    page: totalPages,
    totalPages,
    parsed: questions.length,
    stage: `Done: ${questions.length.toLocaleString()} questions ready`,
  });

  return { questions, warnings, pdfKey };
}
