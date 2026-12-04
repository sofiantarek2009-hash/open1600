/**
 * Open1600 Psychometric 3PL IRT & Official Digital SAT Blueprint Engine
 *
 * Implements:
 * - Official Digital SAT domain weights (R&W: 28/26/26/20; Math: 35/35/15/15)
 * - Exact per-module difficulty & ~25% Math SPR (Grid-In) quotas + Bluebook item ordering
 * - Deterministic 8-form disjoint partitioning of Official CB Question Bank items (Tests 1–8)
 * - 3-Parameter Logistic (3PL) IRT Bayesian EAP quadrature estimator ([-3.2, +3.2])
 * - 2-Stage Adaptive Module 2 routing probability & scaled 400–1600 score equating
 */

import type { DomainMastery, Question, SectionId } from "../types";

export type Difficulty = "Easy" | "Medium" | "Hard";

export const OFFICIAL_RW_WEIGHTS: Record<string, number> = {
  craft_structure: 0.28,
  info_ideas: 0.26,
  standard_english: 0.26,
  expression_ideas: 0.2,
};

export const OFFICIAL_MATH_WEIGHTS: Record<string, number> = {
  algebra: 0.35,
  advanced_math: 0.35,
  problem_solving_data: 0.15,
  geometry_trig: 0.15,
};

export const OFFICIAL_RW_DOMAIN_ORDER: Record<string, number> = {
  craft_structure: 0,
  info_ideas: 1,
  standard_english: 2,
  expression_ideas: 3,
};

export const OFFICIAL_RW_SKILL_ORDER: Record<string, number> = {
  "Words in Context": 0,
  "Text Structure and Purpose": 1,
  "Cross-Text Connections": 2,
  "Central Ideas and Details": 3,
  "Command of Evidence: Textual": 4,
  "Command of Evidence: Quantitative": 5,
  Inferences: 6,
  Boundaries: 7,
  "Form, Structure, and Sense": 8,
  Transitions: 9,
  "Rhetorical Synthesis": 10,
};

const DOMAIN_DISPLAY_NAMES: Record<string, string> = {
  craft_structure: "Craft and Structure",
  info_ideas: "Information and Ideas",
  standard_english: "Standard English Conventions",
  expression_ideas: "Expression of Ideas",
  algebra: "Algebra",
  advanced_math: "Advanced Math",
  problem_solving_data: "Problem-Solving and Data Analysis",
  geometry_trig: "Geometry and Trigonometry",
};

const DIFF_RANK: Record<string, number> = { Easy: 0, Medium: 1, Hard: 2 };
const DIFFS: readonly Difficulty[] = ["Easy", "Medium", "Hard"];
const CB_SOURCES = new Set(["college_board_qb", "college_board_linear"]);

// Digital SAT Test Characteristic Curve anchors [theta -> 200-800 scaled score]
const TCC_ANCHORS: ReadonlyArray<readonly [number, number]> = [
  [-3.0, 200],
  [-2.5, 240],
  [-1.8, 310],
  [-1.2, 390],
  [-0.6, 460],
  [0.0, 540],
  [0.5, 610],
  [1.0, 680],
  [1.5, 740],
  [2.0, 780],
  [2.45, 800],
];

// 65 quadrature nodes in [-3.2, +3.2] (step 0.1)
const THETA_GRID: number[] = Array.from({ length: 65 }, (_, i) => +(-3.2 + i * 0.1).toFixed(2));

export interface IrtItemParams {
  a: number;
  b: number;
  c: number;
}

export interface ScoredAttemptRecord {
  question: Question;
  is_correct: boolean;
  time_spent_sec: number;
  attempted_at: string;
  is_timed_mock?: boolean;
}

export interface BlueprintSummary {
  domain_counts: Record<string, number>;
  difficulty_counts: Record<string, number>;
  spr_count: number;
  official_cb_count: number;
  total: number;
}

export function roundTo10(v: number): number {
  return Math.max(200, Math.min(800, Math.round(v / 10) * 10));
}

export function roundTotalTo10(v: number): number {
  return Math.max(400, Math.min(1600, Math.round(v / 10) * 10));
}

/** Standard normal CDF approximation (Abramowitz & Stegun 7.1.26). */
function normCdf(z: number): number {
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erf =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) *
      Math.exp(-x * x);
  return 0.5 * (1 + sign * erf);
}

export function itemParams(q: Question): IrtItemParams {
  const isSpr = q.question_type === "spr";
  const c = isSpr ? 0.02 : 0.2;
  const aBump = isSpr ? 0.1 : 0;
  if (q.difficulty === "Easy") {
    return { a: 1.05 + aBump, b: -1.15, c };
  }
  if (q.difficulty === "Hard") {
    return { a: 1.55 + aBump, b: 1.35, c };
  }
  return { a: 1.3 + aBump, b: 0.05, c };
}

