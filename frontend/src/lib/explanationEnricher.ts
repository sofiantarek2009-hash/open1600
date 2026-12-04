/**
 * Structured Explanation Enricher for both Imported College Board Questions and Built-In Items.
 *
 * Breaks raw official rationales into clear scannable sections:
 * 1. Core step-by-step solution (and Alternate approach callout if present)
 * 2. Why each other choice is wrong (Choice A/B/C/D distractor breakdown)
 * 3. Pattern & SAT Trap from the matched 46-archetype playbook
 * 4. Desmos walkthrough & copyable expressions for Math problems
 */

import { matchArchetypeForSkill } from "../engine/browserPdfParser";
import type { ArchetypeDef, DesmosTrick, Question } from "../types";
import { getConceptRule, type ConceptRuleCard } from "./conceptRules";

export interface ParsedRationale {
  correctExplanation: string;
  alternateApproach: string;
  choiceBreakdowns: Record<string, string>;
}

export interface RichExplanation {
  parsed: ParsedRationale;
  archetype: ArchetypeDef | null;
  conceptRule: ConceptRuleCard | null;
  matchedDesmos: DesmosTrick | null;
  desmosTip: string;
  desmosExpressions: string[];
  pacingNote: string;
  targetSec: number;
}

export function parseRationaleBreakdown(
  rationale: string,
  correctAnswer: string,
  existingTraps?: Record<string, string>
): ParsedRationale {
  const clean = (rationale || "").replace(/\s+/g, " ").trim();
  const choiceBreakdowns: Record<string, string> = {};
  if (existingTraps) {
    for (const [k, v] of Object.entries(existingTraps)) {
      if (v && v.trim()) {
        choiceBreakdowns[k.toUpperCase()] = v
          .replace(/^(Choice|Option)\s+([A-D])\s+(?:hoice|ption)\s+\2\b/i, "$1 $2")
          .trim();
      }
    }
  }

  if (!clean) {
    return { correctExplanation: "", alternateApproach: "", choiceBreakdowns };
  }

  let alternateApproach = "";
  let mainText = clean;

  const altMatch = /\bAlternate\s+approach\s*:\s*([\s\S]+)$/i.exec(mainText);
  if (altMatch) {
    const beforeAlt = mainText.slice(0, altMatch.index).trim();
    const afterAlt = altMatch[1].trim();
    // If "Choice X is incorrect" appears inside altMatch tail, split before it
    const trapInAlt = /\b(?:Choice|Option)\s+[A-D]\s+is\s+incorrect\b/i.exec(afterAlt);
    if (trapInAlt) {
      alternateApproach = afterAlt.slice(0, trapInAlt.index).trim();
      mainText = `${beforeAlt} ${afterAlt.slice(trapInAlt.index)}`.trim();
    } else {
      alternateApproach = afterAlt;
      mainText = beforeAlt;
    }
  }

  // Extract "Choice A is incorrect..." blocks sequentially
  const incorrectRe = /\b(?:Choice|Option)\s+([A-D])\s+(?:is\s+incorrect|does\s+not|cannot|fails)[\s\S]*?(?=\b(?:Choice|Option)\s+[A-D]\s+(?:is\s+(?:correct|incorrect)|does\s+not|cannot|fails)\b|$)/gi;
  const spansToRemove: Array<[number, number]> = [];
  let m: RegExpExecArray | null;
  while ((m = incorrectRe.exec(mainText)) !== null) {
    const lbl = m[1].toUpperCase();
    const snippet = m[0].trim();
    if (lbl !== correctAnswer.toUpperCase() && snippet.length > 15 && !choiceBreakdowns[lbl]) {
      choiceBreakdowns[lbl] = snippet;
    }
    spansToRemove.push([m.index, m.index + m[0].length]);
  }

  if (spansToRemove.length > 0) {
    let rebuilt = "";
    let cursor = 0;
    for (const [s, e] of spansToRemove) {
      rebuilt += mainText.slice(cursor, s);
      cursor = e;
    }
    rebuilt += mainText.slice(cursor);
    mainText = rebuilt.replace(/\s+/g, " ").trim();
  }

  // Trim trailing "Note that ..." redundancy only if nothing else remains? Keep Note that — it is helpful for SPR formatting!
  return {
    correctExplanation: mainText || clean,
    alternateApproach,
    choiceBreakdowns,
  };
}

export function buildRichExplanation(
  q: Question,
  archetypes: ArchetypeDef[],
  desmosTricks: DesmosTrick[],
  timeSpentSec?: number
): RichExplanation {
  const parsed = parseRationaleBreakdown(q.rationale, q.correct_answer, q.trap_analysis);

  let archetype: ArchetypeDef | null =
    (q.archetype_code && archetypes.find((a) => a.code === q.archetype_code)) || null;
  if (!archetype && archetypes.length > 0) {
    const m = matchArchetypeForSkill(q.skill || q.domain_name, q.domain_id, `${q.passage} ${q.prompt}`, archetypes);
    archetype = archetypes.find((a) => a.code === m.code) || null;
  }

  let matchedDesmos: DesmosTrick | null = null;
  if (q.section === "math" && desmosTricks.length > 0) {
    const hay = `${q.skill} ${q.domain_name} ${q.prompt} ${q.rationale}`.toLowerCase();
    let bestScore = 0;
    for (const dt of desmosTricks) {
      let score = 0;
      if (dt.related_domains.includes(q.domain_id)) score += 3;
      if (dt.related_skills.some((sk) => q.skill.toLowerCase().includes(sk.toLowerCase()) || sk.toLowerCase().includes(q.skill.toLowerCase()))) {
        score += 8;
      }
      const titleWords = dt.title.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
      for (const w of titleWords) {
        if (hay.includes(w)) score += 2;
      }
      if (score > bestScore) {
        bestScore = score;
        matchedDesmos = dt;
      }
    }
    if (bestScore < 3) matchedDesmos = null;
  }

  let desmosTip = (q.desmos_tip || "").trim();
  if (!desmosTip && q.section === "math") {
    if (archetype?.desmos_shortcut && !/not\s+helpful|read|algebra\s+only|none/i.test(archetype.desmos_shortcut)) {
      desmosTip = archetype.desmos_shortcut;
    } else if (matchedDesmos) {
      desmosTip = `${matchedDesmos.title}: ${matchedDesmos.trigger_pattern} (${matchedDesmos.worked_example.desmos_steps.join(" → ")})`;
    }
  }

  const desmosExpressions =
    q.desmos_expressions && q.desmos_expressions.length > 0
      ? q.desmos_expressions
      : matchedDesmos?.expressions || [];

  const targetSec = q.section === "reading_writing" ? 71 : 95;
  let pacingNote = `Target pace: ${targetSec}s/Q`;
  if (typeof timeSpentSec === "number" && timeSpentSec > 0) {
    if (timeSpentSec <= targetSec * 0.75) {
      pacingNote = `Fast (${timeSpentSec}s vs ${targetSec}s budget — banked extra time for Hard Qs)`;
    } else if (timeSpentSec <= targetSec) {
      pacingNote = `On pace (${timeSpentSec}s vs ${targetSec}s target)`;
    } else {
      pacingNote = `Over budget (${timeSpentSec}s vs ${targetSec}s target — practice the faster method or 2-pass flag earlier)`;
    }
  }

  const conceptRule = getConceptRule(archetype?.code || q.archetype_code);

  return {
    parsed,
    archetype,
    conceptRule,
    matchedDesmos,
    desmosTip,
    desmosExpressions,
    pacingNote,
    targetSec,
  };
}
