import {
  Activity,
  ArrowRight,
  Award,
  BookOpen,
  Calculator,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  Play,
  SlidersHorizontal,
  Target,
} from "lucide-react";
import { useState } from "react";
import { api } from "../api";
import type { AppView, ArchetypeDef, DashboardData, DomainMastery } from "../types";

interface DashboardViewProps {
  dashboard: DashboardData;
  archetypes: ArchetypeDef[];
  onNavigate: (view: AppView) => void;
  onStartDrill: (opts: Record<string, unknown>) => void;
  onOpenSettings: () => void;
  onOpenBaseline: () => void;
  onOpenProgressCard: () => void;
}

function DomainScoreCard({
  dom,
  archetypes,
  cbOnly,
  onStartDrill,
}: {
  dom: DomainMastery;
  archetypes: ArchetypeDef[];
  cbOnly: boolean;
  onStartDrill: (opts: Record<string, unknown>) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const domArchetypes = archetypes.filter((a) => a.domain_id === dom.id);
  const cbScopeOpts = cbOnly
    ? { official_cb_only: true, sources: ["college_board_qb", "college_board_linear"], exclude_bluebook: false }
    : {};

  return (
    <article className="domain-card">
      <div className="domain-card-head">
        <div>
          <h3 className="domain-title">{dom.name}</h3>
          <div className="domain-meta">
            ({dom.weight_pct}% of section, {dom.question_range})
          </div>
        </div>
        <span className="pill tabular" title="Questions currently available in bank">
          {dom.question_count} Qs{dom.imported_count > 0 ? ` (${dom.imported_count} CB)` : ""}
        </span>
      </div>

      <div className="seven-bars" role="img" aria-label={`${dom.name}: ${dom.bars} out of 7 bars`}>
        {[1, 2, 3, 4, 5, 6, 7].map((idx) => {
          const isFilled = idx <= dom.bars;
          const isGained = idx > dom.baseline_bars && idx <= dom.bars;
          return <div key={idx} className={`seven-bar-seg ${isFilled ? (isGained ? "gained" : "filled") : ""}`} />;
        })}
      </div>

      <div className="domain-diff-line">
        <span>
          Difficulty level: <span className="domain-diff-value">{dom.difficulty_label}</span>{" "}
          <span className="tabular" style={{ color: "var(--text-muted)", fontSize: "0.78rem" }}>
            ({dom.bars}/7 • Est {dom.band_score_estimate})
          </span>
          {dom.delta_bars > 0 && (
            <span className="pill pill-easy tabular" style={{ marginLeft: "6px" }}>
              +{dom.delta_bars} bar{dom.delta_bars > 1 ? "s" : ""}
            </span>
          )}
        </span>
        <button type="button" className="btn btn-sm" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded}>
          Topics ({domArchetypes.length}) {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>
      </div>

      {expanded && (
        <div style={{ marginTop: "4px", paddingTop: "10px", borderTop: "1px solid var(--border-subtle)", display: "flex", flexDirection: "column", gap: "8px" }}>
          <div style={{ fontSize: "0.75rem", fontWeight: 650, color: "var(--text-secondary)" }}>
            Question Archetypes (click to drill):
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {domArchetypes.map((a) => (
              <button
                key={a.code}
                type="button"
                className="archetype-chip"
                onClick={() =>
                  onStartDrill({
                    mode: "archetype_drill",
                    archetype_codes: [a.code],
                    limit: 10,
                    title: `${a.code}: ${a.name}${cbOnly ? " (Official CB)" : ""}`,
                    ...cbScopeOpts,
                  })
                }
              >
                <strong style={{ color: "var(--brand-primary)" }}>{a.code}</strong>
                <span>{a.name}</span>
                <span className="tabular" style={{ color: "var(--text-muted)" }}>
                  ({a.question_count})
                </span>
              </button>
            ))}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "6px", paddingTop: "4px" }}>
            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Skills: {dom.skills.join(" • ")}</span>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() =>
                onStartDrill({
                  mode: "domain_drill",
                  domain_ids: [dom.id],
                  limit: 12,
                  title: `${dom.name} Drill${cbOnly ? " (Official CB)" : ""}`,
                  ...cbScopeOpts,
                })
              }
            >
              Drill Domain <ArrowRight size={13} />
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

export function DashboardView({
  dashboard,
  archetypes,
  onNavigate,
  onStartDrill,
  onOpenSettings,
  onOpenBaseline,
  onOpenProgressCard,
}: DashboardViewProps) {
  const [sectionTab, setSectionTab] = useState<"all" | "reading_writing" | "math">("all");
  const [cbOnly, setCbOnly] = useState<boolean>(dashboard.bank_summary.official_cb_imported > 0);
  const [simOpen, setSimOpen] = useState(false);
  const [simBars, setSimBars] = useState<Record<string, number>>(() => {
    const m: Record<string, number> = {};
    for (const d of dashboard.domains) m[d.id] = d.bars;
    return m;
  });

  const simScore = api.simulateWhatIf(simBars);
  const rwDomains = dashboard.domains.filter((d) => d.section === "reading_writing");
  const mathDomains = dashboard.domains.filter((d) => d.section === "math");
  const hasBaseline = dashboard.baseline.score > 0;
  const deltaFromBaseline = hasBaseline ? dashboard.scores.total_score - dashboard.baseline.score : 0;
  const pctGapClosed =
    dashboard.scores.total_score > 0
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(
              ((dashboard.scores.total_score - (hasBaseline ? dashboard.baseline.score : 400)) /
                Math.max(10, dashboard.target_score - (hasBaseline ? dashboard.baseline.score : 400))) *
                100
            )
          )
        )
      : 0;

  const cbScope = cbOnly
    ? { official_cb_only: true, sources: ["college_board_qb", "college_board_linear"], exclude_bluebook: false }
    : {};

  const slowestOrWeak = [...dashboard.archetype_stats]
    .filter((a) => a.attempts_count > 0 && ((a.accuracy_pct ?? 100) < 85 || (a.avg_time_sec ?? 0) > (a.section === "reading_writing" ? 75 : 100)))
    .sort((a, b) => (a.accuracy_pct ?? 100) - (b.accuracy_pct ?? 100))
    .slice(0, 4);

  const honest = dashboard.honest_projection;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      {/* Clean Hero & Honest Score Level Card */}
      <section className="card">
        <div className="page-header" style={{ alignItems: "center" }}>
          <div style={{ flex: "1 1 360px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "8px" }}>
              <span className="pill pill-easy tabular">
                {dashboard.bank_summary.official_cb_imported > 0
                  ? `${dashboard.bank_summary.official_cb_imported.toLocaleString()} Official CB + ${dashboard.bank_summary.builtin_questions} Built-In Ready`
                  : `${dashboard.bank_summary.total_active_questions} Ready-to-Solve Questions`}
              </span>
              <span className="pill tabular">
                <Flame size={12} /> {dashboard.streak_days}d streak · {dashboard.daily_completed_today}/{dashboard.daily_goal_target} today
              </span>
              {honest?.ready && (
                <span className="pill pill-blue" style={{ textTransform: "capitalize" }}>
                  3PL IRT · {honest.confidence} confidence · {honest.sample_size} Qs solved
                </span>
              )}
              {Boolean(honest?.last_delta_pts) && (
                <span className={`pill tabular ${(honest?.last_delta_pts ?? 0) > 0 ? "pill-easy" : "pill-hard"}`}>
                  {(honest?.last_delta_pts ?? 0) > 0 ? "+" : ""}
                  {honest?.last_delta_pts} last Q
                </span>
              )}
              {dashboard.include_non_official && <span className="pill pill-non-official">Non-Official Hard ON</span>}
            </div>

            {honest?.ready ? (
              <>
                <h1 className="page-title tabular">
                  Honest Score Level: {honest.score_low}–{honest.score_high}{" "}
                  <span style={{ fontSize: "0.95rem", fontWeight: 550, color: "var(--text-secondary)" }}>
                    (Est. {honest.score_mid} / {dashboard.target_score} goal)
                  </span>
                </h1>
                <p className="page-subtitle tabular" style={{ marginTop: "4px" }}>
                  R&amp;W ~<strong>{honest.rw_est}</strong>
                  {honest.rw_sem ? ` (±${honest.rw_sem})` : ""}{" "}
                  ({honest.rw_tested && honest.rw_hard_m2_prob !== undefined
                    ? `${Math.round(honest.rw_hard_m2_prob * 100)}% Hard M2`
                    : honest.rw_routing}
                  ) · Math ~<strong>{honest.math_est}</strong>
                  {honest.math_sem ? ` (±${honest.math_sem})` : ""}{" "}
                  ({honest.math_tested && honest.math_hard_m2_prob !== undefined
                    ? `${Math.round(honest.math_hard_m2_prob * 100)}% Hard M2`
                    : honest.math_routing}
                  )
                  {hasBaseline && deltaFromBaseline > 0 ? ` · +${deltaFromBaseline} vs baseline` : ""}
                </p>
                {honest.difficulty_breakdown && (
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "6px", fontSize: "0.75rem" }}>
                    {(["Easy", "Medium", "Hard"] as const).map((tier) => {
                      const st = honest.difficulty_breakdown![tier];
                      if (!st || st.total === 0) return null;
                      return (
                        <span key={tier} className={`pill pill-${tier.toLowerCase()} tabular`} style={{ fontSize: "0.72rem" }}>
                          {tier}: {st.correct}/{st.total} ({Math.round((st.correct / st.total) * 100)}%)
                        </span>
                      );
                    })}
                  </div>
                )}
                <p style={{ margin: "6px 0 0", fontSize: "0.86rem", color: "var(--text-primary)", maxWidth: "68ch", lineHeight: 1.5 }}>
                  <strong>Reality check:</strong> {honest.verdict}
                </p>
              </>
            ) : (
              <>
                <h1 className="page-title tabular">
                  {hasBaseline ? `Baseline Score: ${dashboard.scores.total_score}` : "Open1600 Digital SAT Prep"}{" "}
                  <span style={{ fontSize: "0.95rem", fontWeight: 550, color: "var(--text-secondary)" }}>
                    / {dashboard.target_score} goal
                  </span>
                </h1>
                <p className="page-subtitle" style={{ marginTop: "4px", maxWidth: "66ch" }}>
                  {honest?.verdict ||
                    "Solve your first question or take an Adaptive Practice Test for a live score prediction."}
                </p>
              </>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "8px" }}>
            {dashboard.bank_summary.official_cb_imported > 0 && (
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "4px 10px",
                  borderRadius: "var(--radius-sm)",
                  background: cbOnly ? "var(--cb-blue-soft)" : "var(--bg-subtle)",
                  border: `1px solid ${cbOnly ? "var(--brand-primary)" : "var(--border-subtle)"}`,
                  fontSize: "0.78rem",
                  fontWeight: 650,
                  cursor: "pointer",
                }}
              >
                <input type="checkbox" checked={cbOnly} onChange={(e) => setCbOnly(e.target.checked)} />
                Strictly Official CB Only ({dashboard.bank_summary.official_cb_imported.toLocaleString()} Qs)
              </label>
            )}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center", justifyContent: "flex-end" }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  onStartDrill({
                    mode: "practice",
                    section: "math",
                    limit: 10,
                    title: cbOnly ? "Math Drill (Official CB)" : "Math Mixed Drill",
                    ...cbScope,
                  })
                }
              >
                <Play size={14} /> Drill Math{cbOnly ? " (CB)" : ""}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  onStartDrill({
                    mode: "practice",
                    section: "reading_writing",
                    limit: 10,
                    title: cbOnly ? "R&W Drill (Official CB)" : "R&W Mixed Drill",
                    ...cbScope,
                  })
                }
              >
                <Play size={14} /> Drill R&amp;W{cbOnly ? " (CB)" : ""}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() =>
                  onStartDrill({
                    mode: "rapid_drill",
                    limit: 10,
                    title: cbOnly ? "10-Q Mixed Official CB Drill" : "Instant 10-Question Mixed Drill",
                    ...cbScope,
                  })
                }
              >
                Mixed Drill
              </button>
              <button
                type="button"
                className="btn"
                onClick={() =>
                  onStartDrill({
                    mode: "adaptive_mock",
                    mock_scale: "full",
                    adaptive_scope: "full",
                    title: cbOnly ? "Full Adaptive SAT Test (Official CB)" : "Full Adaptive SAT Practice Test (98 Qs)",
                    ...cbScope,
                  })
                }
              >
                <Clock size={14} /> Full Adaptive Test
              </button>
              {dashboard.mistakes_summary.total_unresolved > 0 ? (
                <button
                  type="button"
                  className="btn"
                  onClick={() =>
                    onStartDrill({
                      mode: "mistake_review",
                      only_missed: true,
                      limit: Math.min(15, dashboard.mistakes_summary.total_unresolved),
                      title: `Wrong Pool Drill (${dashboard.mistakes_summary.total_unresolved} Qs)`,
                      ...cbScope,
                    })
                  }
                >
                  <Target size={14} /> Wrong Pool ({dashboard.mistakes_summary.total_unresolved})
                </button>
              ) : (
                <button type="button" className="btn" onClick={() => onNavigate("analytics")}>
                  <Activity size={14} /> Weaknesses
                </button>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "12px", paddingTop: "10px", borderTop: "1px solid var(--border-subtle)" }}>
          <button type="button" className="btn btn-sm" onClick={() => onNavigate("test_hub")}>
            Custom Filters &amp; 46 Archetypes
          </button>
          <button type="button" className="btn btn-sm" onClick={() => onNavigate("desmos")}>
            <Calculator size={13} /> Tricks &amp; Desmos Guide
          </button>
          <button type="button" className="btn btn-sm" onClick={() => onNavigate("formula_sheet")}>
            <BookOpen size={13} /> Official Formula Sheet
          </button>
          <button type="button" className="btn btn-sm" onClick={onOpenBaseline}>
            Set Baseline
          </button>
          <button type="button" className="btn btn-sm" onClick={onOpenProgressCard}>
            <Award size={13} /> Score Card
          </button>
          <button type="button" className="btn btn-sm" onClick={onOpenSettings}>
            <SlidersHorizontal size={13} /> Settings
          </button>
        </div>

        {/* Study Progress Bar */}
        <div style={{ marginTop: "14px", paddingTop: "14px", borderTop: "1px solid var(--border-subtle)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.81rem", marginBottom: "6px" }}>
            <span>
              Day {dashboard.plan_summary.current_day} of {dashboard.timeframe_days} •{" "}
              <strong className="tabular">
                {dashboard.plan_summary.completed_tasks}/{dashboard.plan_summary.total_tasks}
              </strong>{" "}
              plan tasks complete
            </span>
            <span className="tabular" style={{ color: "var(--text-secondary)" }}>
              {pctGapClosed}% of score goal gained
            </span>
          </div>
          <div style={{ height: "7px", background: "var(--cb-bar-empty)", borderRadius: "999px", overflow: "hidden" }}>
            <div
              style={{
                width: `${Math.max(3, pctGapClosed)}%`,
                height: "100%",
                background: "var(--brand-solid)",
                transition: "width 280ms var(--ease-out)",
              }}
            />
          </div>
        </div>
      </section>

      {/* Interactive What-If Score Simulator */}
      <section className="card" style={{ padding: "14px 18px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
          <div>
            <strong style={{ fontSize: "0.95rem" }}>What-If Score Simulator</strong>
            <span style={{ marginLeft: "8px", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
              Test how raising specific domain bars moves your 1600 estimate.
            </span>
          </div>
          <button type="button" className="btn btn-sm" onClick={() => setSimOpen((v) => !v)}>
            {simOpen ? "Hide Simulator" : "Open Score Simulator"}
          </button>
        </div>

        {simOpen && (
          <div style={{ marginTop: "14px", paddingTop: "12px", borderTop: "1px solid var(--border-subtle)", display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", padding: "10px 14px", background: "var(--cb-blue-soft)", borderRadius: "var(--radius-sm)" }}>
              <strong className="tabular" style={{ fontSize: "1.05rem", color: "var(--brand-primary)" }}>
                Simulated Total: {simScore.total_score} (R&amp;W {simScore.rw_score} | Math {simScore.math_score})
              </strong>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  const reset: Record<string, number> = {};
                  for (const d of dashboard.domains) reset[d.id] = d.bars;
                  setSimBars(reset);
                }}
              >
                Reset to Current
              </button>
            </div>
            <div className="grid-2">
              {dashboard.domains.map((d) => (
                <label key={d.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", fontSize: "0.81rem" }}>
                  <span style={{ flex: "1 1 160px" }}>{d.name}</span>
                  <input
                    type="range"
                    min={1}
                    max={7}
                    value={simBars[d.id] ?? d.bars}
                    onChange={(e) => setSimBars((p) => ({ ...p, [d.id]: Number(e.target.value) }))}
                    style={{ width: "120px" }}
                  />
                  <span className="tabular" style={{ width: "34px", textAlign: "right", fontWeight: 700 }}>
                    {simBars[d.id] ?? d.bars}/7
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 8-Domain Mastery Cards */}
      <section className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
          <div className="cb-tabs" role="tablist" aria-label="Filter Score Details" style={{ flex: 1 }}>
            {(
              [
                ["all", "All Questions"],
                ["reading_writing", "Reading and Writing"],
                ["math", "Math"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={sectionTab === key}
                className={`cb-tab ${sectionTab === key ? "active" : ""}`}
                onClick={() => setSectionTab(key)}
              >
                {label}
              </button>
            ))}
          </div>
          {dashboard.bank_summary.official_cb_imported > 0 && (
            <button
              type="button"
              className={`btn btn-sm ${cbOnly ? "btn-primary" : ""}`}
              onClick={() => setCbOnly((v) => !v)}
            >
              {cbOnly ? "Official CB Only: ON" : "Official CB Only: OFF"}
            </button>
          )}
        </div>

        {(sectionTab === "all" || sectionTab === "reading_writing") && (
          <div style={{ marginTop: "14px" }}>
            <h2 className="domain-section-title">Reading and Writing</h2>
            <div className="domain-grid">
              {rwDomains.map((dom) => (
                <DomainScoreCard key={dom.id} dom={dom} archetypes={archetypes} cbOnly={cbOnly} onStartDrill={onStartDrill} />
              ))}
            </div>
          </div>
        )}

        {(sectionTab === "all" || sectionTab === "math") && (
          <div style={{ marginTop: sectionTab === "all" ? "24px" : "14px" }}>
            <h2 className="domain-section-title">Math</h2>
            <div className="domain-grid">
              {mathDomains.map((dom) => (
                <DomainScoreCard key={dom.id} dom={dom} archetypes={archetypes} cbOnly={cbOnly} onStartDrill={onStartDrill} />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Priority Targets & Pacing Snapshot */}
      <section className="grid-2">
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
            <h2 style={{ margin: 0, fontSize: "1.02rem" }}>Where to Focus First</h2>
            <button type="button" className="btn btn-sm" onClick={() => onNavigate("guides")}>
              <BookOpen size={13} /> Study Guides
            </button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "9px" }}>
            {dashboard.top_roi.map((item, i) => (
              <div
                key={item.domain_id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                  padding: "10px 12px",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--bg-subtle)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <div>
                  <div style={{ fontWeight: 650, fontSize: "0.88rem" }}>
                    #{i + 1} · {item.domain_name}{" "}
                    <span className="pill tabular" style={{ marginLeft: "4px" }}>
                      {item.bars}/7 bars
                    </span>
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "2px" }}>{item.reason}</div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() =>
                    onStartDrill({
                      mode: "rapid_drill",
                      domain_ids: [item.domain_id],
                      limit: 12,
                      title: `${item.domain_name} Drill`,
                    })
                  }
                >
                  Drill
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ margin: 0, fontSize: "1.02rem", display: "flex", alignItems: "center", gap: "6px" }}>
              <Clock size={16} /> Pacing &amp; Speed Watch
            </h2>
            <button type="button" className="btn btn-sm" onClick={() => onNavigate("desmos")}>
              <Calculator size={13} /> Desmos Guide
            </button>
          </div>

          <div className="grid-2">
            <div className="overview-tile">
              <strong>{dashboard.pacing_summary.rw_avg_sec !== null ? `${dashboard.pacing_summary.rw_avg_sec}s` : "—"}</strong>
              <span>R&amp;W Avg (Budget {dashboard.pacing_summary.rw_target_sec}s/Q)</span>
            </div>
            <div className="overview-tile">
              <strong>{dashboard.pacing_summary.math_avg_sec !== null ? `${dashboard.pacing_summary.math_avg_sec}s` : "—"}</strong>
              <span>Math Avg (Budget {dashboard.pacing_summary.math_target_sec}s/Q)</span>
            </div>
          </div>

          {slowestOrWeak.length > 0 ? (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {slowestOrWeak.map((a) => (
                <button
                  key={a.code}
                  type="button"
                  className="archetype-chip"
                  onClick={() =>
                    onStartDrill({
                      mode: "archetype_drill",
                      archetype_codes: [a.code],
                      limit: 10,
                      title: `${a.code}: ${a.name}`,
                    })
                  }
                >
                  <strong>{a.code}</strong>
                  <span>{a.name}</span>
                  <span className="pill pill-hard tabular">
                    {a.accuracy_pct ?? "—"}% · {a.avg_time_sec ?? "—"}s
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                Already at 1500+? Stress-test pure Hard Module 2 items:
              </span>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() =>
                  onStartDrill({
                    mode: "gauntlet",
                    difficulties: ["Hard"],
                    limit: 15,
                    time_pressure: 0.85,
                    title: "Hard 1600 Gauntlet",
                  })
                }
              >
                <Target size={13} /> Hard Gauntlet
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Bank Summary Strip */}
      <section className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: "8px", marginBottom: "12px" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: "1.05rem" }}>Questions Overview</h2>
            <p style={{ margin: "2px 0 0", color: "var(--text-secondary)", fontSize: "0.83rem" }}>
              Local bank ready offline &amp; in your browser + drag-and-drop College Board PDF importer.
            </p>
          </div>
          <button type="button" className="btn btn-sm" onClick={() => onNavigate("library")}>
            Manage Question Bank ({dashboard.bank_summary.total_active_questions} active)
          </button>
        </div>

        <div className="overview-grid">
          <div className="overview-tile">
            <strong>{dashboard.baseline.total}</strong>
            <span>Baseline Questions ({dashboard.live_stats.total_attempts} live done)</span>
          </div>
          <div className="overview-tile">
            <strong style={{ color: "var(--success)" }}>{dashboard.baseline.correct}</strong>
            <span>Baseline Correct (+{dashboard.live_stats.correct_attempts} live)</span>
          </div>
          <div className="overview-tile">
            <strong style={{ color: "var(--danger)" }}>{Math.max(0, dashboard.baseline.total - dashboard.baseline.correct)}</strong>
            <span>Baseline Incorrect ({dashboard.mistakes_summary.due_now} reviews due)</span>
          </div>
        </div>
      </section>
    </div>
  );
}