export function probCorrect3PL(theta: number, p: IrtItemParams): number {
  const z = -1.7 * p.a * (theta - p.b);
  const logistic = 1 / (1 + Math.exp(Math.max(-35, Math.min(35, z))));
  return p.c + (1 - p.c) * logistic;
}

export function thetaToSatContinuous(theta: number): number {
  if (theta <= TCC_ANCHORS[0][0]) return 200;
  const last = TCC_ANCHORS[TCC_ANCHORS.length - 1];
  if (theta >= last[0]) return 800;
  for (let i = 1; i < TCC_ANCHORS.length; i++) {
    const [t0, s0] = TCC_ANCHORS[i - 1];
    const [t1, s1] = TCC_ANCHORS[i];
    if (theta <= t1) {
      const frac = (theta - t0) / (t1 - t0);
      return s0 + frac * (s1 - s0);
    }
  }
  return 540;
}

export function thetaToSatScore(theta: number): number {
  return roundTo10(thetaToSatContinuous(theta));
}

export function satScoreToTheta(score: number): number {
  const clamped = Math.max(200, Math.min(800, score));
  for (let i = 1; i < TCC_ANCHORS.length; i++) {
    const [t0, s0] = TCC_ANCHORS[i - 1];
    const [t1, s1] = TCC_ANCHORS[i];
    if (clamped <= s1) {
      const frac = (clamped - s0) / Math.max(1, s1 - s0);
      return +(t0 + frac * (t1 - t0)).toFixed(3);
    }
  }
  return 0;
}

interface EapResponse {
  params: IrtItemParams;
  is_correct: boolean;
  weight: number;
}

function runEapQuadrature(
  responses: EapResponse[],
  priorMu: number,
  priorSigma: number
): { theta: number; seTheta: number } {
  const logPost = new Float64Array(THETA_GRID.length);
  const invVar = 1 / (2 * priorSigma * priorSigma);

  for (let k = 0; k < THETA_GRID.length; k++) {
    const th = THETA_GRID[k];
    let lp = -((th - priorMu) * (th - priorMu)) * invVar;
    for (let j = 0; j < responses.length; j++) {
      const { params, is_correct, weight } = responses[j];
      const p = Math.max(1e-6, Math.min(1 - 1e-6, probCorrect3PL(th, params)));
      lp += weight * Math.log(is_correct ? p : 1 - p);
    }
    logPost[k] = lp;
  }

  let maxLp = -Infinity;
  for (let k = 0; k < logPost.length; k++) {
    if (logPost[k] > maxLp) maxLp = logPost[k];
  }

  let sumW = 0;
  let mean = 0;
  const probs = new Float64Array(THETA_GRID.length);
  for (let k = 0; k < THETA_GRID.length; k++) {
    const w = Math.exp(logPost[k] - maxLp);
    probs[k] = w;
    sumW += w;
    mean += w * THETA_GRID[k];
  }
  const theta = sumW > 0 ? mean / sumW : priorMu;

  let varSum = 0;
  for (let k = 0; k < THETA_GRID.length; k++) {
    const d = THETA_GRID[k] - theta;
    varSum += probs[k] * d * d;
  }
  const seTheta = Math.max(0.08, Math.sqrt(sumW > 0 ? varSum / sumW : priorSigma * priorSigma));
  return { theta, seTheta };
}

function buildWeightedResponses(records: ScoredAttemptRecord[]): EapResponse[] {
  if (records.length === 0) return [];
  const sorted = [...records].sort((a, b) => a.attempted_at.localeCompare(b.attempted_at));

  // Collapse repeated attempts on the same question_id to keep latest solve (with damped retry credit)
  const byQid = new Map<string, { rec: ScoredAttemptRecord; count: number; hadTimedMock: boolean }>();
  for (const r of sorted) {
    const prev = byQid.get(r.question.id);
    if (!prev) {
      byQid.set(r.question.id, { rec: r, count: 1, hadTimedMock: Boolean(r.is_timed_mock) });
    } else {
      byQid.set(r.question.id, {
        rec: r,
        count: prev.count + 1,
        hadTimedMock: prev.hadTimedMock || Boolean(r.is_timed_mock),
      });
    }
  }

  const unique = Array.from(byQid.values());
  const n = unique.length;
  return unique.map(({ rec, count, hadTimedMock }, idx) => {
    const ageFromRecent = Math.max(0, n - 1 - idx - 24);
    const recencyW = ageFromRecent > 0 ? Math.max(0.55, Math.pow(0.5, ageFromRecent / 45)) : 1.0;
    const retryW = count > 1 ? 0.75 : 1.0;
    const sourceW = CB_SOURCES.has(rec.question.source) ? 1.0 : 0.85;
    const examW = hadTimedMock || rec.is_timed_mock ? 1.3 : 1.0;
    return {
      params: itemParams(rec.question),
      is_correct: rec.is_correct,
      weight: recencyW * retryW * sourceW * examW,
    };
  });
}

