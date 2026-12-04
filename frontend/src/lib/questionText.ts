import type { Question } from "../types";

const HEADER_RE = /^[\s\S]{0,400}?Assessment\s+T\s?est[\s\S]{0,400}?\b(?:Easy|Medium|Hard)\s+Question\s+/i;
const LEADING_ID_RE = /^\s*(?:Question\s+)?ID\s*:?\s*[a-z0-9_-]{5,16}\s+/i;
const ANSWER_TAIL_RE = /\s*(?:ID\s*:\s*[a-z0-9_-]{5,16}\s+Answer\b|Correct\s*Answer\s*:)[\s\S]*$/i;

function fixSplitGlyphs(s: string): string {
  return s
    .replace(/\bEar\s+th\b/g, "Earth")
    .replace(/\baver\s+age\b/gi, "average")
    .replace(/\brepor\s+t/gi, "report")
    .replace(/\bpar\s+t/gi, "part")
    .replace(/\bpropor\s+t/gi, "proport")
    .replace(/\bver\s+tebrate/gi, "vertebrate")
    .replace(/\bcer\s+tain/gi, "certain");
}

/** Remove PDF table headers and answer/rationale leakage that must never appear in a question stem. */
export function cleanStemText(text: string): string {
  if (!text) return text;
  let s = text;
  if (/Assessment\s+T\s?est/i.test(s)) s = s.replace(HEADER_RE, "");
  s = s.replace(LEADING_ID_RE, "");
  s = s.replace(ANSWER_TAIL_RE, "");
  s = s.replace(/\s*\bAnswer\s*$/i, "");
  // Join hard line wraps inside a sentence but keep real paragraph breaks.
  s = s.replace(/([^\n])\n(?!\n)\s*([^\n])/g, "$1 $2");
  return fixSplitGlyphs(s.replace(/[ \t]{2,}/g, " ")).trim();
}

function needsCleaning(text: string): boolean {
  return /Assessment\s+T\s?est|Correct\s*Answer\s*:|\bID\s*:\s*[a-z0-9_-]{5,16}\s+Answer\b|^\s*(?:Question\s+)?ID\s*:|\bAnswer\s*$/i.test(
    text
  );
}

const cache = new WeakMap<Question, Question>();

export function sanitizeQuestion(q: Question): Question {
  const hit = cache.get(q);
  if (hit) return hit;
  const dirty =
    needsCleaning(q.prompt || "") ||
    needsCleaning(q.passage || "") ||
    /\n(?!\n)/.test(q.prompt || "") ||
    (q.choices || []).some((c) => needsCleaning(c.text || ""));
  if (!dirty) {
    cache.set(q, q);
    return q;
  }
  const clean: Question = {
    ...q,
    prompt: cleanStemText(q.prompt || ""),
    passage: cleanStemText(q.passage || ""),
    choices: (q.choices || []).map((c) => ({ ...c, text: cleanStemText(c.text || "") })),
  };
  cache.set(q, clean);
  return clean;
}
