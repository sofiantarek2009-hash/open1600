import { Activity, AlertTriangle, ArrowUpDown, Calculator, CheckCircle2, Clock, Flame, HelpCircle, Play, Target, TrendingDown, TrendingUp, Wand2, Zap } from "lucide-react";
import { useState } from "react";
import { getAllQuestions } from "../engine/localEngine";
import type { AppView, DashboardData, DeepAnalyticsData, QuadrantArchetypePoint, Question } from "../types";

interface AnalyticsViewProps {
  dashboard: DashboardData;
  analytics: DeepAnalyticsData;
  onStartDrill: (opts: Record<string, unknown>) => void;
  onDrillSimilar?: (q: Question, count?: number) => void;
  onNavigate: (view: AppView) => void;
}

type SortKey = "code" | "accuracy" | "speed" | "attempts";

const QUADRANT_LABELS: Record<QuadrantArchetypePoint["quadrant"], { label: string; cls: string }> = {
  mastered: { label: "Fast & Accurate", cls: "pill-easy" },
  accurate_slow: { label: "Accurate · Too Slow", cls: "pill-medium" },
  fast_careless: { label: "Fast · Careless", cls: "pill-medium" },
  content_gap: { label: "Needs Review", cls: "pill-hard" },
  untested: { label: "Not Tested Yet", cls: "pill" },
};