export interface SectionIrtResult {
  tested: boolean;
  count: number;
  estScore: number;
  theta: number;
  seTheta: number;
  semPts: number;
  hardM2Prob: number;
  routing: "Hard Module 2" | "Borderline" | "Standard Module 2 (Cap ~600)" | "Untested";
  pacingDragPts: number;
  domainBreakdown: Array<{
    domain_id: string;
    name: string;
    section: SectionId;
    weight_pct: number;
    est_score: number;
    attempts: number;
    accuracy_pct: number | null;
  }>;
}

export function estimateSectionIRT(params: {
  section: SectionId;
  records: ScoredAttemptRecord[];
  baselineSectionScore: number;
  latestMockScore: number | null;
  avgTimeSec: number | null;
}): SectionIrtResult {
  const { section, records, baselineSectionScore, latestMockScore, avgTimeSec } = params;
  const weightsMap = section === "reading_writing" ? OFFICIAL_RW_WEIGHTS : OFFICIAL_MATH_WEIGHTS;
  const domainOrder = Object.keys(weightsMap);

  const priorMu = baselineSectionScore > 0 ? satScoreToTheta(baselineSectionScore) : 0.0;
  const priorSigma = baselineSectionScore > 0 ? 0.85 : 1.15;

  if (records.length === 0 && !latestMockScore) {
    return {
      tested: false,
      count: 0,
      estScore: 0,
      theta: priorMu,
      seTheta: priorSigma,
      semPts: 50,
      hardM2Prob: normCdf((priorMu - (section === "reading_writing" ? -0.08 : -0.02)) / priorSigma),
      routing: "Untested",
      pacingDragPts: 0,
      domainBreakdown: domainOrder.map((domId) => ({
        domain_id: domId,
        name: DOMAIN_DISPLAY_NAMES[domId] || domId,
        section,
        weight_pct: Math.round(weightsMap[domId] * 100),
        est_score: 0,
        attempts: 0,
        accuracy_pct: null,
      })),
    };
  }

  const allResponses = buildWeightedResponses(records);
  const { theta: secTheta, seTheta } =
    allResponses.length > 0
      ? runEapQuadrature(allResponses, priorMu, priorSigma)
      : { theta: satScoreToTheta(latestMockScore || 540), seTheta: 0.4 };

  // Evaluate each official domain with empirical Bayes shrinkage to section ability
  let weightedDomainTheta = 0;
  let totalWeight = 0;
  let domainsTestedCount = 0;

  const domResults: SectionIrtResult["domainBreakdown"] = [];
  for (const domId of domainOrder) {
    const w = weightsMap[domId];
    const domRecs = records.filter((r) => r.question.domain_id === domId);
    let domTheta = secTheta;
    let accPct: number | null = null;
    if (domRecs.length > 0) {
      domainsTestedCount += 1;
      const domCorr = domRecs.filter((r) => r.is_correct).length;
      accPct = +((domCorr / domRecs.length) * 100).toFixed(1);
      const domResps = buildWeightedResponses(domRecs);
      // Center domain prior tightly around section ability so sparse domains don't swing wildly
      domTheta = runEapQuadrature(domResps, secTheta, 0.7).theta;
    }
    weightedDomainTheta += w * domTheta;
    totalWeight += w;
    domResults.push({
      domain_id: domId,
      name: DOMAIN_DISPLAY_NAMES[domId] || domId,
      section,
      weight_pct: Math.round(w * 100),
      est_score: domRecs.length > 0 ? thetaToSatScore(domTheta) : thetaToSatScore(secTheta),
      attempts: domRecs.length,
      accuracy_pct: accPct,
    });
  }

  // When >= 2 domains have been tested, blend section ability with official blueprint domain-weighted ability;
  // when 1 domain is tested, secTheta avoids double-counting those attempts against their own prior.
  const domCompositeTheta = totalWeight > 0 ? weightedDomainTheta / totalWeight : secTheta;
  const effTheta = domainsTestedCount >= 2 ? 0.6 * secTheta + 0.4 * domCompositeTheta : secTheta;

  const routingCut = section === "reading_writing" ? -0.08 : -0.02;
  const hardM2Prob = Math.max(0.01, Math.min(0.99, normCdf((effTheta - routingCut) / Math.hypot(seTheta, 0.25))));

  const scoreHard = thetaToSatContinuous(effTheta);
  const scoreLower = Math.min(600, scoreHard - 15);
  let rawContinuous =
    records.length >= 6 ? hardM2Prob * scoreHard + (1 - hardM2Prob) * scoreLower : scoreHard;

  if (latestMockScore) {
    if (records.length === 0) {
      rawContinuous = latestMockScore;
    } else {
      rawContinuous = 0.35 * latestMockScore + 0.65 * rawContinuous;
    }
  }

  const targetSec = section === "reading_writing" ? 71 : 95;
  let pacingDragPts = 0;
  if (records.length >= 6 && avgTimeSec !== null && avgTimeSec > targetSec * 1.2) {
    const overrunRatio = (avgTimeSec - targetSec) / targetSec;
    pacingDragPts = Math.min(30, Math.max(10, Math.round((overrunRatio * 40) / 10) * 10));
  }

  const estScore = roundTo10(rawContinuous - pacingDragPts);
  const hiPts = thetaToSatContinuous(effTheta + seTheta);
  const loPts = thetaToSatContinuous(effTheta - seTheta);
  const semPts = Math.max(10, Math.min(80, Math.round(((hiPts - loPts) / 2) / 10) * 10));

  const routing: SectionIrtResult["routing"] =
    hardM2Prob >= 0.65
      ? "Hard Module 2"
      : hardM2Prob >= 0.4
      ? "Borderline"
      : "Standard Module 2 (Cap ~600)";

  return {
    tested: true,
    count: records.length,
    estScore,
    theta: +effTheta.toFixed(3),
    seTheta: +seTheta.toFixed(3),
    semPts,
    hardM2Prob: +hardM2Prob.toFixed(3),
    routing,
    pacingDragPts,
    domainBreakdown: domResults,
  };
}

