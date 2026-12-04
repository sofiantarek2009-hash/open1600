/**
 * Open1600 Browser-Native Study Engine (runs 100% client-side on Vercel + offline)
 *
 * Implements:
 * - Adaptive Module 1 -> Hard/Standard Module 2 simulation & 400-1600 equating
 * - Exact College Board SPR fraction/decimal tolerance grading
 * - Bayesian 7-bar mastery + baseline calibration
 * - Compressed 7-day SM-2 spaced repetition for mistakes & custom vocabulary
 * - Gauntlet mode (Hard-only + 3-lives survival + time-pressure multipliers)
 * - Deep Analytics Engine (Accuracy x Speed Quadrant, Confidence Calibration, Desmos Speed Delta, Missing-to-1600 Prescriptions)
 */

import rawSeed from "./seedData.json";
import type {
  ActiveSession,
  ArchetypeDef,
  ArchetypeStat,
  ConfidenceRating,
  CurriculumData,
  DashboardData,
  DeepAnalyticsData,
  DomainMastery,
  MistakeCard,
  PlanDay,
  PrescriptionAction,
  QuadrantArchetypePoint,
  Question,
  SectionId,
  SessionAttempt,
  SolveMethod,
  StudyTimeframe,
  VocabCard,
} from "../types";
import { extractFirstJsonObject } from "../lib/variantEngine";
import {
  canonicalCbId,
  clearImportedQuestions,
  getBundledCbIdSet,
  getImportedQuestionsSync,
  getUserUploadedQuestionsSync,
  hydrateImportedBank,
  purgeShadowedCbImports,
  upsertImportedQuestionsBatch,
} from "./importedBankStore";
import { sanitizeQuestion } from "../lib/questionText";
import { reclassifyQuestionTopic } from "./browserPdfParser";

interface SeedBundle {
  version: number;
  builtin_questions: Question[];
  community_hard_questions: Question[];
  domains: Array<{
    id: string;
    section: SectionId;
    name: string;
    weight_pct: number;
    question_range: string;
    baseline_bars: number;
    skills: string[];
  }>;
  archetypes: ArchetypeDef[];
  desmos_tricks: CurriculumData["desmos_tricks"];
  playbooks: CurriculumData["playbooks"];
  vocab: VocabCard[];
  seven_day_plan: Array<{
    day: number;
    title: string;
    subtitle: string;
    target_hours: number;
    projected_score_end_of_day: number;
    roi_focus: string;
    tasks: Array<{
      id: string;
      title: string;
      duration_min: number;
      description: string;
      why_roi: string;
      action_type: "drill" | "playbook" | "desmos" | "mock" | "gemini_review" | "mistakes" | "guide";
      action_label: string;
      action_params: Record<string, unknown>;
    }>;
  }>;
}

const SEED = rawSeed as unknown as SeedBundle;
const STORAGE_KEY = "open1600_state_v2";

interface StoredAttempt extends SessionAttempt {
  attempted_at: string;
}

interface StoredSession {
  id: string;
  mode: string;
  title: string;
  status: "in_progress" | "completed";
  started_at: string;
  completed_at: string | null;
  total_questions: number;
  correct_count: number;
  projected_rw: number | null;
  projected_math: number | null;
  projected_total: number | null;
  config: ActiveSession["config"];
}

interface StoredSrsCard {
  question_id: string;
  ease: number;
  interval_hours: number;
  repetitions: number;
  next_review_at: string;
  last_quality: number;
  times_missed: number;
  resolved: boolean;
  last_reason: string;
  last_user_answer: string;
}

export interface PersistedState {
  settings: {
    baseline_score: number;
    baseline_correct: number;
    baseline_total: number;
    practice_test_name: string;
    target_score: number;
    test_date: string;
    timeframe_days: StudyTimeframe;
    onboarded: boolean;
    exclude_bluebook: boolean;
    include_non_official: boolean;
    last_skill_export_at: string;
    gemini_scratch_notes: string;
    daily_goal_target: number;
    test_day_checks: Record<number, boolean>;
  };
  domain_bars: Record<string, number>;
  custom_questions: Question[];
  question_overrides: Record<string, { bookmarked?: boolean; user_notes?: string; gemini_notes?: string; is_bluebook_active?: boolean }>;
  sessions: StoredSession[];
  attempts: StoredAttempt[];
  srs_cards: Record<string, StoredSrsCard>;
  plan_progress: Record<string, { completed: boolean; completed_at: string | null; notes: string }>;
  vocab_progress: Record<string, { mastery_level: number; next_review_at: string | null; times_seen: number; times_correct: number }>;
  custom_vocab: VocabCard[];
}

function nowIso(): string {
  return new Date().toISOString();
}

function dateKey(iso = nowIso()): string {
  return iso.slice(0, 10);
}

function defaultState(): PersistedState {
  const domain_bars: Record<string, number> = {};
  for (const d of SEED.domains) {
    domain_bars[d.id] = 0;
  }
  return {
    settings: {
      baseline_score: 0,
      baseline_correct: 0,
      baseline_total: 0,
      practice_test_name: "Fresh Start",
      target_score: 1600,
      test_date: "",
      timeframe_days: 7,
      onboarded: true,
      exclude_bluebook: true,
      include_non_official: false,
      last_skill_export_at: "",
      gemini_scratch_notes: "",
      daily_goal_target: 5,
      test_day_checks: {},
    },
    domain_bars,
    custom_questions: [],
    question_overrides: {},
    sessions: [],
    attempts: [],
    srs_cards: {},
    plan_progress: {},
    vocab_progress: {},
    custom_vocab: [],
  };
}

let memoryState: PersistedState | null = null;

export function loadState(): PersistedState {
  if (memoryState) return memoryState;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const def = defaultState();
      const loadedSettings = { ...def.settings, ...(parsed.settings || {}) };
      let loadedBars = { ...def.domain_bars, ...(parsed.domain_bars || {}) };
      const attempts = parsed.attempts || [];
      // Clear legacy hardcoded seed baseline bars when user never set a baseline and has 0 attempts
      if (
        attempts.length === 0 &&
        (loadedSettings.baseline_score || 0) === 0 &&
        loadedBars.info_ideas === 7 &&
        loadedBars.craft_structure === 7 &&
        loadedBars.algebra === 2 &&
        loadedBars.advanced_math === 5
      ) {
        loadedBars = { ...def.domain_bars };
      }
      memoryState = {
        ...def,
        ...parsed,
        settings: loadedSettings,
        domain_bars: loadedBars,
      };
      return memoryState;
    }
  } catch {
    // ignore corrupted local storage
  }
  memoryState = defaultState();
  saveState(memoryState);
  return memoryState;
}

function migrateLegacyCbIdsInState(state: PersistedState, bundledIds: Set<string>): boolean {
  if (bundledIds.size === 0) return false;
  let changed = false;
  const remap = (id: string): string => {
    const c = canonicalCbId(id);
    if (bundledIds.has(c) && id !== c) {
      changed = true;
      return c;
    }
    return id;
  };

  if (state.attempts.length > 0) {
    const dedup = new Map<string, StoredAttempt>();
    for (const a of state.attempts) {
      const nextQid = remap(a.question_id);
      const nextA = nextQid !== a.question_id ? { ...a, question_id: nextQid } : a;
      dedup.set(`${nextA.session_id}::${nextA.question_id}`, nextA);
    }
    if (dedup.size !== state.attempts.length || changed) {
      state.attempts = Array.from(dedup.values());
    }
  }

  for (const oldKey of Object.keys(state.srs_cards)) {
    const nextKey = remap(oldKey);
    if (nextKey !== oldKey) {
      const oldCard = state.srs_cards[oldKey];
      const existing = state.srs_cards[nextKey];
      if (!existing) {
        state.srs_cards[nextKey] = { ...oldCard, question_id: nextKey };
      } else {
        state.srs_cards[nextKey] = {
          ...existing,
          question_id: nextKey,
          times_missed: Math.max(existing.times_missed, oldCard.times_missed),
          resolved: existing.resolved && oldCard.resolved,
        };
      }
      delete state.srs_cards[oldKey];
      changed = true;
    }
  }

  for (const oldKey of Object.keys(state.question_overrides)) {
    const nextKey = remap(oldKey);
    if (nextKey !== oldKey) {
      if (!state.question_overrides[nextKey]) {
        state.question_overrides[nextKey] = state.question_overrides[oldKey];
      }
      delete state.question_overrides[oldKey];
      changed = true;
    }
  }

  for (const s of state.sessions) {
    if (!s.config) continue;
    if (Array.isArray(s.config.question_ids)) {
      s.config.question_ids = s.config.question_ids.map(remap);
    }
    if (Array.isArray(s.config.wrong_pool_retry_ids)) {
      s.config.wrong_pool_retry_ids = s.config.wrong_pool_retry_ids.map(remap);
    }
    if (s.config.stages) {
      for (const stageKey of Object.keys(s.config.stages)) {
        const arr = s.config.stages[stageKey];
        if (Array.isArray(arr)) s.config.stages[stageKey] = arr.map(remap);
      }
    }
    if (s.config.repeated_meta) {
      for (const oldK of Object.keys(s.config.repeated_meta)) {
        const nk = remap(oldK);
        if (nk !== oldK) {
          if (!s.config.repeated_meta[nk]) {
            s.config.repeated_meta[nk] = s.config.repeated_meta[oldK];
          }
          delete s.config.repeated_meta[oldK];
        }
      }
    }
  }

  return changed;
}

export async function hydrateImportedBankLocal(): Promise<void> {
  const state = loadState();
  const legacy = state.custom_questions && state.custom_questions.length > 0 ? [...state.custom_questions] : undefined;
  const archs = SEED.archetypes as unknown as ArchetypeDef[];
  await hydrateImportedBank(
    legacy,
    () => {
      const cur = loadState();
      if (cur.custom_questions.length > 0) {
        cur.custom_questions = [];
        saveState(cur);
      }
    },
    (q) => reclassifyQuestionTopic(q, archs)
  );
  const bundledIds = getBundledCbIdSet();
  if (migrateLegacyCbIdsInState(state, bundledIds)) {
    saveState(state);
  }
  const cachedUser = getUserUploadedQuestionsSync();
  await purgeShadowedCbImports();
  if (cachedUser.length > 0) {
    const updated = cachedUser
      .map((q) => reclassifyQuestionTopic(q, archs))
      .filter((q, idx) => q !== cachedUser[idx]);
    if (updated.length > 0) {
      await upsertImportedQuestionsBatch(updated);
    }
  }
}

export function saveState(state: PersistedState): void {
  memoryState = state;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // quota fallback
  }
}

export function resetAllState(): PersistedState {
  const fresh = defaultState();
  fresh.settings.onboarded = true;
  saveState(fresh);
  return fresh;
}

export function exportStateBackup(): string {
  return JSON.stringify(loadState(), null, 2);
}

