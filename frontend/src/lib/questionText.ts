import type { Question } from "../types";

const HEADER_RE = /^[\s\S]{0,400}?Assessment\s+T\s?est[\s\S]{0,400}?\b(?:Easy|Medium|Hard)\s+Question\s+/i;
const LEADING_ID_RE = /^\s*(?:Question\s+)?ID\s*:?\s*[a-z0-9_-]{5,16}\s+/i;
const ANSWER_TAIL_RE = /\s*(?:ID\s*:\s*[a-z0-9_-]{5,16}\s+Answer\b|Correct\s*Answer\s*:)[\s\S]*$/i;

function fixSplitGlyphs(s: string): string {
  return s
    .replace(/\bEar\s+th\b/g, "Earth")
    .replace(/\bgr\s+aph/gi, "graph")
    .replace(/\baver\s+ag(e|es|ed|ing)\b/gi, "averag$1")
    .replace(/\brepor\s+t/gi, "report")
    .replace(/\bpar\s+t/gi, "part")
    .replace(/\bpor\s+t(raits?|ray(?:s|ed|ing|al)?|ions?)/gi, "port$1")
    .replace(/\bpropor\s+t/gi, "proport")
    .replace(/\bver\s+t(ex|ices|ical|ebrate)/gi, "vert$1")
    .replace(/\buncer\s+tain/gi, "uncertain")
    .replace(/\bcer\s+tain/gi, "certain")
    .replace(/\bproper\s+t(y|ies)/gi, "propert$1")
    .replace(/\bFur\s+ther(more)?/gi, "Further$1")
    .replace(/\bNever\s+theless/gi, "Nevertheless")
    .replace(/\btur\s+tle(s?)/gi, "turtle$1")
    .replace(/\bwor\s+th/gi, "worth")
    .replace(/\bMacAr\s+thur\b/g, "MacArthur")
    .replace(/\bCECIL\s+Y\b/g, "CECILY")
    .replace(/([A-Za-z0-9])\s+-([a-z])/g, "$1-$2")
    .replace(/([A-Za-z])-\s+(?!(?:and|or|to|but|nor)\b)([a-z])/g, "$1-$2")
    .replace(/([A-Za-z0-9°\)”"’])\s+([.,;:?!])/g, "$1$2");
}

/** Remove PDF table headers and answer/rationale leakage that must never appear in a question stem. */
export function cleanStemText(text: string): string {
  if (!text) return text;
  let s = text;
  if (/Assessment\s+T\s?est/i.test(s)) s = s.replace(HEADER_RE, "");
  s = s.replace(LEADING_ID_RE, "");
  s = s.replace(ANSWER_TAIL_RE, "");
  s = s.replace(/\s*\bAnswer\s*$/i, "");
  // Join hard line wraps inside a sentence while preserving paragraph & bullet breaks.
  s = s.replace(/(?<!\n)\n(?!\n)(?![•▪◦●\-]\s|Text\s+[12]\b)\s*/g, " ");
  return fixSplitGlyphs(s.replace(/[ \t]{2,}/g, " ")).trim();
}

function needsCleaning(text: string): boolean {
  return /Assessment\s+T\s?est|Correct\s*Answer\s*:|\bID\s*:\s*[a-z0-9_-]{5,16}\s+Answer\b|^\s*(?:Question\s+)?ID\s*:|\bAnswer\s*$|\b(?:gr\s+aph|Ear\s+th|proper\s+ty|ver\s+tex|tur\s+tles?|MacAr\s+thur|CECIL\s+Y)\b|[A-Za-z0-9]\s+-[a-z]|[A-Za-z0-9°”’]\s+[.,;:?!]/i.test(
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