export interface TopTierProjectionResult {
  ready: boolean;
  confidence: "insufficient" | "early" | "moderate" | "high";
  sample_size: number;
  score_low: number;
  score_mid: number;
  score_high: number;
  rw_est: number;
  math_est: number;
  rw_sem: number;
  math_sem: number;
  rw_hard_m2_prob: number;
  math_hard_m2_prob: number;
  rw_tested: boolean;
  math_tested: boolean;
  rw_routing: "Hard Module 2" | "Borderline" | "Standard Module 2 (Cap ~600)" | "Untested";
  math_routing: "Hard Module 2" | "Borderline" | "Standard Module 2 (Cap ~600)" | "Untested";
  pacing_drag_pts: number;
  verdict: string;
  model_version: string;
  difficulty_breakdown: Record<"Easy" | "Medium" | "Hard", { correct: number; total: number }>;
  domain_breakdown: SectionIrtResult["domainBreakdown"];
}

export function computeTopTierProjection(params: {
  records: ScoredAttemptRecord[];
  baselineTotalScore: number;
  latestRwMockScore: number | null;
  latestMathMockScore: number | null;
  rwAvgSec: number | null;
  mathAvgSec: number | null;
  domains?: DomainMastery[];
}): TopTierProjectionResult {
  const {
    records,
    baselineTotalScore,
    latestRwMockScore,
    latestMathMockScore,
    rwAvgSec,
    mathAvgSec,
    domains = [],
  } = params;

  const rwRecs = records.filter((r) => r.question.section === "reading_writing");
  const mathRecs = records.filter((r) => r.question.section === "math");

  const diffBreakdown: Record<"Easy" | "Medium" | "Hard", { correct: number; total: number }> = {
    Easy: { correct: 0, total: 0 },
    Medium: { correct: 0, total: 0 },
    Hard: { correct: 0, total: 0 },
  };
  for (const r of records) {
    const d = r.question.difficulty as "Easy" | "Medium" | "Hard";
    if (diffBreakdown[d]) {
      diffBreakdown[d].total += 1;
      if (r.is_correct) diffBreakdown[d].correct += 1;
    }
  }

  const sampleSize = records.length;
  if (sampleSize < 1 && !latestRwMockScore && !latestMathMockScore) {
    const baselineHalf = baselineTotalScore > 0 ? roundTo10(baselineTotalScore / 2) : 0;
    const emptyRw = estimateSectionIRT({
      section: "reading_writing",
      records: [],
      baselineSectionScore: baselineHalf,
      latestMockScore: null,
      avgTimeSec: null,
    });
    const emptyMath = estimateSectionIRT({
      section: "math",
      records: [],
      baselineSectionScore: baselineHalf,
      latestMockScore: null,
      avgTimeSec: null,
    });
    return {
      ready: false,
      confidence: "insufficient",
      sample_size: 0,
      score_low: 0,
      score_mid: 0,
      score_high: 0,
      rw_est: 0,
      math_est: 0,
      rw_sem: 50,
      math_sem: 50,
      rw_hard_m2_prob: emptyRw.hardM2Prob,
      math_hard_m2_prob: emptyMath.hardM2Prob,
      rw_tested: false,
      math_tested: false,
      rw_routing: "Untested",
      math_routing: "Untested",
      pacing_drag_pts: 0,
      verdict:
        "Solve your first question or take an Adaptive Practice Test so the 3PL IRT engine can compute your live score.",
      model_version: "3PL-IRT-Blueprint-v1",
      difficulty_breakdown: diffBreakdown,
      domain_breakdown: [...emptyRw.domainBreakdown, ...emptyMath.domainBreakdown],
    };
  }

  const baselineHalf = baselineTotalScore > 0 ? roundTo10(baselineTotalScore / 2) : 0;
  const rwRes = estimateSectionIRT({
    section: "reading_writing",
    records: rwRecs,
    baselineSectionScore: baselineHalf,
    latestMockScore: latestRwMockScore,
    avgTimeSec: rwAvgSec,
  });
  const mathRes = estimateSectionIRT({
    section: "math",
    records: mathRecs,
    baselineSectionScore: baselineHalf,
    latestMockScore: latestMathMockScore,
    avgTimeSec: mathAvgSec,
  });

  // Cross-section conservative prior if only 1 section has evidence
  const rwEst = rwRes.tested
    ? rwRes.estScore
    : baselineHalf > 0
    ? baselineHalf
    : roundTo10(0.45 * 540 + 0.55 * mathRes.estScore);
  const mathEst = mathRes.tested
    ? mathRes.estScore
    : baselineHalf > 0
    ? baselineHalf
    : roundTo10(0.45 * 540 + 0.55 * rwRes.estScore);

  const rawMid = roundTotalTo10(rwEst + mathEst);
  const totalSem = Math.round(Math.hypot(rwRes.semPts, mathRes.semPts) / 10) * 10;
  const spread = Math.max(20, Math.min(90, totalSem));
  const scoreLow = roundTotalTo10(rawMid - spread);
  const scoreHigh = roundTotalTo10(rawMid + spread);

  const confidence: "early" | "moderate" | "high" =
    latestRwMockScore || latestMathMockScore || sampleSize >= 50
      ? "high"
      : sampleSize >= 18
      ? "moderate"
      : "early";

  const weakDom = [...domains]
    .filter((d) => d.attempts_count > 0 && (d.accuracy_pct ?? 100) < 75)
    .sort((a, b) => (a.accuracy_pct ?? 100) - (b.accuracy_pct ?? 100))[0];

  const verdictParts: string[] = [];
  if (
    (rwRes.tested && rwRes.count >= 4 && rwRes.routing === "Standard Module 2 (Cap ~600)") ||
    (mathRes.tested && mathRes.count >= 4 && mathRes.routing === "Standard Module 2 (Cap ~600)")
  ) {
    const capped =
      rwRes.routing === "Standard Module 2 (Cap ~600)" && mathRes.routing === "Standard Module 2 (Cap ~600)"
        ? "both sections"
        : rwRes.routing === "Standard Module 2 (Cap ~600)"
        ? "Reading & Writing"
        : "Math";
    verdictParts.push(
      `Module 1 IRT trajectory in ${capped} sits below the Hard Module 2 cutoff (~600 ceiling) — prioritize Medium accuracy.`
    );
  } else if (rawMid >= 1460) {
    verdictParts.push("IRT ability cleanly clears Hard Module 2 routing; remaining gains come from Hard-tier consistency.");
  } else {
    verdictParts.push("Tracking competitively for Hard Module 2 routing with clear points available in Medium & Hard tiers.");
  }
  if (!rwRes.tested) {
    verdictParts.push("R&W is cross-estimated from Math/baseline until you solve R&W questions.");
  } else if (!mathRes.tested) {
    verdictParts.push("Math is cross-estimated from R&W/baseline until you solve Math questions.");
  }
  if (weakDom) {
    verdictParts.push(`Top ROI fix: ${weakDom.name} (${weakDom.accuracy_pct}% accuracy).`);
  }
  const dragTotal = rwRes.pacingDragPts + mathRes.pacingDragPts;
  if (dragTotal > 0) {
    verdictParts.push(`Slow average pacing applies -${dragTotal} pts speed penalty.`);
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
    rw_sem: rwRes.semPts,
    math_sem: mathRes.semPts,
    rw_hard_m2_prob: rwRes.hardM2Prob,
    math_hard_m2_prob: mathRes.hardM2Prob,
    rw_tested: rwRes.tested,
    math_tested: mathRes.tested,
    rw_routing: rwRes.routing,
    math_routing: mathRes.routing,
    pacing_drag_pts: dragTotal,
    verdict: verdictParts.join(" "),
    model_version: "3PL-IRT-Blueprint-v1",
    difficulty_breakdown: diffBreakdown,
    domain_breakdown: [...rwRes.domainBreakdown, ...mathRes.domainBreakdown],
  };
}