export function importStateBackup(rawJson: string): DashboardData {
  const parsed = JSON.parse(rawJson) as Partial<PersistedState>;
  if (!parsed || typeof parsed !== "object" || !parsed.settings || !parsed.domain_bars) {
    throw new Error("Invalid Open1600 backup file.");
  }
  const def = defaultState();
  const next: PersistedState = {
    ...def,
    ...parsed,
    settings: { ...def.settings, ...parsed.settings, onboarded: true },
    domain_bars: { ...def.domain_bars, ...parsed.domain_bars },
  };
  saveState(next);
  return computeDashboard(next);
}

// -------------------- Grading & Equating --------------------

function parseNumericToken(raw: string): number | null {
  if (!raw) return null;
  let s = String(raw)
    .trim()
    .replace(/−|–/g, "-")
    .replace(/⁄/g, "/")
    .replace(/[\s,$%]/g, "");
  if (!s) return null;
  if (s.startsWith(".")) s = `0${s}`;
  else if (s.startsWith("-.")) s = `-0${s.slice(1)}`;
  else if (s.startsWith("+.")) s = `0${s.slice(1)}`;

  if (s.includes("/")) {
    const parts = s.split("/");
    if (parts.length !== 2) return null;
    const n = Number(parts[0]);
    const d = Number(parts[1]);
    if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return null;
    return n / d;
  }
  const num = Number(s);
  return Number.isFinite(num) ? num : null;
}

export function gradeQuestionClient(q: Question, userAnswer?: string): boolean {
  const ans = String(userAnswer || "").trim();
  if (!ans) return false;
  if (q.question_type === "spr") {
    const accepted = [...(q.accepted_answers || [])];
    if (q.correct_answer && !accepted.includes(q.correct_answer)) {
      accepted.unshift(q.correct_answer);
    }
    const normUser = ans.replace(/[\s,$%]/g, "").toLowerCase();
    const numUser = parseNumericToken(ans);
    for (const acc of accepted) {
      const accStr = String(acc || "").trim();
      if (!accStr) continue;
      if (normUser === accStr.replace(/[\s,$%]/g, "").toLowerCase()) return true;
      const numAcc = parseNumericToken(accStr);
      if (numUser !== null && numAcc !== null && Math.abs(numUser - numAcc) <= 0.0015) {
        return true;
      }
    }
    return false;
  }
  return ans.toUpperCase() === String(q.correct_answer || "").trim().toUpperCase();
}

const SCORE_BANDS: Record<number, { min: number; max: number; label: string }> = {
  0: { min: 0, max: 0, label: "Not set" },
  1: { min: 200, max: 360, label: "200–360" },
  2: { min: 370, max: 410, label: "370–410" },
  3: { min: 420, max: 460, label: "420–460" },
  4: { min: 470, max: 540, label: "470–540" },
  5: { min: 550, max: 600, label: "550–600" },
  6: { min: 610, max: 670, label: "610–670" },
  7: { min: 680, max: 800, label: "680–800" },
};

function roundTo10(v: number): number {
  return Math.max(200, Math.min(800, Math.round(v / 10) * 10));
}

function roundTotalTo10(v: number): number {
  return Math.max(400, Math.min(1600, Math.round(v / 10) * 10));
}

function scoreSection(m1Ok: number, m1Tot: number, m2Ok: number, m2Tot: number, hard: boolean): number {
  const r1 = m1Tot > 0 ? m1Ok / m1Tot : 0;
  const r2 = m2Tot > 0 ? m2Ok / m2Tot : r1;
  if (hard) {
    const weighted = 0.44 * r1 + 0.56 * r2;
    return roundTo10(360 + 440 * Math.min(1, weighted ** 0.92));
  }
  const weighted = 0.45 * r1 + 0.55 * r2;
  return Math.min(600, roundTo10(200 + 400 * Math.min(1, weighted)));
}

function diffLabel(bars: number): "Not Started" | "Easy" | "Medium" | "Hard" {
  if (bars <= 0) return "Not Started";
  if (bars <= 3) return "Easy";
  if (bars <= 5) return "Medium";
  return "Hard";
}

