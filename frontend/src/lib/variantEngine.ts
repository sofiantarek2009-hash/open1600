/**
 * Verified Infinite Question Variant Engine
 *
 * Generates original, SAT-accurate practice variants modeled on any existing official or starter question
 * (preserving archetype logic, distractor structure, and difficulty while changing numbers/context),
 * validates structural + LaTeX + mathematical consistency, and supports both BYOK and free web prompts.
 */

import type { Question } from "../types";
import { callByokAI } from "./keyVault";

export interface VariantValidationReport {
  valid: boolean;
  warnings: string[];
  checksPassed: string[];
}

export function buildVariantPrompt(source: Question, harder = false): string {
  const diffNote = harder
    ? "Make this ONE notch harder (Module 2 upper-quartile rigor, subtle multi-step trap in wrong options)."
    : `Match exact ${source.difficulty} Digital SAT rigor.`;

  return `You are an expert Digital SAT question author creating an ORIGINAL practice clone for Open1600.

SOURCE QUESTION ARCHETYPE:
- Section: ${source.section}
- Domain: ${source.domain_name} (${source.domain_id})
- Skill: ${source.skill}
- Archetype: ${source.archetype_code} — ${source.archetype_name}
- Format: ${source.question_type.toUpperCase()}
- Target Rigor: ${diffNote}

REFERENCE QUESTION (DO NOT COPY NUMBERS, NAMES, OR PASSAGE TEXT):
${source.passage ? `Passage: ${source.passage}\n` : ""}Prompt: ${source.prompt}
${source.choices.length > 0 ? `Choices: ${source.choices.map((c) => `${c.label}) ${c.text}`).join(" | ")}\n` : ""}Correct Answer: ${source.correct_answer}

INSTRUCTIONS:
1. Invent completely fresh numbers, scenario/passage text, and vocabulary.
2. ${source.section === "math" ? "Solve your math problem algebraically AND plug your answer back in before finalizing. Ensure ONLY ONE option is unambiguously right and each wrong choice reflects a distinct realistic student mistake (sign slip, wrong variable solved, swapped denominator, etc.)." : "Follow exact College Board Reading & Writing style and keep every sentence grammatically clean."}
3. Escape literal dollar currency as \\\\$ so math $...$ delimiters stay balanced.
4. Output ONE valid JSON object (no commentary outside the fenced block) matching this schema:

\`\`\`json
{
  "section": "${source.section}",
  "domain_id": "${source.domain_id}",
  "skill": "${source.skill}",
  "archetype_code": "${source.archetype_code}",
  "archetype_name": "${source.archetype_name}",
  "difficulty": "${harder ? "Hard" : source.difficulty}",
  "question_type": "${source.question_type}",
  "passage": "",
  "prompt": "...",
  "choices": [
    {"label": "A", "text": "..."},
    {"label": "B", "text": "..."},
    {"label": "C", "text": "..."},
    {"label": "D", "text": "..."}
  ],
  "correct_answer": "B",
  "accepted_answers": ["B"],
  "rationale": "Full step-by-step proof...",
  "trap_analysis": {"A": "...", "C": "...", "D": "..."},
  "desmos_tip": "Exact Desmos shortcut & steps (required for Math)",
  "desmos_expressions": ["..."],
  "rule_tag": "${source.archetype_code}: ${source.archetype_name}"
}
\`\`\``;
}

export function extractFirstJsonObject(raw: string): Record<string, unknown> | null {
  const fenced = /```json\s*([\s\S]*?)\s*```/i.exec(raw);
  const candidate = fenced ? fenced[1] : raw;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(candidate.slice(start, end + 1)) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === "object") {
      return parsed[0] as Record<string, unknown>;
    }
    if (parsed && typeof parsed === "object") {
      return parsed as Record<string, unknown>;
    }
  } catch {
    return null;
  }
  return null;
}

export function validateVariantQuestion(q: Partial<Question>): VariantValidationReport {
  const warnings: string[] = [];
  const checksPassed: string[] = [];

  if (!q.prompt || q.prompt.trim().length < 10) {
    warnings.push("Prompt is missing or too short.");
  } else {
    checksPassed.push("Prompt structure present");
  }

  for (const field of [q.passage || "", q.prompt || "", q.rationale || ""]) {
    const clean = field.replace(/\\\$/g, "").replace(/\$\$/g, "");
    const dollars = (clean.match(/\$/g) || []).length;
    if (dollars % 2 !== 0) {
      warnings.push("Unbalanced LaTeX $ delimiter detected.");
      break;
    }
  }
  if (!warnings.some((w) => w.includes("LaTeX"))) {
    checksPassed.push("Balanced LaTeX notation");
  }

  if (q.question_type === "mcq") {
    const labels = (q.choices || []).map((c) => c.label);
    const texts = (q.choices || []).map((c) => c.text.trim().toLowerCase());
    if (labels.join(",") !== "A,B,C,D") {
      warnings.push("MCQ choices must contain exact labels A, B, C, D.");
    } else if (new Set(texts).size < 4) {
      warnings.push("Duplicate answer choices detected.");
    } else {
      checksPassed.push("4 unique answer choices (A–D)");
    }
    if (!q.correct_answer || !["A", "B", "C", "D"].includes(q.correct_answer)) {
      warnings.push("Correct answer must be A, B, C, or D.");
    } else {
      checksPassed.push("Valid MCQ answer key");
    }
  } else if (q.question_type === "spr") {
    if (!q.correct_answer || !String(q.correct_answer).trim()) {
      warnings.push("Grid-in question missing numeric answer.");
    } else {
      checksPassed.push("Grid-in answer populated");
    }
  }

  if (!q.rationale || q.rationale.trim().length < 25) {
    warnings.push("Explanation/rationale is too brief.");
  } else {
    checksPassed.push("Step-by-step explanation present");
  }

  if (q.section === "math" && (!q.desmos_tip || !q.desmos_tip.trim())) {
    warnings.push("Math item lacks Desmos walkthrough.");
  } else if (q.section === "math") {
    checksPassed.push("Desmos solution method included");
  }

  return {
    valid: warnings.length === 0,
    warnings,
    checksPassed,
  };
}