/** Exact Adaptive Mock section scorer (M1 + M2 items + Hard/Standard Module 2 routing). */
export function scoreAdaptiveMockSectionIRT(params: {
  m1Items: Array<{ q: Question; correct: boolean }>;
  m2Items: Array<{ q: Question; correct: boolean }>;
  routedHard: boolean;
}): number {
  const all = [...params.m1Items, ...params.m2Items];
  if (all.length === 0) return 200;
  const totalCorrect = all.filter((x) => x.correct).length;
  if (totalCorrect === 0) return 200;
  if (totalCorrect === all.length && params.routedHard) return 800;

  const responses: EapResponse[] = all.map((item, idx) => ({
    params: itemParams(item.q),
    is_correct: item.correct,
    // Module 2 items reflect routed difficulty precision
    weight: idx >= params.m1Items.length ? 1.15 : 1.0,
  }));

  const { theta } = runEapQuadrature(responses, 0.0, 1.4);
  let score = thetaToSatContinuous(theta);

  const acc = totalCorrect / all.length;
  if (params.routedHard && acc >= 0.94) {
    // Upper tail calibration so missing 1-2 items on Hard M2 stays in authentic 760-790 band
    score = Math.max(score, 740 + (acc - 0.9) * 600);
  }

  if (!params.routedHard) {
    return Math.min(600, roundTo10(score));
  }
  return Math.max(440, roundTo10(score));
}