function sm2Next(ease: number, ivlHours: number, reps: number, quality: number): { ease: number; ivl: number; reps: number; nxt: string } {
  const q = Math.max(0, Math.min(5, quality));
  const nextEase = Math.max(1.3, +(ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(3));
  let nextReps = reps;
  let nextIvl = ivlHours;
  if (q < 3) {
    nextReps = 0;
    nextIvl = 2.0;
  } else {
    nextReps += 1;
    if (nextReps === 1) nextIvl = 8.0;
    else if (nextReps === 2) nextIvl = 24.0;
    else nextIvl = Math.min(96.0, ivlHours * Math.min(2.2, nextEase));
  }
  const nxt = new Date(Date.now() + nextIvl * 3600 * 1000).toISOString();
  return { ease: nextEase, ivl: nextIvl, reps: nextReps, nxt };
}

// -------------------- Question Access & Filtering --------------------

export function getAllQuestions(state = loadState()): Question[] {
  const byId = new Map<string, Question>();
  for (const q of SEED.builtin_questions) byId.set(q.id, q);
  for (const q of SEED.community_hard_questions) byId.set(q.id, q);
  for (const q of state.custom_questions) byId.set(q.id, q);
  for (const q of getImportedQuestionsSync()) byId.set(q.id, q);

  return Array.from(byId.values()).map((raw) => {
    const q = sanitizeQuestion(raw);
    const ov = state.question_overrides[q.id];
    if (!ov) return q;
    return {
      ...q,
      bookmarked: ov.bookmarked ?? q.bookmarked,
      user_notes: ov.user_notes ?? q.user_notes,
      gemini_notes: ov.gemini_notes ?? q.gemini_notes,
      is_bluebook_active: ov.is_bluebook_active ?? q.is_bluebook_active,
    };
  });
}

function getActiveBank(state: PersistedState, opts?: { excludeBluebook?: boolean; includeNonOfficial?: boolean }): Question[] {
  const exBb = opts?.excludeBluebook ?? state.settings.exclude_bluebook;
  const incNonOff = opts?.includeNonOfficial ?? state.settings.include_non_official;
  return getAllQuestions(state).filter((q) => {
    if (exBb && q.is_bluebook_active) return false;
    if (!incNonOff && q.source === "community_hard") return false;
    return true;
  });
}

function computeDomainMasteryClient(
  baseBars: number,
  domainAttempts: Array<{ is_correct: boolean; difficulty: string }>
): Omit<DomainMastery, "id" | "section" | "name" | "weight_pct" | "question_range" | "skills" | "archetypes" | "question_count" | "imported_count"> {
  const base = Math.max(0, Math.min(7, baseBars));
  const priorRatio = base === 0 ? 0.5 : (base - 0.5) / 7.0;
  const priorWeight = base === 0 ? 1.0 : 2.5;
  const diffWeights: Record<string, number> = { Easy: 1.0, Medium: 1.5, Hard: 2.2 };

  let weightedSum = priorRatio * priorWeight;
  let totalWeight = priorWeight;
  let correctCount = 0;

  for (const att of domainAttempts) {
    const w = diffWeights[att.difficulty] ?? 1.5;
    if (att.is_correct) correctCount += 1;
    weightedSum += w * (att.is_correct ? 1 : 0);
    totalWeight += w;
  }

  const blended = Math.max(0, Math.min(1, weightedSum / totalWeight));
  const bars = domainAttempts.length > 0 ? Math.max(1, Math.min(7, Math.round(0.75 + blended * 6.25))) : base;
  const accPct = domainAttempts.length > 0 ? +((correctCount / domainAttempts.length) * 100).toFixed(1) : null;
  const band = SCORE_BANDS[bars];
  return {
    bars,
    baseline_bars: base,
    delta_bars: bars - base,
    difficulty_label: diffLabel(bars),
    accuracy_pct: accPct,
    attempts_count: domainAttempts.length,
    correct_count: correctCount,
    band_score_estimate: band.label,
    band_midpoint: Math.floor((band.min + band.max) / 2),
    roi_priority: Math.max(0, 7 - bars),
  };
}

export function simulateWhatIfScores(customBars: Record<string, number>): { rw_score: number; math_score: number; total_score: number } {
  let rwNum = 0;
  let rwDen = 0;
  let mNum = 0;
  let mDen = 0;
  for (const dom of SEED.domains) {
    const bars = Math.max(0, Math.min(7, customBars[dom.id] ?? dom.baseline_bars));
    if (bars === 0) continue;
    const band = SCORE_BANDS[bars];
    const mid = Math.floor((band.min + band.max) / 2);
    if (dom.section === "reading_writing") {
      rwNum += mid * dom.weight_pct;
      rwDen += dom.weight_pct;
    } else {
      mNum += mid * dom.weight_pct;
      mDen += dom.weight_pct;
    }
  }
  const rw = rwDen ? roundTo10(rwNum / rwDen < 740 ? (rwNum / rwDen) * 0.96 : rwNum / rwDen) : 0;
  const math = mDen ? roundTo10(mNum / mDen < 740 ? (mNum / mDen) * 1.02 : mNum / mDen) : 0;
  return { rw_score: rw, math_score: math, total_score: rw + math };
}

function computeStreakDays(attempts: StoredAttempt[]): { streak: number; completedToday: number } {
  const byDay: Record<string, number> = {};
  for (const a of attempts) {
    const k = dateKey(a.attempted_at);
    byDay[k] = (byDay[k] || 0) + 1;
  }
  const today = dateKey();
  const completedToday = byDay[today] || 0;
  let streak = 0;
  const cursor = new Date();
  if (completedToday === 0) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (true) {
    const k = cursor.toISOString().slice(0, 10);
    if (byDay[k] && byDay[k] > 0) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return { streak, completedToday };
}

function computeHonestProjection(
  state: PersistedState,
  domains: DomainMastery[],
  qById: Map<string, Question>,
  rwAvgSec: number | null,
  mathAvgSec: number | null
): NonNullable<DashboardData["honest_projection"]> {
  const answered = state.attempts.filter((a) => Boolean(a.user_answer?.trim()));
  const completedMocks = state.sessions.filter(
    (s) => s.status === "completed" && s.mode === "adaptive_mock" && (s.projected_rw || s.projected_math)
  );
  const sampleSize = answered.length;
  if (sampleSize < 1 && completedMocks.length === 0) {
    return {
      ready: false,
      confidence: "insufficient",
      sample_size: sampleSize,
      score_low: 0,
      score_mid: 0,
      score_high: 0,
      rw_est: 0,
      math_est: 0,
      rw_routing: "Untested",
      math_routing: "Untested",
      pacing_drag_pts: 0,
      verdict:
        "Solve your first question or take an Adaptive Practice Test so Open1600 can evaluate your real score level live.",
    };
  }

  const baselinePriorAcc =
    state.settings.baseline_score > 0
      ? Math.max(0.25, Math.min(0.95, (state.settings.baseline_score / 2 - 240) / 560))
      : 0.55;

  const evalSection = (sec: SectionId) => {
    const secAtts = answered
      .map((a) => ({ a, q: qById.get(a.question_id) }))
      .filter((item): item is { a: StoredAttempt; q: Question } => Boolean(item.q && item.q.section === sec));

    if (secAtts.length === 0) {
      return { est: 0, routing: "Untested" as const, count: 0, hardAcc: null as number | null };
    }

    const weights: Record<string, number> = { Easy: 1.0, Medium: 1.5, Hard: 2.2 };
    // Light Bayesian prior so early 1-5 question sets visibly shift the live predicted score
    const priorW = 1.5;
    let wOk = priorW * baselinePriorAcc;
    let wTot = priorW;
    let hardOk = 0;
    let hardTot = 0;
    for (const { a, q } of secAtts) {
      const w = weights[q.difficulty] ?? 1.5;
      wTot += w;
      if (a.is_correct) wOk += w;
      if (q.difficulty === "Hard") {
        hardTot += 1;
        if (a.is_correct) hardOk += 1;
      }
    }
    const blended = wOk / wTot;
    let est = roundTo10(240 + 560 * Math.min(1, blended ** 0.95));

    // Blend latest completed adaptive mock for that section if available
    const mockVal = completedMocks.find((m) => (sec === "reading_writing" ? m.projected_rw : m.projected_math));
    const mockScore = mockVal ? (sec === "reading_writing" ? mockVal.projected_rw : mockVal.projected_math) : null;
    if (mockScore && secAtts.length >= 10) {
      est = roundTo10(0.55 * mockScore + 0.45 * est);
    } else if (mockScore) {
      est = mockScore;
    }

    // Realistic SAT caps: low accuracy routes to Standard M2 (cap ~600 once sample >= 4); weak Hard accuracy caps >710
    const routing: "Hard Module 2" | "Borderline" | "Standard Module 2 (Cap ~600)" =
      blended >= 0.67 ? "Hard Module 2" : blended >= 0.59 ? "Borderline" : "Standard Module 2 (Cap ~600)";

    if (secAtts.length >= 4 && routing === "Standard Module 2 (Cap ~600)") {
      est = Math.min(600, est);
    }
    const hardAcc = hardTot > 0 ? hardOk / hardTot : null;
    if (hardTot >= 4 && hardAcc !== null && hardAcc < 0.55) {
      est = Math.min(710, est);
    }
    return { est, routing, count: secAtts.length, hardAcc };
  };

  const rw = evalSection("reading_writing");
  const math = evalSection("math");

  // Fill untested section from explicit baseline or a balanced pace blend anchored to tested section
  const baselineHalf = state.settings.baseline_score > 0 ? roundTo10(state.settings.baseline_score / 2) : 0;
  const rwEst =
    rw.est > 0
      ? rw.est
      : baselineHalf > 0
      ? baselineHalf
      : math.est > 0
      ? roundTo10(0.4 * 520 + 0.6 * math.est)
      : 500;
  const mathEst =
    math.est > 0
      ? math.est
      : baselineHalf > 0
      ? baselineHalf
      : rw.est > 0
      ? roundTo10(0.4 * 520 + 0.6 * rw.est)
      : 500;

  let pacingDragPts = 0;
  if (rw.count >= 5 && rwAvgSec !== null && rwAvgSec > 90) pacingDragPts += 20;
  if (math.count >= 5 && mathAvgSec !== null && mathAvgSec > 120) pacingDragPts += 20;

  const rawMid = roundTotalTo10(rwEst + mathEst - pacingDragPts);
  const confidence: "early" | "moderate" | "high" =
    completedMocks.length > 0 || sampleSize >= 60 ? "high" : sampleSize >= 25 ? "moderate" : "early";
  const spread = confidence === "high" ? 20 : confidence === "moderate" ? 30 : 50;
  const scoreLow = roundTotalTo10(rawMid - spread);
  const scoreHigh = roundTotalTo10(rawMid + spread);

  const weakDom = [...domains]
    .filter((d) => d.attempts_count > 0 && (d.accuracy_pct ?? 100) < 75)
    .sort((a, b) => (a.accuracy_pct ?? 100) - (b.accuracy_pct ?? 100))[0];

  const verdictParts: string[] = [];
  if (rw.routing === "Standard Module 2 (Cap ~600)" || math.routing === "Standard Module 2 (Cap ~600)") {
    const cappedSec =
      rw.routing === "Standard Module 2 (Cap ~600)" && math.routing === "Standard Module 2 (Cap ~600)"
        ? "both sections"
        : rw.routing === "Standard Module 2 (Cap ~600)"
        ? "Reading & Writing"
        : "Math";
    verdictParts.push(`Current Module 1 accuracy in ${cappedSec} risks Standard Module 2 routing (score ceiling ~600) — fix Medium accuracy first.`);
  } else if (rawMid >= 1450) {
    verdictParts.push("Clearing Hard Module 2 routing cleanly; last 50–100 points depend on Hard-tier precision.");
  } else {
    verdictParts.push("On track for Hard Module 2 cutoffs, with recoverable points in Medium/Hard accuracy.");
  }
  if (rw.count === 0) {
    verdictParts.push("R&W untested yet (estimated from baseline/overall pace until you solve R&W items).");
  } else if (math.count === 0) {
    verdictParts.push("Math untested yet (estimated from baseline/overall pace until you solve Math items).");
  }
  if (weakDom) {
    verdictParts.push(`Biggest bottleneck: ${weakDom.name} (${weakDom.accuracy_pct}% accuracy).`);
  }
  if (pacingDragPts > 0) {
    verdictParts.push(`Slow pacing trims ~${pacingDragPts} pts — drill Desmos shortcuts & 2-pass skipping.`);
  }

  return {
    ready: true,
    confidence,
    sample_size: sampleSize,
    score_low: scoreLow,
    score_mid: rawMid,
    score_high: scoreHigh,
    rw_est: rwEst,
    math_est: mathEst,
    rw_routing: rw.routing,
    math_routing: math.routing,
    pacing_drag_pts: pacingDragPts,
    verdict: verdictParts.join(" "),
  };
}

// -------------------- Dashboard & Deep Analytics --------------------

export function computeDashboard(state = loadState()): DashboardData {
  const allQs = getAllQuestions(state);
  const qById = new Map(allQs.map((q) => [q.id, q]));
  const activeQs = getActiveBank(state);

  const attByDomain: Record<string, Array<{ is_correct: boolean; difficulty: string }>> = {};
  const attByArch: Record<string, StoredAttempt[]> = {};
  const rwTimes: number[] = [];
  const mathTimes: number[] = [];

  for (const a of state.attempts) {
    const q = qById.get(a.question_id);
    if (!q) continue;
    (attByDomain[q.domain_id] ||= []).push({ is_correct: a.is_correct, difficulty: q.difficulty });
    if (q.archetype_code) (attByArch[q.archetype_code] ||= []).push(a);
    if (a.time_spent_sec > 0 && a.time_spent_sec <= 600) {
      if (q.section === "reading_writing") rwTimes.push(a.time_spent_sec);
      else mathTimes.push(a.time_spent_sec);
    }
  }

  const domains: DomainMastery[] = SEED.domains.map((dom) => {
    const domQs = activeQs.filter((q) => q.domain_id === dom.id);
    const importedCnt = domQs.filter((q) => q.source === "college_board_qb" || q.source === "college_board_linear").length;
    const baseBars = state.domain_bars[dom.id] ?? 0;
    const mastery = computeDomainMasteryClient(baseBars, attByDomain[dom.id] || []);
    const archSummaries = SEED.archetypes
      .filter((a) => a.domain_id === dom.id)
      .map((a) => ({
        code: a.code,
        name: a.name,
        question_count: domQs.filter((q) => q.archetype_code === a.code).length,
        attempts_count: (attByArch[a.code] || []).length,
      }));

    return {
      id: dom.id,
      section: dom.section,
      name: dom.name,
      weight_pct: dom.weight_pct,
      question_range: dom.question_range,
      skills: dom.skills,
      archetypes: archSummaries,
      question_count: domQs.length,
      imported_count: importedCnt,
      ...mastery,
    };
  });

  const rwAvgSec = rwTimes.length ? +(rwTimes.reduce((s, v) => s + v, 0) / rwTimes.length).toFixed(1) : null;
  const mathAvgSec = mathTimes.length ? +(mathTimes.reduce((s, v) => s + v, 0) / mathTimes.length).toFixed(1) : null;
  const honestProjection = computeHonestProjection(state, domains, qById, rwAvgSec, mathAvgSec);

  // Unify dashboard.scores with live honestProjection whenever user has answered >= 1 item or finished a mock
  let rw_score = 0;
  let math_score = 0;
  let total_score = 0;
  if (honestProjection.ready) {
    rw_score = honestProjection.rw_est;
    math_score = honestProjection.math_est;
    total_score = honestProjection.score_mid;
  } else {
    let rwNum = 0;
    let rwDen = 0;
    let mNum = 0;
    let mDen = 0;
    for (const d of domains) {
      if (d.bars <= 0) continue;
      if (d.section === "reading_writing") {
        rwNum += d.band_midpoint * d.weight_pct;
        rwDen += d.weight_pct;
      } else {
        mNum += d.band_midpoint * d.weight_pct;
        mDen += d.weight_pct;
      }
    }
    const rwRaw = rwDen ? rwNum / rwDen : 0;
    const mRaw = mDen ? mNum / mDen : 0;
    rw_score = rwDen ? roundTo10(rwRaw < 740 ? rwRaw * 0.96 : rwRaw) : 0;
    math_score = mDen ? roundTo10(mRaw < 740 ? mRaw * 1.02 : mRaw) : 0;
    if (state.settings.baseline_score > 0 && rw_score === 0 && math_score === 0) {
      rw_score = roundTo10(state.settings.baseline_score / 2);
      math_score = Math.max(200, Math.min(800, state.settings.baseline_score - rw_score));
    } else if (state.settings.baseline_score > 0 && rw_score > 0 && math_score === 0) {
      math_score = Math.max(200, Math.min(800, state.settings.baseline_score - rw_score));
    }
    total_score = rw_score + math_score;
  }

  const archetype_stats: ArchetypeStat[] = SEED.archetypes.map((a) => {
    const dom = SEED.domains.find((d) => d.id === a.domain_id)!;
    const atts = attByArch[a.code] || [];
    const corr = atts.filter((x) => x.is_correct).length;
    const validTs = atts.map((x) => x.time_spent_sec).filter((t) => t > 0 && t <= 600);
    return {
      code: a.code,
      domain_id: a.domain_id,
      domain_name: dom.name,
      section: a.section,
      skill: a.skill,
      name: a.name,
      question_count: activeQs.filter((q) => q.archetype_code === a.code).length,
      attempts_count: atts.length,
      correct_count: corr,
      accuracy_pct: atts.length ? +((corr / atts.length) * 100).toFixed(1) : null,
      avg_time_sec: validTs.length ? +(validTs.reduce((s, v) => s + v, 0) / validTs.length).toFixed(1) : null,
    };
  });

  const slowest_archetypes = archetype_stats
    .filter((s) => s.avg_time_sec !== null)
    .sort((a, b) => (b.avg_time_sec || 0) - (a.avg_time_sec || 0))
    .slice(0, 4);

  const nowTs = Date.now();
  const srsList = Object.values(state.srs_cards);
  const dueNow = srsList.filter((c) => !c.resolved && Date.parse(c.next_review_at) <= nowTs).length;
  const totalUnresolved = srsList.filter((c) => !c.resolved).length;

  const plan = getPlanDays(state);
  const totalTasks = plan.reduce((s, d) => s + d.total_count, 0);
  const completedTasks = plan.reduce((s, d) => s + d.completed_count, 0);
  const firstOpen = plan.find((d) => d.completed_count < d.total_count);
  const currentDay = firstOpen ? firstOpen.day : 7;

  const officialImported = activeQs.filter((q) => q.source === "college_board_qb" || q.source === "college_board_linear").length;
  const builtinCnt = allQs.filter((q) => q.source === "builtin").length;
  const commCnt = allQs.filter((q) => q.source === "community_hard").length;
  const gemCnt = activeQs.filter((q) => q.source === "gemini_generated" || q.source === "custom_import").length;

  const topRoi = [...domains]
    .sort((a, b) => ((7 - b.bars) * b.weight_pct - (7 - a.bars) * a.weight_pct) || a.bars - b.bars)
    .slice(0, 3)
    .map((d) => ({
      domain_id: d.id,
      domain_name: d.name,
      bars: d.bars,
      weight_pct: d.weight_pct,
      reason: `${d.name} makes up ${d.weight_pct}% of its section and is currently at ${d.bars}/7 bars (${d.difficulty_label}).`,
    }));

  const { streak, completedToday } = computeStreakDays(state.attempts);
  const lastExport = state.settings.last_skill_export_at;
  const attSince = lastExport
    ? state.attempts.filter((a) => a.attempted_at > lastExport).length
    : state.attempts.length;

  return {
    scores: { rw_score, math_score, total_score },
    baseline: {
      score: state.settings.baseline_score,
      correct: state.settings.baseline_correct,
      total: state.settings.baseline_total,
      practice_test_name: state.settings.practice_test_name,
    },
    target_score: state.settings.target_score,
    test_date: state.settings.test_date,
    timeframe_days: state.settings.timeframe_days || 7,
    onboarded: Boolean(state.settings.onboarded),
    exclude_bluebook: state.settings.exclude_bluebook,
    include_non_official: state.settings.include_non_official,
    streak_days: streak,
    daily_goal_target: state.settings.daily_goal_target || 5,
    daily_completed_today: completedToday,
    domains,
    archetype_stats,
    pacing_summary: {
      rw_avg_sec: rwAvgSec,
      rw_target_sec: 71,
      math_avg_sec: mathAvgSec,
      math_target_sec: 95,
      slowest_archetypes,
    },
    honest_projection: honestProjection,
    plan_summary: {
      current_day: currentDay,
      completed_tasks: completedTasks,
      total_tasks: totalTasks,
    },
    mistakes_summary: {
      due_now: dueNow,
      total_unresolved: totalUnresolved,
    },
    bank_summary: {
      total_questions: activeQs.length,
      total_active_questions: activeQs.length,
      imported_questions: officialImported,
      official_cb_imported: officialImported,
      builtin_questions: builtinCnt,
      community_hard_questions: commCnt,
      gemini_generated_questions: gemCnt,
    },
    skill_sync_status: {
      last_exported_at: lastExport,
      attempts_since_export: attSince,
      questions_since_export: activeQs.length,
    },
    live_stats: {
      total_attempts: state.attempts.length,
      correct_attempts: state.attempts.filter((a) => a.is_correct).length,
      incorrect_attempts: state.attempts.filter((a) => !a.is_correct).length,
    },
    top_roi: topRoi,
    recent_sessions: state.sessions
      .slice(0, 12)
      .map((s) => ({
        id: s.id,
        mode: s.mode,
        title: s.title,
        status: s.status,
        started_at: s.started_at,
        completed_at: s.completed_at,
        total_questions: s.total_questions,
        correct_count: s.correct_count,
        projected_rw: s.projected_rw,
        projected_math: s.projected_math,
        projected_total: s.projected_total,
      })),
  };
}

export function computeDeepAnalytics(state = loadState()): DeepAnalyticsData {
  const dash = computeDashboard(state);
  const allQs = getAllQuestions(state);
  const qById = new Map(allQs.map((q) => [q.id, q]));

  // 1. Score trajectory
  const trajectory: DeepAnalyticsData["score_trajectory"] = [
    {
      label: "Baseline",
      total: dash.baseline.score,
      rw: Math.min(800, dash.baseline.score - 480),
      math: Math.max(200, Math.min(800, dash.baseline.score - Math.min(800, dash.baseline.score - 480))),
      date: "Start",
    },
  ];
  const completedWithScore = [...state.sessions]
    .reverse()
    .filter((s) => s.status === "completed" && s.projected_total);
  for (let i = 0; i < completedWithScore.length; i++) {
    const s = completedWithScore[i];
    trajectory.push({
      label: `#${i + 1} ${s.title.slice(0, 16)}`,
      total: s.projected_total || dash.scores.total_score,
      rw: s.projected_rw || dash.scores.rw_score,
      math: s.projected_math || dash.scores.math_score,
      date: (s.completed_at || s.started_at).slice(0, 10),
    });
  }
  if (trajectory.length === 1 && state.attempts.length > 0) {
    trajectory.push({
      label: "Current",
      total: dash.scores.total_score,
      rw: dash.scores.rw_score,
      math: dash.scores.math_score,
      date: dateKey(),
    });
  }

  // 2. Accuracy x Speed Quadrant
  const quadrant_points: QuadrantArchetypePoint[] = dash.archetype_stats.map((st) => {
    const target = st.section === "reading_writing" ? 71 : 95;
    let quadrant: QuadrantArchetypePoint["quadrant"] = "untested";
    if (st.attempts_count > 0 && st.accuracy_pct !== null) {
      const accurate = st.accuracy_pct >= 80;
      const fast = st.avg_time_sec === null || st.avg_time_sec <= target * 1.1;
      if (accurate && fast) quadrant = "mastered";
      else if (accurate && !fast) quadrant = "accurate_slow";
      else if (!accurate && fast) quadrant = "fast_careless";
      else quadrant = "content_gap";
    }
    return {
      code: st.code,
      name: st.name,
      domain_id: st.domain_id,
      domain_name: st.domain_name,
      section: st.section,
      attempts_count: st.attempts_count,
      correct_count: st.correct_count,
      accuracy_pct: st.accuracy_pct,
      avg_time_sec: st.avg_time_sec,
      target_sec: target,
      quadrant,
    };
  });

  // 3. Confidence Calibration & Solve Methods & Activity
  const confStats: DeepAnalyticsData["confidence_stats"] = {
    sure: { total: 0, correct: 0, overconfident_traps: 0 },
    fifty: { total: 0, correct: 0 },
    guess: { total: 0, correct: 0, lucky_guesses: 0 },
  };
  const methodAcc: Record<SolveMethod, { total: number; corr: number; times: number[] }> = {
    desmos: { total: 0, corr: 0, times: [] },
    algebra: { total: 0, corr: 0, times: [] },
    reading: { total: 0, corr: 0, times: [] },
  };
  const mistakeCauses: Record<string, number> = {};
  const activityByDay: Record<string, number> = {};

  for (const a of state.attempts) {
    const day = dateKey(a.attempted_at);
    activityByDay[day] = (activityByDay[day] || 0) + 1;

    if (a.confidence === "sure") {
      confStats.sure.total += 1;
      if (a.is_correct) confStats.sure.correct += 1;
      else confStats.sure.overconfident_traps += 1;
    } else if (a.confidence === "fifty") {
      confStats.fifty.total += 1;
      if (a.is_correct) confStats.fifty.correct += 1;
    } else if (a.confidence === "guess") {
      confStats.guess.total += 1;
      if (a.is_correct) {
        confStats.guess.correct += 1;
        confStats.guess.lucky_guesses += 1;
      }
    }

    if (a.solve_method && methodAcc[a.solve_method]) {
      const m = methodAcc[a.solve_method];
      m.total += 1;
      if (a.is_correct) m.corr += 1;
      if (a.time_spent_sec > 0 && a.time_spent_sec <= 600) m.times.push(a.time_spent_sec);
    }

    if (!a.is_correct && a.mistake_reason) {
      mistakeCauses[a.mistake_reason] = (mistakeCauses[a.mistake_reason] || 0) + 1;
    }
  }

  for (const c of Object.values(state.srs_cards)) {
    if (!c.resolved && c.last_reason && !mistakeCauses[c.last_reason]) {
      mistakeCauses[c.last_reason] = 1;
    }
  }

  const fmtMethod = (m: { total: number; corr: number; times: number[] }) => ({
    count: m.total,
    accuracy_pct: m.total ? +((m.corr / m.total) * 100).toFixed(1) : null,
    avg_sec: m.times.length ? +(m.times.reduce((s, v) => s + v, 0) / m.times.length).toFixed(1) : null,
  });

  // 4. Intelligent Prescription Engine ("What you're missing to 1600")
  const prescriptions: PrescriptionAction[] = [];
  const slowAccurate = quadrant_points
    .filter((p) => p.quadrant === "accurate_slow")
    .sort((a, b) => (b.avg_time_sec || 0) - (a.avg_time_sec || 0));
  const contentGaps = quadrant_points
    .filter((p) => p.quadrant === "content_gap" || p.quadrant === "fast_careless")
    .sort((a, b) => (a.accuracy_pct ?? 100) - (b.accuracy_pct ?? 100));

  if (slowAccurate.length > 0) {
    const topSlow = slowAccurate[0];
    prescriptions.push({
      id: `rx_speed_${topSlow.code}`,
      priority: "high",
      title: `Speed up ${topSlow.code} (${topSlow.name})`,
      reason: `You're hitting ${topSlow.accuracy_pct}% accuracy here, but averaging ${topSlow.avg_time_sec}s/Q vs ${topSlow.target_sec}s test budget. Under Module 2 pressure that drains minutes needed for final questions.`,
      estimated_gain: "+20–40 pacing pts",
      action_type: "drill",
      action_label: `Run 0.75× Speed Drill (${topSlow.code})`,
      action_params: {
        mode: "exam",
        archetype_codes: [topSlow.code],
        time_pressure: 0.75,
        limit: 8,
        title: `0.75× Speed Drill: ${topSlow.code}`,
      },
    });
  }

  if (contentGaps.length > 0) {
    const topGap = contentGaps[0];
    prescriptions.push({
      id: `rx_gap_${topGap.code}`,
      priority: "high",
      title: `Fix weak accuracy on ${topGap.code} (${topGap.name})`,
      reason: `Currently ${topGap.accuracy_pct}% accuracy across ${topGap.attempts_count} attempt(s). Mastering this pattern closes direct point leaks.`,
      estimated_gain: "+30–50 pts",
      action_type: "drill",
      action_label: `Drill ${topGap.code}`,
      action_params: {
        mode: "rapid_drill",
        archetype_codes: [topGap.code],
        limit: 10,
        title: `Focus Drill: ${topGap.code} ${topGap.name}`,
      },
    });
  }

  if (confStats.sure.overconfident_traps >= 2) {
    prescriptions.push({
      id: "rx_overconfident",
      priority: "medium",
      title: `Watch distractor traps (${confStats.sure.overconfident_traps} 'Sure' misses)`,
      reason:
        "You marked multiple questions as 'Sure' yet picked trap choices. Review the Top 12 SAT Distractor Traps and slow down 5 seconds to verify what the prompt actually asks.",
      estimated_gain: "+20–30 pts",
      action_type: "guide",
      action_label: "Open Distractor Traps Guide",
    });
  }

  if (dash.mistakes_summary.due_now > 0) {
    prescriptions.push({
      id: "rx_mistakes",
      priority: "high",
      title: `Clear ${dash.mistakes_summary.due_now} scheduled mistake review(s)`,
      reason: "Re-solving missed problems inside their SM-2 window locks out repeated errors on test day.",
      estimated_gain: "+20–40 pts",
      action_type: "mistakes",
      action_label: "Review Due Mistakes",
    });
  }

  const lowestDom = [...dash.domains].sort((a, b) => a.bars - b.bars)[0];
  if (lowestDom && lowestDom.bars < 6) {
    prescriptions.push({
      id: `rx_dom_${lowestDom.id}`,
      priority: "high",
      title: `Lift ${lowestDom.name} from ${lowestDom.bars}/7 bars`,
      reason: `${lowestDom.name} is your lowest mastery domain (${lowestDom.weight_pct}% of its section). Moving from ${lowestDom.bars}/7 toward 6/7 produces the biggest jump.`,
      estimated_gain: "+60–110 pts",
      action_type: "drill",
      action_label: `Drill ${lowestDom.name}`,
      action_params: {
        mode: "rapid_drill",
        domain_ids: [lowestDom.id],
        limit: 12,
        title: `${lowestDom.name} Boost Drill`,
      },
    });
  }

  if (dash.scores.total_score >= 1500) {
    prescriptions.push({
      id: "rx_gauntlet_1600",
      priority: "polish",
      title: "Take the Hard Module 2 Gauntlet (1550 -> 1600 Push)",
      reason: `At ${dash.scores.total_score}, your remaining gap is ${1600 - dash.scores.total_score} points — stress-test pure Hard Module 2 questions under strict timing.`,
      estimated_gain: "Final +20–60 pts to 1600",
      action_type: "gauntlet",
      action_label: "Launch 1600 Gauntlet",
      action_params: { mode: "gauntlet", difficulties: ["Hard"], limit: 15, time_pressure: 0.85, title: "Hard 1600 Gauntlet" },
    });
  } else {
    prescriptions.push({
      id: "rx_module1_test",
      priority: "medium",
      title: "Test Module 1 Cutoff & Adaptive Pacing",
      reason: "Check whether your Module 1 score clears the ~58% Math / ~56% R&W threshold needed to unlock Hard Module 2.",
      estimated_gain: "Benchmark readiness",
      action_type: "drill",
      action_label: "Run Math Module 1",
      action_params: { mode: "module_1", section: "math", limit: 15, title: "Math Module 1 Cutoff Test" },
    });
  }

  // Keep qById used cleanly
  void qById;

  return {
    score_trajectory: trajectory,
    quadrant_points,
    confidence_stats: confStats,
    solve_method_stats: {
      desmos: fmtMethod(methodAcc.desmos),
      algebra: fmtMethod(methodAcc.algebra),
      reading: fmtMethod(methodAcc.reading),
    },
    mistake_causes: mistakeCauses,
    gap_to_1600: {
      points_remaining: Math.max(0, 1600 - dash.scores.total_score),
      rw_gap: Math.max(0, 800 - dash.scores.rw_score),
      math_gap: Math.max(0, 800 - dash.scores.math_score),
      weakest_domain: lowestDom?.name || "Algebra",
      slow_but_accurate_count: slowAccurate.length,
      untested_archetypes_count: quadrant_points.filter((p) => p.quadrant === "untested").length,
    },
    prescriptions: prescriptions.slice(0, 5),
    activity_by_day: activityByDay,
  };
}

// -------------------- Plan, Vocab, Mistakes --------------------

export function getPlanDays(state = loadState()): PlanDay[] {
  return SEED.seven_day_plan.map((d) => {
    const tasks = d.tasks.map((t) => {
      const prog = state.plan_progress[t.id];
      return {
        ...t,
        completed: Boolean(prog?.completed),
        completed_at: prog?.completed_at || null,
        notes: prog?.notes || "",
      };
    });
    const completed_count = tasks.filter((t) => t.completed).length;
    return {
      day: d.day,
      title: d.title,
      subtitle: d.subtitle,
      target_hours: d.target_hours,
      projected_score_end_of_day: d.projected_score_end_of_day,
      roi_focus: d.roi_focus,
      tasks,
      completed_count,
      total_count: tasks.length,
    };
  });
}

export function getCurriculumLocal(state = loadState()): CurriculumData {
  const combinedVocab = [...SEED.vocab, ...state.custom_vocab].map((c) => {
    const prog = state.vocab_progress[c.word];
    return {
      ...c,
      mastery_level: prog?.mastery_level ?? 0,
      times_seen: prog?.times_seen ?? 0,
      times_correct: prog?.times_correct ?? 0,
    };
  });
  return {
    desmos_tricks: SEED.desmos_tricks,
    playbooks: SEED.playbooks,
    vocab: combinedVocab,
    domains: SEED.domains.map((d) => ({
      id: d.id,
      section: d.section,
      name: d.name,
      weight_pct: d.weight_pct,
      question_range: d.question_range,
      skills: d.skills,
    })),
  };
}

export function getArchetypesLocal(state = loadState()): ArchetypeDef[] {
  const dash = computeDashboard(state);
  const byCode = new Map(dash.archetype_stats.map((s) => [s.code, s]));
  return SEED.archetypes.map((a) => {
    const st = byCode.get(a.code);
    return {
      ...a,
      question_count: st?.question_count ?? 0,
      attempts_count: st?.attempts_count ?? 0,
      correct_count: st?.correct_count ?? 0,
      accuracy_pct: st?.accuracy_pct ?? null,
      avg_time_sec: st?.avg_time_sec ?? null,
    };
  });
}

export function getMistakesLocal(state = loadState()): {
  due_now: number;
  total_unresolved: number;
  reason_breakdown: Record<string, number>;
  cards: MistakeCard[];
} {
  const allQs = new Map(getAllQuestions(state).map((q) => [q.id, q]));
  const nowTs = Date.now();
  const reason_breakdown: Record<string, number> = {};
  const cards: MistakeCard[] = [];

  for (const srs of Object.values(state.srs_cards)) {
    const q = allQs.get(srs.question_id);
    if (!q) continue;
    const is_due = !srs.resolved && Date.parse(srs.next_review_at) <= nowTs;
    if (!srs.resolved && srs.last_reason) {
      reason_breakdown[srs.last_reason] = (reason_breakdown[srs.last_reason] || 0) + 1;
    }
    cards.push({
      question: q,
      ease: srs.ease,
      interval_hours: srs.interval_hours,
      repetitions: srs.repetitions,
      next_review_at: srs.next_review_at,
      last_quality: srs.last_quality,
      times_missed: srs.times_missed,
      resolved: srs.resolved,
      is_due,
      last_reason: srs.last_reason,
      last_user_answer: srs.last_user_answer,
    });
  }

  cards.sort((a, b) => Number(b.is_due) - Number(a.is_due) || b.times_missed - a.times_missed);
  return {
    due_now: cards.filter((c) => c.is_due).length,
    total_unresolved: cards.filter((c) => !c.resolved).length,
    reason_breakdown,
    cards,
  };
}

// -------------------- Selection & Sessions --------------------

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function queryQuestionsLocal(
  params: Record<string, string | number | boolean | undefined>,
  state = loadState()
): { total: number; items: Question[] } {
  const incNonOff =
    typeof params.include_non_official === "boolean"
      ? params.include_non_official
      : state.settings.include_non_official;
  const exBb = typeof params.exclude_bluebook === "boolean" ? params.exclude_bluebook : true;

  let items = getAllQuestions(state).filter((q) => {
    if (!incNonOff && q.source === "community_hard") return false;
    if (exBb && q.is_bluebook_active) return false;
    if (params.section && q.section !== params.section) return false;
    if (params.domain_id && q.domain_id !== params.domain_id) return false;
    if (params.skill && q.skill !== params.skill) return false;
    if (params.archetype_code && q.archetype_code !== String(params.archetype_code).toUpperCase()) return false;
    if (params.difficulty && q.difficulty !== params.difficulty) return false;
    if (params.source && q.source !== params.source) return false;
    if (params.only_missed && (!state.srs_cards[q.id] || state.srs_cards[q.id].resolved)) return false;
    if (params.bookmarked && !q.bookmarked) return false;
    if (params.has_visual && !q.has_visual) return false;
    if (params.only_unseen && state.attempts.some((a) => a.question_id === q.id)) return false;
    if (params.search) {
      const s = String(params.search).toLowerCase();
      const hay = `${q.id} ${q.passage} ${q.prompt} ${q.skill} ${q.archetype_code} ${q.archetype_name}`.toLowerCase();
      if (!hay.includes(s)) return false;
    }
    return true;
  });

  const total = items.length;
  const offset = Number(params.offset || 0);
  const limit = Number(params.limit || 50);
  items = items.slice(offset, offset + limit);
  return { total, items };
}

const DIFF_RANK: Record<string, number> = { Easy: 0, Medium: 1, Hard: 2 };

interface SelectedBatch {
  questions: Question[];
  wrongPoolRetryIds: string[];
  repeatedMeta: Record<string, { seen_count: number; last_correct: boolean; last_answer: string }>;
}

function selectQuestionsForSession(state: PersistedState, req: Record<string, unknown>): SelectedBatch {
  const officialCbOnly = Boolean(req.official_cb_only);
  const incNonOff = officialCbOnly
    ? false
    : typeof req.include_non_official === "boolean"
    ? req.include_non_official
    : state.settings.include_non_official;
  const exBb = typeof req.exclude_bluebook === "boolean" ? req.exclude_bluebook : state.settings.exclude_bluebook;

  const history = new Map<string, { seen_count: number; last_correct: boolean; last_answer: string }>();
  for (const a of state.attempts) {
    if (!a.user_answer?.trim()) continue;
    const prev = history.get(a.question_id);
    history.set(a.question_id, {
      seen_count: (prev?.seen_count ?? 0) + 1,
      last_correct: a.is_correct,
      last_answer: a.user_answer,
    });
  }

  let pool = getActiveBank(state, { excludeBluebook: exBb, includeNonOfficial: incNonOff });
  const explicitIds = (req.question_ids as string[] | undefined) || [];
  const domainIds = (req.domain_ids as string[] | undefined) || [];
  const skills = (req.skills as string[] | undefined) || [];
  const archCodes = (req.archetype_codes as string[] | undefined) || [];
  const diffs = (req.difficulties as string[] | undefined) || [];
  const sources = officialCbOnly
    ? ["college_board_qb", "college_board_linear"]
    : (req.sources as string[] | undefined) || [];
  const section = req.section as SectionId | undefined;
  const onlyMissed = Boolean(req.only_missed || req.mode === "mistake_review");
  const onlyUnseen = Boolean(req.only_unseen);
  const bookmarked = Boolean(req.bookmarked);
  const mode = String(req.mode || "practice");
  const limit = Math.max(1, Number(req.limit || 15));

  const matchesCore = (q: Question) => {
    if (explicitIds.length && !explicitIds.includes(q.id)) return false;
    if (section && q.section !== section) return false;
    if (domainIds.length && !domainIds.includes(q.domain_id)) return false;
    if (skills.length && !skills.includes(q.skill)) return false;
    if (archCodes.length && !archCodes.includes(q.archetype_code)) return false;
    if (diffs.length && !diffs.includes(q.difficulty)) return false;
    if (sources.length && !sources.includes(q.source)) return false;
    if (bookmarked && !q.bookmarked) return false;
    return true;
  };

  pool = pool.filter(matchesCore);
  if (pool.length === 0) {
    return { questions: [], wrongPoolRetryIds: [], repeatedMeta: {} };
  }

  const isWrongActive = (q: Question) => Boolean(state.srs_cards[q.id] && !state.srs_cards[q.id].resolved);
  const wrongActive = shuffle(pool.filter(isWrongActive));
  const unseen = shuffle(pool.filter((q) => !history.has(q.id) && !isWrongActive(q)));
  const previouslyRight = shuffle(pool.filter((q) => history.has(q.id) && !isWrongActive(q)));

  const wrongPoolRetryIds: string[] = [];
  const repeatedMeta: Record<string, { seen_count: number; last_correct: boolean; last_answer: string }> = {};
  let picked: Question[] = [];

  if (explicitIds.length > 0) {
    picked = pool.slice(0, limit);
    for (const q of picked) {
      if (isWrongActive(q)) wrongPoolRetryIds.push(q.id);
    }
  } else if (onlyMissed) {
    picked = wrongActive.slice(0, limit);
    for (const q of picked) wrongPoolRetryIds.push(q.id);
  } else if (onlyUnseen) {
    picked = unseen.slice(0, limit);
    picked.sort((a, b) => (DIFF_RANK[a.difficulty] ?? 1) - (DIFF_RANK[b.difficulty] ?? 1));
  } else {
    // Primary queue strictly avoids repeating questions while unseen exist,
    // weaving periodic retries from the Wrong Pool for active reinforcement.
    const shouldWeaveWrong =
      mode !== "exam" && mode !== "adaptive_mock" && wrongActive.length > 0 && limit >= 4;
    const retryTarget = shouldWeaveWrong ? Math.min(wrongActive.length, Math.max(1, Math.floor(limit / 5)), 3) : 0;
    const retrySlice = wrongActive.slice(0, retryTarget);
    for (const rq of retrySlice) wrongPoolRetryIds.push(rq.id);

    const remainingSlots = limit - retrySlice.length;
    const freshSlice = unseen.slice(0, remainingSlots);
    freshSlice.sort((a, b) => (DIFF_RANK[a.difficulty] ?? 1) - (DIFF_RANK[b.difficulty] ?? 1));

    const combined: Question[] = [...freshSlice];
    if (combined.length + retrySlice.length < limit) {
      const needMore = limit - combined.length - retrySlice.length;
      const extraSlice = [...wrongActive.slice(retryTarget), ...previouslyRight].slice(0, needMore);
      combined.push(...extraSlice);
    }

    // Interleave wrong-pool retries roughly every 4th-5th slot
    if (retrySlice.length === 0) {
      picked = combined.slice(0, limit);
    } else {
      picked = [];
      let rIdx = 0;
      const step = Math.max(2, Math.floor(combined.length / retrySlice.length));
      for (let i = 0; i < combined.length; i++) {
        picked.push(combined[i]);
        if (rIdx < retrySlice.length && (i + 1) % step === 0) {
          picked.push(retrySlice[rIdx++]);
        }
      }
      while (rIdx < retrySlice.length && picked.length < limit) {
        picked.push(retrySlice[rIdx++]);
      }
      picked = picked.slice(0, limit);
    }
  }

  const retrySet = new Set(wrongPoolRetryIds);
  for (const q of picked) {
    if (isWrongActive(q) && !retrySet.has(q.id)) {
      wrongPoolRetryIds.push(q.id);
      retrySet.add(q.id);
    }
    const hist = history.get(q.id);
    if (hist) {
      repeatedMeta[q.id] = hist;
    }
  }

  return { questions: picked, wrongPoolRetryIds, repeatedMeta };
}

const RW_DOMAIN_ORDER: Record<string, number> = {
  craft_structure: 0,
  info_ideas: 1,
  standard_english: 2,
  expression_ideas: 3,
};

function selectModuleMixLocal(
  state: PersistedState,
  section: SectionId,
  targetMode: "module_1" | "module_2_hard" | "module_2_easy",
  excludeBluebook: boolean,
  includeNonOfficial: boolean,
  limit: number,
  sources?: string[],
  excludeIds?: Set<string>
): Question[] {
  const attemptedSet = new Set(state.attempts.filter((a) => a.user_answer?.trim()).map((a) => a.question_id));
  const rawPool = getActiveBank(state, { excludeBluebook, includeNonOfficial }).filter(
    (q) =>
      q.section === section &&
      (!sources || sources.length === 0 || sources.includes(q.source)) &&
      (!excludeIds || !excludeIds.has(q.id))
  );

  // Shuffle within tier first, then prioritize: Unseen first, Official CB ahead of built-in
  const pool = shuffle(rawPool).sort((a, b) => {
    const seenDiff = (attemptedSet.has(a.id) ? 1 : 0) - (attemptedSet.has(b.id) ? 1 : 0);
    if (seenDiff !== 0) return seenDiff;
    const cbA = a.source === "college_board_qb" || a.source === "college_board_linear" ? 0 : 1;
    const cbB = b.source === "college_board_qb" || b.source === "college_board_linear" ? 0 : 1;
    return cbA - cbB;
  });

  const want =
    targetMode === "module_1"
      ? ([["Easy", 0.35], ["Medium", 0.45], ["Hard", 0.2]] as const)
      : targetMode === "module_2_hard"
      ? ([["Hard", 0.7], ["Medium", 0.3], ["Easy", 0]] as const)
      : ([["Easy", 0.65], ["Medium", 0.35], ["Hard", 0]] as const);

  // Balance picks proportionally across section domains while hitting Easy/Medium/Hard quotas
  const secDomains = SEED.domains.filter((d) => d.section === section);
  const domQuotas = new Map<string, number>();
  for (const d of secDomains) {
    domQuotas.set(d.id, Math.max(1, Math.round((d.weight_pct / 100) * limit)));
  }
  const domPicked = new Map<string, number>();

  const picked: Question[] = [];
  const used = new Set<string>();
  for (const [d, frac] of want) {
    let targetCnt = Math.round(limit * frac);
    // Pass 1: respect domain quotas
    for (const q of pool) {
      if (targetCnt <= 0 || picked.length >= limit) break;
      if (q.difficulty !== d || used.has(q.id)) continue;
      if ((domPicked.get(q.domain_id) || 0) < (domQuotas.get(q.domain_id) || 99)) {
        picked.push(q);
        used.add(q.id);
        domPicked.set(q.domain_id, (domPicked.get(q.domain_id) || 0) + 1);
        targetCnt -= 1;
      }
    }
    // Pass 2: fill any remaining difficulty quota
    for (const q of pool) {
      if (targetCnt <= 0 || picked.length >= limit) break;
      if (q.difficulty === d && !used.has(q.id)) {
        picked.push(q);
        used.add(q.id);
        targetCnt -= 1;
      }
    }
  }
  for (const q of pool) {
    if (picked.length >= limit) break;
    if (!used.has(q.id)) {
      picked.push(q);
      used.add(q.id);
    }
  }

  if (section === "reading_writing") {
    picked.sort(
      (a, b) =>
        (RW_DOMAIN_ORDER[a.domain_id] ?? 9) - (RW_DOMAIN_ORDER[b.domain_id] ?? 9) ||
        (DIFF_RANK[a.difficulty] ?? 1) - (DIFF_RANK[b.difficulty] ?? 1)
    );
  } else {
    picked.sort((a, b) => (DIFF_RANK[a.difficulty] ?? 1) - (DIFF_RANK[b.difficulty] ?? 1));
  }
  return picked.slice(0, limit);
}

function loadSessionPayload(state: PersistedState, s: StoredSession): ActiveSession {
  const allById = new Map(getAllQuestions(state).map((q) => [q.id, q]));
  const questions = (s.config.question_ids || []).map((id) => allById.get(id)).filter((x): x is Question => Boolean(x));
  const attempts: Record<string, SessionAttempt> = {};
  for (const a of state.attempts) {
    if (a.session_id === s.id) {
      attempts[a.question_id] = a;
    }
  }
  return {
    id: s.id,
    mode: s.mode,
    title: s.title,
    status: s.status,
    total_questions: s.total_questions,
    correct_count: s.correct_count,
    projected_rw: s.projected_rw,
    projected_math: s.projected_math,
    projected_total: s.projected_total,
    config: s.config,
    questions,
    attempts,
  };
}

export function createSessionLocal(req: Record<string, unknown>): ActiveSession {
  const state = loadState();
  const mode = String(req.mode || "practice");
  const timePressure = typeof req.time_pressure === "number" ? Math.max(0.5, Math.min(1.5, req.time_pressure)) : 1.0;
  const exBb = typeof req.exclude_bluebook === "boolean" ? req.exclude_bluebook : state.settings.exclude_bluebook;
  const officialCbOnly = Boolean(req.official_cb_only);
  const sources = officialCbOnly
    ? ["college_board_qb", "college_board_linear"]
    : (req.sources as string[] | undefined) || undefined;
  const incNonOff = officialCbOnly
    ? false
    : typeof req.include_non_official === "boolean"
    ? req.include_non_official
    : state.settings.include_non_official;

  const sid = `sess_${Date.now().toString(36)}_${Math.random().toString(16).slice(2, 6)}`;
  let cfg: ActiveSession["config"];
  let title = String(req.title || "");
  let totalQ = 0;

  if (mode === "adaptive_mock") {
    const scale = String(req.mock_scale || "compact");
    const scope = (req.adaptive_scope as "full" | "rw" | "math" | undefined) || "full";
    if (scope === "math") {
      const mathPer = scale === "full" ? 22 : 8;
      const m1 = selectModuleMixLocal(state, "math", "module_1", exBb, incNonOff, mathPer, sources);
      if (m1.length === 0) {
        throw new Error(
          officialCbOnly
            ? "No Math Official College Board questions available."
            : "No Math questions available."
        );
      }
      const mIds = m1.map((q) => q.id);
      cfg = {
        stage: "math_m1",
        adaptive_scope: "math",
        mock_scale: scale,
        stages: { math_m1: mIds, math_m2: [] },
        question_ids: mIds,
        rw_m2_hard: null,
        math_m2_hard: null,
        time_limit_sec: Math.round((scale === "full" ? 35 * 60 : 13 * 60) * timePressure),
        time_pressure: timePressure,
        sources,
        official_cb_only: officialCbOnly,
      };
      title = title || (scale === "full" ? "Math-Only Adaptive SAT Test (44 Qs)" : "Compact Math Adaptive Test");
      totalQ = mIds.length;
    } else {
      const rwPer = scale === "full" ? 27 : 10;
      const rwM1 = selectModuleMixLocal(state, "reading_writing", "module_1", exBb, incNonOff, rwPer, sources);
      if (rwM1.length === 0) {
        throw new Error(
          officialCbOnly
            ? "No Reading & Writing Official College Board questions available."
            : "No Reading & Writing questions available."
        );
      }
      const rwIds = rwM1.map((q) => q.id);
      cfg = {
        stage: "rw_m1",
        adaptive_scope: scope,
        mock_scale: scale,
        stages: { rw_m1: rwIds, rw_m2: [], math_m1: [], math_m2: [] },
        question_ids: rwIds,
        rw_m2_hard: null,
        math_m2_hard: null,
        time_limit_sec: Math.round((scale === "full" ? 32 * 60 : 12 * 60) * timePressure),
        time_pressure: timePressure,
        sources,
        official_cb_only: officialCbOnly,
      };
      title =
        title ||
        (scope === "rw"
          ? scale === "full"
            ? "R&W-Only Adaptive SAT Test (54 Qs)"
            : "Compact R&W Adaptive Test"
          : scale === "full"
          ? "Full Adaptive SAT Practice Test (98 Qs)"
          : "Compact Adaptive SAT Test (36 Qs)");
      totalQ = rwIds.length;
    }
  } else if (mode === "module_1" || mode === "module_2_hard" || mode === "module_2_easy") {
    const sec = (req.section as SectionId) || "math";
    const defCnt = sec === "reading_writing" ? 27 : 22;
    const reqLim = Number(req.limit || 0);
    const cnt = reqLim > 0 && reqLim !== 15 ? reqLim : defCnt;
    const qs = selectModuleMixLocal(state, sec, mode, exBb, incNonOff, cnt, sources);
    if (qs.length === 0) {
      throw new Error(
        officialCbOnly
          ? `No imported Official College Board questions available for ${sec === "math" ? "Math" : "R&W"}. Upload the matching College Board PDF first.`
          : "No questions available for this module."
      );
    }
    const secLabel = sec === "reading_writing" ? "R&W" : "Math";
    const modLabel =
      mode === "module_1" ? "Module 1" : mode === "module_2_hard" ? "Module 2 (Hard)" : "Module 2 (Standard)";
    const baseSec = qs.length < defCnt ? qs.length * (sec === "reading_writing" ? 71 : 95) : sec === "reading_writing" ? 32 * 60 : 35 * 60;
    cfg = {
      stage: mode,
      section: sec,
      question_ids: qs.map((q) => q.id),
      time_limit_sec: Math.round(baseSec * timePressure),
      time_pressure: timePressure,
      sources,
      official_cb_only: officialCbOnly,
    };
    title = title || `${secLabel} ${modLabel} (${qs.length} Qs)`;
    totalQ = qs.length;
  } else {
    const mergedReq =
      mode === "gauntlet" && !((req.difficulties as string[] | undefined)?.length)
        ? { ...req, difficulties: ["Hard"] }
        : req;
    let batch = selectQuestionsForSession(state, mergedReq);
    if (batch.questions.length === 0 && mode === "gauntlet") {
      // Fall back to Medium+Hard if insufficient pure Hard questions for filter
      batch = selectQuestionsForSession(state, { ...req, difficulties: ["Hard", "Medium"] });
    }
    const qs = batch.questions;
    if (qs.length === 0) {
      throw new Error(
        mode === "mistake_review" || req.only_missed
          ? "No wrong-pool questions match those filters right now."
          : officialCbOnly
          ? "No imported Official College Board questions match your filters. Try adjusting filters or uploading more CB PDFs."
          : "No questions match your selected filters."
      );
    }
    const perQ = req.section === "reading_writing" ? 71 : 95;
    const isTimed = mode === "exam" || mode === "gauntlet" || timePressure < 1;
    cfg = {
      stage: mode === "gauntlet" ? "gauntlet" : "single",
      section: (req.section as SectionId) || undefined,
      question_ids: qs.map((q) => q.id),
      time_limit_sec: isTimed ? Math.max(30, Math.round(qs.length * perQ * timePressure)) : null,
      time_pressure: timePressure,
      survival_lives: typeof req.survival_lives === "number" ? req.survival_lives : null,
      sources,
      official_cb_only: officialCbOnly,
      wrong_pool_retry_ids: batch.wrongPoolRetryIds,
      repeated_meta: batch.repeatedMeta,
      filter_snapshot: {
        section: (req.section as SectionId) || undefined,
        domain_ids: (req.domain_ids as string[] | undefined) || [],
        skills: (req.skills as string[] | undefined) || [],
        archetype_codes: (req.archetype_codes as string[] | undefined) || [],
        difficulties: (req.difficulties as string[] | undefined) || [],
        official_cb_only: officialCbOnly,
        only_missed: Boolean(req.only_missed || mode === "mistake_review"),
        only_unseen: Boolean(req.only_unseen),
        mode,
      },
    };
    title =
      title ||
      (mode === "gauntlet"
        ? "1600 Hard Gauntlet"
        : mode === "rapid_drill"
        ? "Rapid Drill"
        : mode === "mistake_review"
        ? "Mistake Review"
        : "Practice Drill");
    totalQ = qs.length;
  }

  const sess: StoredSession = {
    id: sid,
    mode,
    title,
    status: "in_progress",
    started_at: nowIso(),
    completed_at: null,
    total_questions: totalQ,
    correct_count: 0,
    projected_rw: null,
    projected_math: null,
    projected_total: null,
    config: cfg,
  };
  state.sessions.unshift(sess);
  saveState(state);
  return loadSessionPayload(state, sess);
}

export function getSessionLocal(sessionId: string): ActiveSession {
  const state = loadState();
  const s = state.sessions.find((x) => x.id === sessionId);
  if (!s) throw new Error("Session not found");
  return loadSessionPayload(state, s);
}

export function submitAnswerLocal(sessionId: string, payload: Record<string, unknown>) {
  const state = loadState();
  const sess = state.sessions.find((x) => x.id === sessionId);
  if (!sess) throw new Error("Session not found");
  const qid = String(payload.question_id);
  const q = getAllQuestions(state).find((x) => x.id === qid);
  if (!q) throw new Error("Question not found");

  const ans = String(payload.user_answer || "");
  const hasSelfGrade = typeof payload.self_graded_correct === "boolean";
  const isOk = hasSelfGrade
    ? Boolean(payload.self_graded_correct)
    : ans.trim()
    ? gradeQuestionClient(q, ans)
    : false;
  const ts = nowIso();

  const existingIdx = state.attempts.findIndex((a) => a.session_id === sessionId && a.question_id === qid);
  const attemptObj: StoredAttempt = {
    id: existingIdx >= 0 ? state.attempts[existingIdx].id : Date.now() + Math.floor(Math.random() * 1000),
    session_id: sessionId,
    question_id: qid,
    user_answer: ans,
    is_correct: isOk,
    time_spent_sec: Number(payload.time_spent_sec || 0),
    eliminated: (payload.eliminated as string[]) || [],
    flagged: Boolean(payload.flagged),
    mistake_reason: String(payload.mistake_reason || ""),
    confidence: payload.confidence as ConfidenceRating | undefined,
    solve_method: payload.solve_method as SolveMethod | undefined,
    attempted_at: ts,
  };

  if (existingIdx >= 0) state.attempts[existingIdx] = attemptObj;
  else state.attempts.push(attemptObj);

  sess.correct_count = state.attempts.filter((a) => a.session_id === sessionId && a.is_correct).length;

  let clearedFromWrongPool = false;
  if (ans.trim() || hasSelfGrade) {
    const prevSrs = state.srs_cards[qid];
    if (!isOk) {
      const next = sm2Next(prevSrs?.ease ?? 2.3, prevSrs?.interval_hours ?? 2.0, prevSrs?.repetitions ?? 0, 1);
      state.srs_cards[qid] = {
        question_id: qid,
        ease: next.ease,
        interval_hours: next.ivl,
        repetitions: next.reps,
        next_review_at: next.nxt,
        last_quality: 1,
        times_missed: (prevSrs?.times_missed ?? 0) + (existingIdx >= 0 ? 0 : 1),
        resolved: false,
        last_reason: attemptObj.mistake_reason || prevSrs?.last_reason || "",
        last_user_answer: ans,
      };
    } else if (prevSrs && !prevSrs.resolved) {
      const next = sm2Next(prevSrs.ease, prevSrs.interval_hours, prevSrs.repetitions, 4);
      clearedFromWrongPool = true;
      state.srs_cards[qid] = {
        ...prevSrs,
        ease: next.ease,
        interval_hours: next.ivl,
        repetitions: next.reps,
        next_review_at: next.nxt,
        last_quality: 4,
        resolved: true,
      };
    }
  }

  saveState(state);
  if (["exam", "adaptive_mock", "module_1", "module_2_hard", "module_2_easy"].includes(sess.mode)) {
    return { saved: true, question_id: qid };
  }
  return {
    saved: true,
    question_id: qid,
    is_correct: isOk,
    cleared_from_wrong_pool: clearedFromWrongPool,
    correct_answer: q.correct_answer,
    accepted_answers: q.accepted_answers,
    rationale: q.rationale,
    trap_analysis: q.trap_analysis,
    desmos_tip: q.desmos_tip,
    desmos_expressions: q.desmos_expressions,
    rule_tag: q.rule_tag,
  };
}

export function advanceModuleLocal(sessionId: string): ActiveSession {
  const state = loadState();
  const sess = state.sessions.find((x) => x.id === sessionId);
  if (!sess) throw new Error("Session not found");

  const cfg = sess.config;
  const scale = cfg.mock_scale || "compact";
  const rwPer = scale === "full" ? 27 : 10;
  const mathPer = scale === "full" ? 22 : 8;
  const exBb = state.settings.exclude_bluebook;
  const officialCbOnly = Boolean(cfg.official_cb_only);
  const sources = cfg.sources;
  const incNonOff = officialCbOnly ? false : state.settings.include_non_official;
  const tp = cfg.time_pressure || 1.0;

  let routingMsg = "";
  const stages = { ...(cfg.stages || {}) };
  const attMap = new Map(state.attempts.filter((a) => a.session_id === sessionId).map((a) => [a.question_id, a]));

  if (cfg.stage === "rw_m1") {
    const rw1 = stages.rw_m1 || [];
    const ok = rw1.filter((id) => attMap.get(id)?.is_correct).length;
    const hard = rw1.length > 0 && ok / rw1.length >= 0.62;
    cfg.rw_m2_hard = hard;
    const nextQs = selectModuleMixLocal(
      state,
      "reading_writing",
      hard ? "module_2_hard" : "module_2_easy",
      exBb,
      incNonOff,
      rwPer,
      sources,
      new Set(cfg.question_ids)
    );
    stages.rw_m2 = nextQs.map((q) => q.id);
    cfg.stage = "rw_m2";
    cfg.stages = stages;
    cfg.question_ids = [...cfg.question_ids, ...stages.rw_m2];
    cfg.time_limit_sec = Math.round((scale === "full" ? 32 * 60 : 12 * 60) * tp);
    routingMsg = `R&W Module 1: ${ok}/${rw1.length} (${rw1.length ? Math.round((ok / rw1.length) * 100) : 0}%) -> Routed to ${hard ? "Hard" : "Standard"} Module 2`;
  } else if (cfg.stage === "rw_m2" && cfg.adaptive_scope !== "rw") {
    const math1 = selectModuleMixLocal(
      state,
      "math",
      "module_1",
      exBb,
      incNonOff,
      mathPer,
      sources,
      new Set(cfg.question_ids)
    );
    stages.math_m1 = math1.map((q) => q.id);
    cfg.stage = "math_m1";
    cfg.stages = stages;
    cfg.question_ids = [...cfg.question_ids, ...stages.math_m1];
    cfg.time_limit_sec = Math.round((scale === "full" ? 35 * 60 : 13 * 60) * tp);
    routingMsg = "Starting Math Module 1";
  } else if (cfg.stage === "math_m1") {
    const m1 = stages.math_m1 || [];
    const ok = m1.filter((id) => attMap.get(id)?.is_correct).length;
    const hard = m1.length > 0 && ok / m1.length >= 0.64;
    cfg.math_m2_hard = hard;
    const nextQs = selectModuleMixLocal(
      state,
      "math",
      hard ? "module_2_hard" : "module_2_easy",
      exBb,
      incNonOff,
      mathPer,
      sources,
      new Set(cfg.question_ids)
    );
    stages.math_m2 = nextQs.map((q) => q.id);
    cfg.stage = "math_m2";
    cfg.stages = stages;
    cfg.question_ids = [...cfg.question_ids, ...stages.math_m2];
    cfg.time_limit_sec = Math.round((scale === "full" ? 35 * 60 : 13 * 60) * tp);
    routingMsg = `Math Module 1: ${ok}/${m1.length} (${m1.length ? Math.round((ok / m1.length) * 100) : 0}%) -> Routed to ${hard ? "Hard" : "Standard"} Module 2`;
  }

  sess.total_questions = cfg.question_ids.length;
  saveState(state);
  const payload = loadSessionPayload(state, sess);
  payload.routing_message = routingMsg;
  return payload;
}

export function completeSessionLocal(sessionId: string): ActiveSession {
  const state = loadState();
  const sess = state.sessions.find((x) => x.id === sessionId);
  if (!sess) throw new Error("Session not found");

  const attMap = new Map(state.attempts.filter((a) => a.session_id === sessionId).map((a) => [a.question_id, a]));
  const corrCnt = Array.from(attMap.values()).filter((a) => a.is_correct).length;
  let routingMsg = "";

  if (sess.mode === "adaptive_mock" && sess.config.stages) {
    const st = sess.config.stages;
    const scope = sess.config.adaptive_scope || "full";
    const cnt = (ids: string[]) => [ids.filter((id) => attMap.get(id)?.is_correct).length, ids.length];
    const [rw1Ok, rw1Tot] = cnt(st.rw_m1 || []);
    const [rw2Ok, rw2Tot] = cnt(st.rw_m2 || []);
    const [m1Ok, m1Tot] = cnt(st.math_m1 || []);
    const [m2Ok, m2Tot] = cnt(st.math_m2 || []);
    sess.projected_rw =
      scope === "math" || rw1Tot === 0 ? null : scoreSection(rw1Ok, rw1Tot, rw2Ok, rw2Tot, Boolean(sess.config.rw_m2_hard));
    sess.projected_math =
      scope === "rw" || m1Tot === 0 ? null : scoreSection(m1Ok, m1Tot, m2Ok, m2Tot, Boolean(sess.config.math_m2_hard));
    sess.projected_total =
      sess.projected_rw !== null && sess.projected_math !== null
        ? sess.projected_rw + sess.projected_math
        : sess.projected_rw || sess.projected_math;
  } else {
    if (sess.mode === "module_1" && sess.config.question_ids.length > 0) {
      const cutoff = sess.config.section === "reading_writing" ? 0.56 : 0.58;
      const cleared = corrCnt / sess.config.question_ids.length >= cutoff;
      routingMsg = `Scored ${corrCnt}/${sess.config.question_ids.length} — ${
        cleared
          ? "Cleared Hard Module 2 cutoff!"
          : "Below Hard Module 2 cutoff — target Medium & Hard accuracy."
      }`;
    }
    const d = computeDashboard(state);
    sess.projected_rw = d.scores.rw_score;
    sess.projected_math = d.scores.math_score;
    sess.projected_total = d.scores.total_score;
  }

  sess.status = "completed";
  sess.completed_at = nowIso();
  sess.correct_count = corrCnt;
  sess.total_questions = sess.config.question_ids.length;
  saveState(state);

  const payload = loadSessionPayload(state, sess);
  if (routingMsg) payload.routing_message = routingMsg;
  payload.dashboard = computeDashboard(state);
  return payload;
}

// -------------------- Prompts, Sync, Custom Additions --------------------

export function syncGeminiSessionLocal(rawText: string, titleOverride?: string) {
  const obj = extractFirstJsonObject(rawText);
  if (!obj || !Array.isArray(obj.results)) {
    throw new Error("No valid SAT1600_SYNC results array found.");
  }
  const state = loadState();
  const title = String(obj.title || titleOverride || "AI Coach Practice Session");
  const sid = `sess_sync_${Date.now().toString(36)}`;
  const results = obj.results as Array<Record<string, unknown>>;
  const allQs = new Map(getAllQuestions(state).map((q) => [q.id, q]));

  let synced = 0;
  let mistakesAdded = 0;
  const qIds: string[] = [];

  for (const r of results) {
    const qid = String(r.question_id || "").trim();
    if (!qid || !allQs.has(qid)) continue;
    const isOk = Boolean(r.is_correct);
    const ans = String(r.user_answer || "");
    const tSec = Number(r.time_spent_sec || 60);
    const reason = String(r.mistake_reason || "");
    qIds.push(qid);
    synced += 1;

    state.attempts.push({
      id: Date.now() + synced,
      session_id: sid,
      question_id: qid,
      user_answer: ans,
      is_correct: isOk,
      time_spent_sec: tSec,
      eliminated: [],
      flagged: false,
      mistake_reason: reason,
      attempted_at: nowIso(),
    });

    if (!isOk) {
      mistakesAdded += 1;
      const prev = state.srs_cards[qid];
      const next = sm2Next(prev?.ease ?? 2.3, prev?.interval_hours ?? 2.0, prev?.repetitions ?? 0, 1);
      state.srs_cards[qid] = {
        question_id: qid,
        ease: next.ease,
        interval_hours: next.ivl,
        repetitions: next.reps,
        next_review_at: next.nxt,
        last_quality: 1,
        times_missed: (prev?.times_missed ?? 0) + 1,
        resolved: false,
        last_reason: reason || "ai_sync_miss",
        last_user_answer: ans,
      };
    }
  }

  state.sessions.unshift({
    id: sid,
    mode: "ai_sync",
    title,
    status: "completed",
    started_at: nowIso(),
    completed_at: nowIso(),
    total_questions: synced,
    correct_count: state.attempts.filter((a) => a.session_id === sid && a.is_correct).length,
    projected_rw: null,
    projected_math: null,
    projected_total: null,
    config: { stage: "sync", question_ids: qIds },
  });

  saveState(state);
  return {
    type: "synced_session",
    session_id: sid,
    total_results: results.length,
    synced_attempts: synced,
    mistakes_added: mistakesAdded,
    dashboard: computeDashboard(state),
  };
}

export function buildQuestionPromptLocal(question: Question, mode: string, userAnswer?: string): string {
  const modeNote =
    mode === "hint"
      ? "Give ONE concise guiding hint to help me unlock the next step. DO NOT reveal the correct answer letter/number yet."
      : mode === "harder_questions"
      ? "Generate 3 MORE difficult SAT questions matching this archetype with full rationales, Desmos steps, and Open1600 JSON."
      : `Explain why my answer (${userAnswer || "none"}) is right or wrong, show the fastest method + Desmos setup, and explain why each wrong choice is a trap.`;

  return `Question ${question.id} [${question.archetype_code} · ${question.domain_name} · ${question.difficulty}]\n${
    question.passage ? `Passage:\n${question.passage}\n\n` : ""
  }Prompt:\n${question.prompt}\n${
    question.choices.length ? question.choices.map((c) => `${c.label}. ${c.text}`).join("\n") : ""
  }\n\nTask: ${modeNote}`;
}

export function buildMasterCoachPromptLocal(dash = computeDashboard()): string {
  return `Act as my personal Digital SAT tutor (Open1600 · ${dash.timeframe_days}-day study horizon -> ${dash.target_score}).

Current Profile:
- Projected: ${dash.scores.total_score} (R&W ${dash.scores.rw_score} | Math ${dash.scores.math_score})
- Domain Bars (1-7):
${dash.domains.map((d) => `  - ${d.name} (${d.weight_pct}%): ${d.bars}/7`).join("\n")}

Help me plan and execute my next practice session focusing on my weakest domains and slowest question types.`;
}

export function buildCustomQuizPromptLocal(params: {
  archetype_codes?: string[];
  section?: string;
  module_mode?: string;
  difficulties?: string[];
  goal?: string;
  count?: number;
}): string {
  const dash = computeDashboard();
  return `Build a ${params.count || 10}-question Digital SAT ${params.section || "mixed"} drill (${
    params.module_mode || "custom"
  }) targeting archetypes [${(params.archetype_codes || []).join(", ") || "weakest types"}] at [${
    (params.difficulties || ["Medium", "Hard"]).join("/")
  }] difficulty for goal "${params.goal || "drill"}".
My score is ${dash.scores.total_score} (R&W ${dash.scores.rw_score} | Math ${dash.scores.math_score}).
Quiz me ONE question at a time without spoiling the answer, track speed vs ${
    params.section === "reading_writing" ? "71s" : "95s"
  }/Q, and at the end output one \`SAT1600_SYNC\` JSON summary block.`;
}

export function addCustomQuestionLocal(q: Question): Question {
  void upsertImportedQuestionsBatch([q]);
  return q;
}

export async function addCustomQuestionsBatchLocal(
  qs: Question[]
): Promise<{ added: number; updated: number }> {
  return upsertImportedQuestionsBatch(qs);
}

export async function clearImportedBankLocal(onlyOfficialCb = false): Promise<void> {
  await clearImportedQuestions(onlyOfficialCb);
}

export function addCustomVocabLocal(card: VocabCard): VocabCard {
  const state = loadState();
  state.custom_vocab = [card, ...state.custom_vocab.filter((c) => c.word.toLowerCase() !== card.word.toLowerCase())];
  saveState(state);
  return card;
}