export async function generateVerifiedVariant(
  source: Question,
  opts?: { harder?: boolean }
): Promise<{ question: Question; report: VariantValidationReport; provider: string; model: string }> {
  const prompt = buildVariantPrompt(source, Boolean(opts?.harder));
  const res = await callByokAI({
    systemPrompt:
      "You are a Digital SAT psychometrician. Guarantee mathematical precision, unambiguous single-correct-answer choices, and valid JSON only.",
    userPrompt: prompt,
    temperature: 0.3,
    maxTokens: 2048,
  });

  const obj = extractFirstJsonObject(res.text);
  if (!obj) {
    throw new Error("AI response did not contain a valid JSON question object.");
  }

  // Independent second-pass verification check via same BYOK provider
  let verifiedBySecondPass = false;
  try {
    const audit = await callByokAI({
      provider: res.provider,
      model: res.model,
      systemPrompt: "Verify math/grammar correctness strictly. Reply ONLY JSON: {\"ok\": true/false, \"issue\": \"...\"}.",
      userPrompt: `Verify that this SAT question has an unambiguous single correct answer and accurate rationale:\n${JSON.stringify(obj)}`,
      temperature: 0.0,
      maxTokens: 300,
    });
    const auditObj = extractFirstJsonObject(audit.text);
    if (auditObj && auditObj.ok === false) {
      throw new Error(`Accuracy verification flagged an issue: ${String(auditObj.issue || "ambiguous answer")}`);
    }
    verifiedBySecondPass = true;
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("Accuracy verification flagged")) {
      throw err;
    }
  }

  const qid = `ai_var_${Date.now().toString(36)}_${Math.random().toString(16).slice(2, 6)}`;
  const choices = Array.isArray(obj.choices)
    ? (obj.choices as Array<{ label?: string; text?: string }>).map((c, idx) => ({
        label: String(c.label || ["A", "B", "C", "D"][idx] || "A"),
        text: String(c.text || ""),
      }))
    : [];

  const question: Question = {
    id: qid,
    source: "gemini_generated",
    assessment: "SAT",
    section: (obj.section === "reading_writing" ? "reading_writing" : source.section),
    domain_id: String(obj.domain_id || source.domain_id),
    domain_name: source.domain_name,
    skill: String(obj.skill || source.skill),
    archetype_code: String(obj.archetype_code || source.archetype_code),
    archetype_name: String(obj.archetype_name || source.archetype_name),
    module_tier: opts?.harder ? "module_2_hard" : source.module_tier,
    is_non_official: true,
    difficulty: (["Easy", "Medium", "Hard"].includes(String(obj.difficulty))
      ? String(obj.difficulty)
      : source.difficulty) as Question["difficulty"],
    question_type: obj.question_type === "spr" ? "spr" : "mcq",
    passage: String(obj.passage || ""),
    prompt: String(obj.prompt || ""),
    choices,
    correct_answer: String(obj.correct_answer || ""),
    accepted_answers: Array.isArray(obj.accepted_answers)
      ? (obj.accepted_answers as unknown[]).map(String)
      : [String(obj.correct_answer || "")],
    rationale: String(obj.rationale || ""),
    trap_analysis:
      obj.trap_analysis && typeof obj.trap_analysis === "object"
        ? (obj.trap_analysis as Record<string, string>)
        : {},
    desmos_tip: String(obj.desmos_tip || ""),
    desmos_expressions: Array.isArray(obj.desmos_expressions)
      ? (obj.desmos_expressions as unknown[]).map(String)
      : [],
    rule_tag: String(obj.rule_tag || `${source.archetype_code}: ${source.archetype_name}`),
    has_visual: false,
    image_path: "",
    rationale_image_path: "",
    source_pdf: "Open1600 AI Variant Engine",
    is_bluebook_active: false,
    bookmarked: false,
    user_notes: "",
    gemini_notes: "",
    variant_verified: verifiedBySecondPass,
  };

  const report = validateVariantQuestion(question);
  if (verifiedBySecondPass && report.valid) {
    report.checksPassed.push("Independent second-pass AI verification passed");
  }
  return { question, report, provider: res.provider, model: res.model };
}