// -------------------- Exact Blueprint Allocator & Disjoint CB Tests 1-8 --------------------

function largestRemainderQuotas(weights: Record<string, number>, total: number): Record<string, number> {
  const keys = Object.keys(weights);
  const raw = keys.map((k) => ({ key: k, exact: (weights[k] || 0) * total }));
  const out: Record<string, number> = {};
  let used = 0;
  for (const r of raw) {
    const fl = Math.floor(r.exact);
    out[r.key] = fl;
    used += fl;
  }
  const remainders = [...raw].sort((a, b) => b.exact - Math.floor(b.exact) - (a.exact - Math.floor(a.exact)));
  let idx = 0;
  while (used < total && remainders.length > 0) {
    out[remainders[idx % remainders.length].key] += 1;
    used += 1;
    idx += 1;
  }
  return out;
}

export function computeBlueprintQuotas(params: {
  section: SectionId;
  targetMode: "module_1" | "module_2_hard" | "module_2_easy";
  limit: number;
  moduleIndex?: 1 | 2;
}): {
  domainQuotas: Record<string, number>;
  diffQuotas: Record<Difficulty, number>;
  sprTarget: number;
} {
  const { section, targetMode, limit } = params;
  const modIdx = params.moduleIndex || (targetMode === "module_1" ? 1 : 2);

  let domainQuotas: Record<string, number>;
  if (section === "reading_writing" && limit === 27) {
    domainQuotas =
      modIdx === 1
        ? { craft_structure: 8, info_ideas: 7, standard_english: 7, expression_ideas: 5 }
        : { craft_structure: 7, info_ideas: 7, standard_english: 7, expression_ideas: 6 };
  } else if (section === "math" && limit === 22) {
    domainQuotas =
      modIdx === 1
        ? { algebra: 8, advanced_math: 7, problem_solving_data: 4, geometry_trig: 3 }
        : { algebra: 7, advanced_math: 8, problem_solving_data: 3, geometry_trig: 4 };
  } else {
    domainQuotas = largestRemainderQuotas(
      section === "reading_writing" ? OFFICIAL_RW_WEIGHTS : OFFICIAL_MATH_WEIGHTS,
      limit
    );
  }

  const diffWeights: Record<Difficulty, number> =
    targetMode === "module_1"
      ? section === "reading_writing"
        ? { Easy: 0.33, Medium: 0.41, Hard: 0.26 }
        : { Easy: 0.32, Medium: 0.41, Hard: 0.27 }
      : targetMode === "module_2_hard"
      ? section === "reading_writing"
        ? { Easy: 0.07, Medium: 0.3, Hard: 0.63 }
        : { Easy: 0.09, Medium: 0.27, Hard: 0.64 }
      : section === "reading_writing"
      ? { Easy: 0.56, Medium: 0.37, Hard: 0.07 }
      : { Easy: 0.55, Medium: 0.36, Hard: 0.09 };

  const diffQuotas = largestRemainderQuotas(diffWeights, limit) as Record<Difficulty, number>;
  const sprTarget =
    section === "math" ? (limit === 22 ? (modIdx === 1 ? 6 : 5) : Math.round(limit * 0.25)) : 0;

  return { domainQuotas, diffQuotas, sprTarget };
}