export function AnalyticsView({ dashboard, analytics, onStartDrill, onDrillSimilar, onNavigate }: AnalyticsViewProps) {
  const [tier, setTier] = useState<"simple" | "deep">("deep");
  const [sortBy, setSortBy] = useState<SortKey>("speed");
  const [sortAsc, setSortAsc] = useState(false);

  const toggleSort = (k: SortKey) => {
    if (sortBy === k) setSortAsc((v) => !v);
    else {
      setSortBy(k);
      setSortAsc(k === "code");
    }
  };

  const testedPoints = analytics.quadrant_points.filter((p) => p.attempts_count > 0);
  const strongestTopics = [...testedPoints]
    .filter((p) => (p.accuracy_pct ?? 0) >= 75)
    .sort((a, b) => {
      const accDiff = (b.accuracy_pct ?? 0) - (a.accuracy_pct ?? 0);
      if (accDiff !== 0) return accDiff;
      return (a.avg_time_sec ?? 999) - (b.avg_time_sec ?? 999);
    })
    .slice(0, 8);
  const weakestTopics = [...testedPoints]
    .filter((p) => (p.accuracy_pct ?? 100) < 75 || p.quadrant === "content_gap" || p.quadrant === "fast_careless" || p.quadrant === "accurate_slow")
    .sort((a, b) => {
      const accDiff = (a.accuracy_pct ?? 100) - (b.accuracy_pct ?? 100);
      if (accDiff !== 0) return accDiff;
      const bRatio = (b.avg_time_sec ?? 0) / Math.max(1, b.target_sec);
      const aRatio = (a.avg_time_sec ?? 0) / Math.max(1, a.target_sec);
      return bRatio - aRatio;
    })
    .slice(0, 8);
  const strongestDomains = dashboard.domains
    .filter((d) => d.attempts_count > 0 && (d.accuracy_pct ?? 0) >= 75)
    .sort((a, b) => (b.accuracy_pct ?? 0) - (a.accuracy_pct ?? 0));
  const weakestDomains = dashboard.domains
    .filter((d) => d.attempts_count > 0 && (d.accuracy_pct ?? 100) < 75)
    .sort((a, b) => (a.accuracy_pct ?? 100) - (b.accuracy_pct ?? 100));

  const mostMissedArchetypes = [...analytics.quadrant_points]
    .filter((p) => p.attempts_count - p.correct_count > 0)
    .sort(
      (a, b) =>
        b.attempts_count - b.correct_count - (a.attempts_count - a.correct_count) ||
        (a.accuracy_pct ?? 100) - (b.accuracy_pct ?? 100)
    )
    .slice(0, 6);

  const DESMOS_ROI_ORDER = ["A2", "A7", "M5", "M3", "M7", "A6", "M8", "M9", "G7"];
  const ENGLISH_ROI_ORDER = ["E1", "E2", "E3", "E5", "X1", "X2", "I4", "I2", "C1"];
  const byCode = new Map(analytics.quadrant_points.map((p) => [p.code, p]));
  const scoreRoiSort = (codes: string[]) =>
    codes
      .map((c) => byCode.get(c))
      .filter((p): p is QuadrantArchetypePoint => Boolean(p))
      .sort((a, b) => {
        const missA = a.attempts_count - a.correct_count;
        const missB = b.attempts_count - b.correct_count;
        if (missA !== missB) return missB - missA;
        if (a.attempts_count > 0 && b.attempts_count > 0) {
          return (a.accuracy_pct ?? 100) - (b.accuracy_pct ?? 100);
        }
        return codes.indexOf(a.code) - codes.indexOf(b.code);
      })
      .slice(0, 5);
  const topDesmosSkills = scoreRoiSort(DESMOS_ROI_ORDER);
  const topEnglishSkills = scoreRoiSort(ENGLISH_ROI_ORDER);

  const launchSimilarForCode = (code: string) => {
    if (!onDrillSimilar) return;
    const sample = getAllQuestions().find((q) => q.archetype_code === code);
    if (sample) {
      onDrillSimilar(sample, 5);
    } else {
      onStartDrill({ mode: "practice", archetype_codes: [code], limit: 5, title: `Drill ${code}` });
    }
  };
  const honest = dashboard.honest_projection;
  const sortedRows = [...analytics.quadrant_points].sort((a, b) => {
    const dir = sortAsc ? 1 : -1;
    if (sortBy === "code") return a.code.localeCompare(b.code) * dir;
    if (sortBy === "attempts") return (a.attempts_count - b.attempts_count) * dir;
    if (sortBy === "accuracy") return ((a.accuracy_pct ?? -1) - (b.accuracy_pct ?? -1)) * dir;
    return ((a.avg_time_sec ?? -1) - (b.avg_time_sec ?? -1)) * dir;
  });

  // Trajectory SVG path
  const traj = analytics.score_trajectory;
  const maxScore = 1600;
  const minScore = 400;
  const svgW = 540;
  const svgH = 170;
  const ptCoords = traj.map((p, i) => {
    const x = traj.length === 1 ? svgW / 2 : 36 + (i / (traj.length - 1)) * (svgW - 72);
    const y = svgH - 28 - ((p.total - minScore) / (maxScore - minScore)) * (svgH - 48);
    return { x, y, ...p };
  });
  const polylinePts = ptCoords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  const launchPrescription = (p: DeepAnalyticsData["prescriptions"][number]) => {
    if (p.action_type === "mistakes") onNavigate("mistakes");
    else if (p.action_type === "guide") onNavigate("guides");
    else if (p.action_params) onStartDrill(p.action_params);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <header className="card page-header" style={{ alignItems: "center" }}>
        <div>
          <h1 className="page-title">Performance Analytics</h1>
          <p className="page-subtitle">
            Spot slow-but-accurate Speed Traps (&gt;71s R&amp;W / &gt;95s Math), Sure-confidence trap misses, and Desmos vs. Hand timing gaps—everything holding back 1600.
          </p>
        </div>
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          <button type="button" className="btn btn-sm" onClick={() => onNavigate("manual")}>
            <HelpCircle size={13} /> Open Manual &amp; Definitions
          </button>
          <button type="button" className={`btn btn-sm ${tier === "simple" ? "btn-primary" : ""}`} onClick={() => setTier("simple")}>
            Simple View
          </button>
          <button type="button" className={`btn btn-sm ${tier === "deep" ? "btn-primary" : ""}`} onClick={() => setTier("deep")}>
            Deep Analytics
          </button>
        </div>
      </header>

      {/* Honest Score Level & Readiness Evaluator */}
      {honest && (
        <section className="card" style={{ borderColor: honest.ready ? "var(--brand-primary)" : "var(--border-strong)", background: "var(--bg-subtle)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px" }}>
            <div style={{ flex: "1 1 360px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <span className="pill pill-blue">3PL IRT + Blueprint Evaluator</span>
                {honest.ready && (
                  <span className="pill tabular" style={{ textTransform: "capitalize" }}>
                    {honest.confidence} confidence · {honest.sample_size} answered
                  </span>
                )}
                {Boolean(honest.last_delta_pts) && (
                  <span className={`pill tabular ${(honest.last_delta_pts ?? 0) > 0 ? "pill-easy" : "pill-hard"}`}>
                    {(honest.last_delta_pts ?? 0) > 0 ? "+" : ""}
                    {honest.last_delta_pts} pts last Q
                  </span>
                )}
                {honest.pacing_drag_pts > 0 && (
                  <span className="pill pill-medium tabular">-{honest.pacing_drag_pts} pts pacing drag</span>
                )}
              </div>
              <h2 className="tabular" style={{ margin: "8px 0 4px", fontSize: "1.22rem" }}>
                {honest.ready
                  ? `Honest Range: ${honest.score_low}–${honest.score_high} (Est. ${honest.score_mid})`
                  : "Solve Your First Question for a Live Score Read"}
              </h2>
              <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-primary)", lineHeight: 1.55 }}>{honest.verdict}</p>
              {honest.ready && honest.difficulty_breakdown && (
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "8px" }}>
                  {(["Easy", "Medium", "Hard"] as const).map((tier) => {
                    const st = honest.difficulty_breakdown![tier];
                    if (!st || st.total === 0) return null;
                    return (
                      <span key={tier} className={`pill pill-${tier.toLowerCase()} tabular`} style={{ fontSize: "0.74rem" }}>
                        {tier}: {st.correct}/{st.total} ({Math.round((st.correct / st.total) * 100)}%)
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
            {honest.ready && (
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <div className="overview-tile" style={{ minWidth: "170px", background: "var(--bg-surface)" }}>
                  <strong className="tabular">
                    {honest.rw_est}
                    {honest.rw_sem ? ` (±${honest.rw_sem})` : ""}
                  </strong>
                  <span>
                    R&amp;W ·{" "}
                    {honest.rw_tested && honest.rw_hard_m2_prob !== undefined
                      ? `${Math.round(honest.rw_hard_m2_prob * 100)}% Hard M2`
                      : honest.rw_routing}
                  </span>
                </div>
                <div className="overview-tile" style={{ minWidth: "170px", background: "var(--bg-surface)" }}>
                  <strong className="tabular">
                    {honest.math_est}
                    {honest.math_sem ? ` (±${honest.math_sem})` : ""}
                  </strong>
                  <span>
                    Math ·{" "}
                    {honest.math_tested && honest.math_hard_m2_prob !== undefined
                      ? `${Math.round(honest.math_hard_m2_prob * 100)}% Hard M2`
                      : honest.math_routing}
                  </span>
                </div>
              </div>
            )}
          </div>
          {honest.ready && honest.domain_breakdown && (
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "10px", paddingTop: "10px", borderTop: "1px solid var(--border-subtle)" }}>
              {honest.domain_breakdown.map((d) => (
                <span key={d.domain_id} className="pill tabular" style={{ fontSize: "0.73rem" }}>
                  {d.name} ({d.weight_pct}%): <strong>{d.est_score || "--"}</strong>
                  {d.attempts > 0 ? ` · ${d.accuracy_pct}% (${d.attempts})` : " · prior"}
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Most Missed Archetypes & Highest-ROI Skills to Master */}
      <section className="grid-2">
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
            <h2 style={{ margin: 0, fontSize: "1.02rem", display: "flex", alignItems: "center", gap: "6px" }}>
              <AlertTriangle size={16} color="var(--danger)" /> Most Missed Archetypes
            </h2>
            <span className="pill">{mostMissedArchetypes.length} flagged</span>
          </div>
          {mostMissedArchetypes.length === 0 ? (
            <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--text-secondary)" }}>
              No wrong answers logged yet. Any missed question automatically ranks its archetype here so you can drill 5 fresh similar clones right away.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {mostMissedArchetypes.map((pt) => {
                const misses = pt.attempts_count - pt.correct_count;
                return (
                  <div
                    key={pt.code}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "8px",
                      padding: "8px 10px",
                      background: "var(--bg-subtle)",
                      borderRadius: "var(--radius-sm)",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 650, fontSize: "0.86rem" }}>
                        {pt.code} · {pt.name}
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                        {misses} miss{misses > 1 ? "es" : ""} · {pt.accuracy_pct ?? 0}% acc · {pt.domain_name}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      {onDrillSimilar && (
                        <button type="button" className="btn btn-sm btn-primary" onClick={() => launchSimilarForCode(pt.code)}>
                          <Wand2 size={11} /> 5 Similar
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() =>
                          onStartDrill({
                            mode: "practice",
                            archetype_codes: [pt.code],
                            limit: 8,
                            title: `Fix ${pt.code}: ${pt.name}`,
                          })
                        }
                      >
                        Drill
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
            <h2 style={{ margin: 0, fontSize: "1.02rem", display: "flex", alignItems: "center", gap: "6px" }}>
              <Calculator size={16} color="var(--brand-primary)" /> High-ROI Skills Worth Mastering (Desmos &amp; English)
            </h2>
            <button type="button" className="btn btn-sm" onClick={() => onNavigate("desmos")}>
              Open Tricks Guide
            </button>
          </div>
          <div className="grid-2" style={{ gap: "10px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <strong style={{ fontSize: "0.82rem", color: "var(--brand-primary)" }}>Top Desmos Skills</strong>
              {topDesmosSkills.map((pt) => (
                <div key={pt.code} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px", padding: "6px 8px", background: "var(--bg-subtle)", borderRadius: "var(--radius-sm)", fontSize: "0.78rem" }}>
                  <div>
                    <strong>{pt.code}</strong> · {pt.name}
                    <div style={{ color: "var(--text-secondary)", fontSize: "0.72rem" }}>
                      {pt.attempts_count > 0 ? `${pt.accuracy_pct}% acc · ${pt.avg_time_sec ?? "—"}s` : "High Desmos speed payoff"}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onStartDrill({ mode: "practice", archetype_codes: [pt.code], limit: 8, title: `Desmos ROI · ${pt.code}` })}
                  >
                    Drill
                  </button>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <strong style={{ fontSize: "0.82rem", color: "var(--success)" }}>Top English Rules</strong>
              {topEnglishSkills.map((pt) => (
                <div key={pt.code} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px", padding: "6px 8px", background: "var(--bg-subtle)", borderRadius: "var(--radius-sm)", fontSize: "0.78rem" }}>
                  <div>
                    <strong>{pt.code}</strong> · {pt.name}
                    <div style={{ color: "var(--text-secondary)", fontSize: "0.72rem" }}>
                      {pt.attempts_count > 0 ? `${pt.accuracy_pct}% acc` : "Guaranteed grammar/logic points"}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onStartDrill({ mode: "practice", archetype_codes: [pt.code], limit: 8, title: `English ROI · ${pt.code}` })}
                  >
                    Drill
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Gap-to-1600 Top Summary Strip */}
      <section className="grid-4">
        <div className="overview-tile">
          <strong>{analytics.gap_to_1600.points_remaining}</strong>
          <span>Points Remaining to 1600</span>
        </div>
        <div className="overview-tile">
          <strong style={{ color: "var(--warning)" }}>{analytics.gap_to_1600.slow_but_accurate_count}</strong>
          <span>Accurate-but-Slow Archetypes</span>
        </div>
        <div className="overview-tile">
          <strong style={{ color: "var(--danger)" }}>{analytics.confidence_stats.sure.overconfident_traps}</strong>
          <span>Overconfident Trap Misses</span>
        </div>
        <div className="overview-tile">
          <strong style={{ color: "var(--success)" }}>{analytics.confidence_stats.guess.lucky_guesses}</strong>
          <span>Lucky Guesses Flagged</span>
        </div>
      </section>

      {/* Automated "What You're Missing to 1600" Prescriptions */}
      <section className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
          <h2 style={{ margin: 0, fontSize: "1.06rem", display: "flex", alignItems: "center", gap: "6px" }}>
            <Target size={16} color="var(--brand-primary)" /> Missing to 1600 · Recommended Next Actions
          </h2>
          <span className="pill tabular">
            R&amp;W Gap: {analytics.gap_to_1600.rw_gap} pts · Math Gap: {analytics.gap_to_1600.math_gap} pts
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {analytics.prescriptions.map((rx) => (
            <div
              key={rx.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
                padding: "11px 14px",
                background: "var(--bg-subtle)",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div style={{ flex: "1 1 320px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <span className={`pill ${rx.priority === "high" ? "pill-hard" : rx.priority === "medium" ? "pill-medium" : "pill-blue"}`}>
                    {rx.priority.toUpperCase()}
                  </span>
                  <strong style={{ fontSize: "0.91rem" }}>{rx.title}</strong>
                  <span className="pill pill-easy tabular">{rx.estimated_gain}</span>
                </div>
                <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "var(--text-secondary)" }}>{rx.reason}</p>
              </div>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => launchPrescription(rx)}>
                <Play size={12} /> {rx.action_label}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Score Trajectory & Section Pacing */}
      <section className="grid-2">
        <div className="card">
          <h2 style={{ margin: "0 0 10px", fontSize: "1.02rem", display: "flex", alignItems: "center", gap: "6px" }}>
            <Activity size={16} /> Score Progression Trajectory
          </h2>
          <svg viewBox={`0 0 ${svgW} ${svgH}`} width="100%" role="img" aria-label="SAT score progression chart">
            {[600, 1000, 1400, 1600].map((tick) => {
              const ty = svgH - 28 - ((tick - minScore) / (maxScore - minScore)) * (svgH - 48);
              return (
                <g key={tick}>
                  <line x1={30} x2={svgW - 16} y1={ty} y2={ty} stroke="var(--border-subtle)" strokeDasharray="3 3" />
                  <text x={2} y={ty + 4} fill="var(--text-muted)" fontSize="10" fontFamily="monospace">
                    {tick}
                  </text>
                </g>
              );
            })}
            {ptCoords.length > 1 && (
              <polyline fill="none" stroke="var(--brand-primary)" strokeWidth="2.5" points={polylinePts} />
            )}
            {ptCoords.map((pt, i) => (
              <g key={i}>
                <circle cx={pt.x} cy={pt.y} r="4.5" fill="var(--brand-solid)" />
                <text x={pt.x} y={pt.y - 8} textAnchor="middle" fill="var(--text-primary)" fontSize="10" fontWeight="700">
                  {pt.total}
                </text>
                <text x={pt.x} y={svgH - 6} textAnchor="middle" fill="var(--text-muted)" fontSize="9">
                  {pt.label.slice(0, 11)}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <h2 style={{ margin: 0, fontSize: "1.02rem", display: "flex", alignItems: "center", gap: "6px" }}>
            <Zap size={16} /> Confidence &amp; Solve-Method Analytics
          </h2>
          <div className="grid-3">
            <div className="overview-tile">
              <strong>
                {analytics.confidence_stats.sure.total
                  ? `${Math.round((analytics.confidence_stats.sure.correct / analytics.confidence_stats.sure.total) * 100)}%`
                  : "—"}
              </strong>
              <span>&ldquo;Sure&rdquo; Accuracy ({analytics.confidence_stats.sure.total})</span>
            </div>
            <div className="overview-tile">
              <strong>
                {analytics.confidence_stats.fifty.total
                  ? `${Math.round((analytics.confidence_stats.fifty.correct / analytics.confidence_stats.fifty.total) * 100)}%`
                  : "—"}
              </strong>
              <span>&ldquo;50/50&rdquo; Accuracy ({analytics.confidence_stats.fifty.total})</span>
            </div>
            <div className="overview-tile">
              <strong>
                {analytics.confidence_stats.guess.total
                  ? `${Math.round((analytics.confidence_stats.guess.correct / analytics.confidence_stats.guess.total) * 100)}%`
                  : "—"}
              </strong>
              <span>&ldquo;Guess&rdquo; Accuracy ({analytics.confidence_stats.guess.total})</span>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", padding: "10px 12px", background: "var(--bg-subtle)", borderRadius: "var(--radius-sm)", fontSize: "0.82rem" }}>
            <div>
              <strong>Desmos Solve Avg:</strong>{" "}
              <span className="tabular">
                {analytics.solve_method_stats.desmos.avg_sec !== null
                  ? `${analytics.solve_method_stats.desmos.avg_sec}s (${analytics.solve_method_stats.desmos.accuracy_pct}% acc)`
                  : "Tag solves in runner"}
              </span>
            </div>
            <div>
              <strong>Hand Algebra Avg:</strong>{" "}
              <span className="tabular">
                {analytics.solve_method_stats.algebra.avg_sec !== null
                  ? `${analytics.solve_method_stats.algebra.avg_sec}s (${analytics.solve_method_stats.algebra.accuracy_pct}% acc)`
                  : "Tag solves in runner"}
              </span>
            </div>
          </div>
          <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
            <Flame size={13} style={{ verticalAlign: "middle" }} /> Current Streak:{" "}
            <strong className="tabular">{dashboard.streak_days} day(s)</strong> ·{" "}
            <Clock size={13} style={{ verticalAlign: "middle" }} /> R&amp;W Avg:{" "}
            <strong className="tabular">{dashboard.pacing_summary.rw_avg_sec ?? "—"}s</strong> / 71s · Math Avg:{" "}
            <strong className="tabular">{dashboard.pacing_summary.math_avg_sec ?? "—"}s</strong> / 95s
          </div>
        </div>
      </section>

      {/* What You're Good At vs. What You Need to Fix */}
      <section className="grid-2">
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "10px", borderColor: "var(--success)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <h2 style={{ margin: 0, fontSize: "1.02rem", display: "flex", alignItems: "center", gap: "6px", color: "var(--success)" }}>
              <TrendingUp size={16} /> What You&apos;re Good At (Strengths)
            </h2>
            <span className="pill pill-easy tabular">
              {strongestTopics.length} mastered / &ge;75%
            </span>
          </div>
          {strongestTopics.length === 0 && strongestDomains.length === 0 ? (
            <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--text-secondary)" }}>
              Complete drills to identify your high-accuracy topics (&ge;75%). Any topic where you consistently score &ge;75% appears here automatically.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {strongestDomains.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {strongestDomains.map((d) => (
                    <span key={d.id} className="pill pill-easy tabular">
                      <CheckCircle2 size={11} /> {d.name}: {d.accuracy_pct}% ({d.correct_count}/{d.attempts_count})
                    </span>
                  ))}
                </div>
              )}
              {strongestTopics.map((pt) => (
                <div
                  key={pt.code}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "8px",
                    padding: "8px 10px",
                    background: "var(--bg-subtle)",
                    borderRadius: "var(--radius-sm)",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 650, fontSize: "0.86rem" }}>
                      {pt.code} · {pt.name}
                    </div>
                    <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
                      {pt.domain_name} · {pt.correct_count}/{pt.attempts_count} correct · {pt.avg_time_sec ?? "—"}s avg
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span className="pill pill-easy tabular">{pt.accuracy_pct}%</span>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() =>
                        onStartDrill({
                          mode: "practice",
                          archetype_codes: [pt.code],
                          difficulties: ["Hard"],
                          limit: 8,
                          title: `Hard Polish · ${pt.code}: ${pt.name}`,
                        })
                      }
                    >
                      Hard Polish
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "10px", borderColor: "var(--danger)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <h2 style={{ margin: 0, fontSize: "1.02rem", display: "flex", alignItems: "center", gap: "6px", color: "var(--danger)" }}>
              <TrendingDown size={16} /> Weakest Topics (Drill First)
            </h2>
            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
              <span className="pill pill-hard tabular">
                {weakestTopics.length} needing work
              </span>
              {dashboard.mistakes_summary.total_unresolved > 0 && (
                <button type="button" className="btn btn-sm" onClick={() => onNavigate("mistakes")}>
                  Wrong Pool ({dashboard.mistakes_summary.total_unresolved})
                </button>
              )}
            </div>
          </div>
          {weakestTopics.length === 0 && weakestDomains.length === 0 ? (
            <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--text-secondary)" }}>
              {testedPoints.length === 0
                ? "No weak spots flagged yet — solve a quick mixed or Hard drill so Open1600 can pinpoint your lowest-accuracy skills."
                : "No tested topics are below 75% right now. Challenge Hard Module 2 questions below to expose subtle edge cases."}
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {weakestDomains.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {weakestDomains.map((d) => (
                    <span key={d.id} className="pill pill-hard tabular">
                      {d.name}: {d.accuracy_pct}% ({d.correct_count}/{d.attempts_count})
                    </span>
                  ))}
                </div>
              )}
              {weakestTopics.map((pt) => (
                <div
                  key={pt.code}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "8px",
                    padding: "8px 10px",
                    background: "var(--bg-subtle)",
                    borderRadius: "var(--radius-sm)",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 650, fontSize: "0.86rem" }}>
                      {pt.code} · {pt.name}
                    </div>
                    <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
                      {pt.domain_name} · {pt.correct_count}/{pt.attempts_count} correct · {pt.avg_time_sec ?? "—"}s / {pt.target_sec}s target
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span className={`pill ${(pt.accuracy_pct ?? 100) < 60 ? "pill-hard" : "pill-medium"} tabular`}>
                      {pt.accuracy_pct ?? 0}%
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() =>
                        onStartDrill({
                          mode: pt.quadrant === "accurate_slow" ? "exam" : "practice",
                          archetype_codes: [pt.code],
                          time_pressure: pt.quadrant === "accurate_slow" ? 0.75 : 1.0,
                          limit: 10,
                          title: `Fix Weak Topic · ${pt.code}: ${pt.name}`,
                        })
                      }
                    >
                      <Play size={11} /> Drill
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 8-Domain Performance Breakdown */}
      <section className="card" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
          <h2 style={{ margin: 0, fontSize: "1.03rem" }}>All 8 Official Domains — Live Accuracy &amp; Weight</h2>
          <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>Sorted by section · Launch targeted domain drills in one click</span>
        </div>
        <div className="grid-4" style={{ gap: "10px" }}>
          {dashboard.domains.map((dom) => (
            <div
              key={dom.id}
              style={{
                padding: "10px 12px",
                background: "var(--bg-subtle)",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border-subtle)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "8px",
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px" }}>
                  <span className="pill" style={{ fontSize: "0.7rem" }}>
                    {dom.section === "math" ? "Math" : "R&W"} · {dom.weight_pct}%
                  </span>
                  <span
                    className={`pill ${
                      dom.accuracy_pct === null ? "" : dom.accuracy_pct >= 75 ? "pill-easy" : dom.accuracy_pct >= 55 ? "pill-medium" : "pill-hard"
                    } tabular`}
                  >
                    {dom.accuracy_pct !== null ? `${dom.accuracy_pct}%` : "Untested"}
                  </span>
                </div>
                <strong style={{ display: "block", marginTop: "6px", fontSize: "0.86rem" }}>{dom.name}</strong>
                <div style={{ fontSize: "0.74rem", color: "var(--text-secondary)", marginTop: "2px" }}>
                  {dom.attempts_count > 0 ? `${dom.correct_count}/${dom.attempts_count} solved · ` : ""}
                  Band {dom.band_score_estimate || "—"} ({dom.question_count} Qs)
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  onStartDrill({
                    mode: "practice",
                    section: dom.section,
                    domain_ids: [dom.id],
                    limit: 10,
                    title: `${dom.name} Drill`,
                  })
                }
              >
                <Play size={11} /> Drill Domain
              </button>
            </div>
          ))}
        </div>
      </section>

      {tier === "deep" && (
        <>
          {/* Accuracy x Speed Quadrant Matrix */}
          <section className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "10px" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: "1.05rem" }}>Accuracy vs. Speed Quadrant (All Tested Archetypes)</h2>
                <p style={{ margin: "2px 0 0", fontSize: "0.81rem", color: "var(--text-secondary)" }}>
                  Top-left = Mastered (Fast &amp; Accurate). Top-right = Accurate but Too Slow (needs timed speed drills). Bottom = Content gaps.
                </p>
              </div>
              <span className="pill tabular">{testedPoints.length} / 46 archetypes tested</span>
            </div>

            {testedPoints.length === 0 ? (
              <div style={{ padding: "24px", textAlign: "center", background: "var(--bg-subtle)", borderRadius: "var(--radius-sm)" }}>
                <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-secondary)" }}>
                  Complete any drill in <strong>Practice &amp; Drills</strong> to populate your 46-archetype Speed vs. Accuracy quadrant plot.
                </p>
              </div>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {testedPoints.map((pt) => {
                  const meta = QUADRANT_LABELS[pt.quadrant];
                  return (
                    <button
                      key={pt.code}
                      type="button"
                      className="archetype-chip"
                      onClick={() =>
                        onStartDrill({
                          mode: pt.quadrant === "accurate_slow" ? "exam" : "rapid_drill",
                          archetype_codes: [pt.code],
                          time_pressure: pt.quadrant === "accurate_slow" ? 0.75 : 1.0,
                          limit: 8,
                          title: `${pt.code}: ${pt.name}`,
                        })
                      }
                    >
                      <strong>{pt.code}</strong>
                      <span>{pt.name}</span>
                      <span className={`pill ${meta.cls} tabular`}>
                        {pt.accuracy_pct}% · {pt.avg_time_sec ?? "—"}s
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Container-Query Responsive Archetype Table */}
          <section className="card" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
              <h2 id="arch-table-title" style={{ margin: 0, fontSize: "1.05rem" }}>
                All 46 SAT Question Archetypes — Speed &amp; Accuracy Breakdown
              </h2>
              <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>Click any column header to sort</span>
            </div>

            <div className="table-wrapper" tabIndex={0} role="region" aria-labelledby="arch-table-title">
              <table className="data-table">
                <thead>
                  <tr>
                    <th onClick={() => toggleSort("code")}>
                      Code <ArrowUpDown size={11} />
                    </th>
                    <th>Archetype</th>
                    <th onClick={() => toggleSort("accuracy")}>
                      Accuracy <ArrowUpDown size={11} />
                    </th>
                    <th onClick={() => toggleSort("speed")}>
                      Avg Time / Budget <ArrowUpDown size={11} />
                    </th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedRows.map((row) => {
                    const meta = QUADRANT_LABELS[row.quadrant];
                    return (
                      <tr key={row.code}>
                        <th>{row.code}</th>
                        <td data-label="Archetype">
                          <div style={{ fontWeight: 600 }}>{row.name}</div>
                          <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>{row.domain_name}</div>
                        </td>
                        <td data-label="Accuracy" className="tabular">
                          {row.accuracy_pct !== null ? `${row.accuracy_pct}% (${row.correct_count}/${row.attempts_count})` : "—"}
                        </td>
                        <td data-label="Avg Speed" className="tabular">
                          {row.avg_time_sec !== null ? `${row.avg_time_sec}s / ${row.target_sec}s` : `— / ${row.target_sec}s`}
                        </td>
                        <td data-label="Status & Action">
                          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                            <span className={`pill ${meta.cls}`}>{meta.label}</span>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() =>
                                onStartDrill({
                                  mode: row.quadrant === "accurate_slow" ? "exam" : "rapid_drill",
                                  archetype_codes: [row.code],
                                  time_pressure: row.quadrant === "accurate_slow" ? 0.75 : 1.0,
                                  limit: 8,
                                  title: `${row.code}: ${row.name}`,
                                })
                              }
                            >
                              {row.quadrant === "accurate_slow" ? "0.75× Speed Drill" : "Drill"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Mistake Root Causes */}
          {Object.keys(analytics.mistake_causes).length > 0 && (
            <section className="card">
              <h2 style={{ margin: "0 0 10px", fontSize: "1.02rem", display: "flex", alignItems: "center", gap: "6px" }}>
                <AlertTriangle size={16} color="var(--warning)" /> Root Causes of Missed Questions
              </h2>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {Object.entries(analytics.mistake_causes).map(([cause, count]) => (
                  <span key={cause} className="pill pill-medium tabular">
                    {cause.replace(/_/g, " ")}: {count}
                  </span>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