function build2DMatrixTargets(
  domainQuotas: Record<string, number>,
  diffQuotas: Record<Difficulty, number>,
  total: number
): Record<string, Record<Difficulty, number>> {
  const domains = Object.keys(domainQuotas);
  const matrix: Record<string, Record<Difficulty, number>> = {};
  for (const d of domains) matrix[d] = { Easy: 0, Medium: 0, Hard: 0 };
  if (total <= 0) return matrix;

  const remDom = { ...domainQuotas };
  const remDiff = { ...diffQuotas };

  // Largest-remainder initial allocation respecting marginal sums
  const cells: Array<{ dom: string; diff: Difficulty; rem: number }> = [];
  for (const dom of domains) {
    for (const diff of DIFFS) {
      const exact = (domainQuotas[dom] * diffQuotas[diff]) / total;
      const fl = Math.min(remDom[dom], remDiff[diff], Math.floor(exact));
      matrix[dom][diff] = fl;
      remDom[dom] -= fl;
      remDiff[diff] -= fl;
      cells.push({ dom, diff, rem: exact - fl });
    }
  }
  cells.sort((a, b) => b.rem - a.rem);
  for (const cell of cells) {
    while (remDom[cell.dom] > 0 && remDiff[cell.diff] > 0) {
      matrix[cell.dom][cell.diff] += 1;
      remDom[cell.dom] -= 1;
      remDiff[cell.diff] -= 1;
    }
  }
  // Finish any residual marginals greedily
  for (const dom of domains) {
    for (const diff of DIFFS) {
      while (remDom[dom] > 0 && remDiff[diff] > 0) {
        matrix[dom][diff] += 1;
        remDom[dom] -= 1;
        remDiff[diff] -= 1;
      }
    }
  }
  return matrix;
}

export function selectBlueprintModuleQuestions(
  rawPool: Question[],
  opts: {
    section: SectionId;
    targetMode: "module_1" | "module_2_hard" | "module_2_easy";
    limit: number;
    moduleIndex?: 1 | 2;
    attemptedSet?: Set<string>;
    excludeIds?: Set<string>;
    random?: () => number;
  }
): { questions: Question[]; blueprintSummary: BlueprintSummary } {
  const { section, targetMode, limit, moduleIndex, attemptedSet, excludeIds } = opts;
  const rand = opts.random || Math.random;

  const eligible = rawPool.filter(
    (q) => q.section === section && (!excludeIds || !excludeIds.has(q.id))
  );

  // Shuffle within equivalence classes first, then sort: Unseen -> Official CB
  const withJitter = eligible.map((q) => ({ q, j: rand() }));
  withJitter.sort((a, b) => {
    const seenA = attemptedSet?.has(a.q.id) ? 1 : 0;
    const seenB = attemptedSet?.has(b.q.id) ? 1 : 0;
    if (seenA !== seenB) return seenA - seenB;
    const cbA = CB_SOURCES.has(a.q.source) ? 0 : 1;
    const cbB = CB_SOURCES.has(b.q.source) ? 0 : 1;
    if (cbA !== cbB) return cbA - cbB;
    return a.j - b.j;
  });
  const sortedPool = withJitter.map((x) => x.q);

  const { domainQuotas, diffQuotas, sprTarget } = computeBlueprintQuotas({
    section,
    targetMode,
    limit,
    moduleIndex,
  });
  const matrix = build2DMatrixTargets(domainQuotas, diffQuotas, limit);

  const picked: Question[] = [];
  const usedIds = new Set<string>();
  const domPicked: Record<string, number> = {};
  const skillCounts: Record<string, number> = {};
  let sprPicked = 0;

  const pickBest = (
    cands: Question[],
    allowSpr: boolean,
    preferSpr: boolean
  ): Question | undefined => {
    const usable = cands.filter((q) => !usedIds.has(q.id));
    if (usable.length === 0) return undefined;
    // Prefer underrepresented skills & match SPR need
    const ranked = [...usable].sort((a, b) => {
      if (section === "math") {
        const aSpr = a.question_type === "spr";
        const bSpr = b.question_type === "spr";
        if (preferSpr && aSpr !== bSpr) return aSpr ? -1 : 1;
        if (!allowSpr && aSpr !== bSpr) return aSpr ? 1 : -1;
      }
      return (skillCounts[a.skill] || 0) - (skillCounts[b.skill] || 0);
    });
    return ranked[0];
  };

  const commit = (q: Question) => {
    picked.push(q);
    usedIds.add(q.id);
    domPicked[q.domain_id] = (domPicked[q.domain_id] || 0) + 1;
    skillCounts[q.skill] = (skillCounts[q.skill] || 0) + 1;
    if (q.question_type === "spr") sprPicked += 1;
  };

  // Pass 1: Strict (domain × difficulty) matrix cells while tracking Math ~25% SPR budget
  const domains = Object.keys(domainQuotas);
  let totalTargetCells = 0;
  for (const dom of domains) {
    for (const diff of DIFFS) totalTargetCells += matrix[dom][diff];
  }

  for (const dom of domains) {
    for (const diff of DIFFS) {
      let need = matrix[dom][diff];
      while (need > 0 && picked.length < limit) {
        const remainingSlots = Math.max(1, limit - picked.length);
        const remainingSprNeed = Math.max(0, sprTarget - sprPicked);
        const preferSpr = section === "math" && remainingSprNeed > 0 && remainingSprNeed >= remainingSlots * 0.25;
        const allowSpr = section !== "math" || sprPicked < sprTarget || remainingSlots <= remainingSprNeed;
        const cellCands = sortedPool.filter((q) => q.domain_id === dom && q.difficulty === diff);
        const chosen = pickBest(cellCands, allowSpr, preferSpr);
        if (!chosen) break;
        commit(chosen);
        need -= 1;
      }
    }
  }

  // Pass 2: Preserve exact domain quotas (35/35/15/15 Math; 28/26/26/20 R&W) across any difficulty in same domain
  for (const dom of domains) {
    while ((domPicked[dom] || 0) < (domainQuotas[dom] || 0) && picked.length < limit) {
      const remainingSprNeed = Math.max(0, sprTarget - sprPicked);
      const cands = sortedPool.filter((q) => q.domain_id === dom);
      const chosen = pickBest(cands, true, remainingSprNeed > 0);
      if (!chosen) break;
      commit(chosen);
    }
  }

  // Pass 3: Fill any remaining slots up to limit if pool was sparse
  while (picked.length < limit) {
    const remainingSprNeed = Math.max(0, sprTarget - sprPicked);
    const chosen = pickBest(sortedPool, true, remainingSprNeed > 0);
    if (!chosen) break;
    commit(chosen);
  }
  void totalTargetCells;

  // Bluebook exam ordering
  if (section === "reading_writing") {
    picked.sort(
      (a, b) =>
        (OFFICIAL_RW_DOMAIN_ORDER[a.domain_id] ?? 9) - (OFFICIAL_RW_DOMAIN_ORDER[b.domain_id] ?? 9) ||
        (OFFICIAL_RW_SKILL_ORDER[a.skill] ?? 99) - (OFFICIAL_RW_SKILL_ORDER[b.skill] ?? 99) ||
        (DIFF_RANK[a.difficulty] ?? 1) - (DIFF_RANK[b.difficulty] ?? 1)
    );
  } else {
    // Easy -> Medium -> Hard progression while interleaving domains so consecutive items vary
    picked.sort(
      (a, b) =>
        (DIFF_RANK[a.difficulty] ?? 1) - (DIFF_RANK[b.difficulty] ?? 1) ||
        (a.question_type === "spr" ? 1 : 0) - (b.question_type === "spr" ? 1 : 0)
    );
  }

  const finalQs = picked.slice(0, limit);
  const domain_counts: Record<string, number> = {};
  const difficulty_counts: Record<string, number> = {};
  let spr_count = 0;
  let official_cb_count = 0;
  for (const q of finalQs) {
    domain_counts[q.domain_id] = (domain_counts[q.domain_id] || 0) + 1;
    difficulty_counts[q.difficulty] = (difficulty_counts[q.difficulty] || 0) + 1;
    if (q.question_type === "spr") spr_count += 1;
    if (CB_SOURCES.has(q.source)) official_cb_count += 1;
  }

  return {
    questions: finalQs,
    blueprintSummary: {
      domain_counts,
      difficulty_counts,
      spr_count,
      official_cb_count,
      total: finalQs.length,
    },
  };
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const OFFICIAL_CB_PRACTICE_FORM_COUNT = 8;

/**
 * Deterministically partitions all Official CB Question Bank items into 8 completely disjoint
 * Official CB Practice Test forms stratified by (section, domain_id, difficulty, question_type).
 */
export function getOfficialCbPracticeFormPool(allCbQuestions: Question[], formNumber: number): Question[] {
  const formIdx = Math.max(1, Math.min(OFFICIAL_CB_PRACTICE_FORM_COUNT, Math.floor(formNumber))) - 1;
  const official = allCbQuestions
    .filter((q) => CB_SOURCES.has(q.source))
    .sort((a, b) => a.id.localeCompare(b.id));

  const strata = new Map<string, Question[]>();
  for (const q of official) {
    const key = `${q.section}|${q.domain_id}|${q.difficulty}|${q.question_type}`;
    const list = strata.get(key);
    if (list) list.push(q);
    else strata.set(key, [q]);
  }

  const rng = mulberry32(20261204);
  const out: Question[] = [];
  for (const key of Array.from(strata.keys()).sort()) {
    const arr = strata.get(key)!;
    // Fisher-Yates seeded shuffle inside stratum
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    for (let i = 0; i < arr.length; i++) {
      if (i % OFFICIAL_CB_PRACTICE_FORM_COUNT === formIdx) {
        out.push(arr[i]);
      }
    }
  }
  return out;
}
