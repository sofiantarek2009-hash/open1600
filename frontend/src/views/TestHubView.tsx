import { ArrowRight, Flame, HelpCircle, Play, ShieldAlert, SlidersHorizontal, Timer, Wand2, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api";
import { getAllQuestions, getOfficialCbPracticeTestsStatus } from "../engine/localEngine";
import type { AppView, ArchetypeDef, DashboardData, Question, SectionId, SessionSummary } from "../types";

interface TestHubViewProps {
  dashboard: DashboardData;
  archetypes: ArchetypeDef[];
  onStartDrill: (opts: Record<string, unknown>) => void;
  onDrillSimilar?: (q: Question, count?: number) => void;
  onResumeSession: (sessionId: string) => void;
  onNavigate: (view: AppView) => void;
  onDashboardUpdated: (d: DashboardData) => void;
  onNotify: (msg: string) => void;
}

export function TestHubView({
  dashboard,
  archetypes,
  onStartDrill,
  onDrillSimilar,
  onResumeSession,
  onNavigate,
  onDashboardUpdated,
  onNotify,
}: TestHubViewProps) {
  const [moduleSection, setModuleSection] = useState<SectionId>("math");
  const [timePressure, setTimePressure] = useState<number>(1.0);
  const [survivalLives, setSurvivalLives] = useState<boolean>(false);

  const [section, setSection] = useState<"" | SectionId>("");
  const [selectedDomains, setSelectedDomains] = useState<string[]>([]);
  const [selectedArchetypes, setSelectedArchetypes] = useState<string[]>([]);
  const [difficulties, setDifficulties] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<"all" | "unseen" | "missed" | "bookmarked">("all");
  const [mode, setMode] = useState<"rapid_drill" | "practice" | "exam" | "gauntlet">("rapid_drill");
  const [limit, setLimit] = useState(15);
  const [excludeBluebook, setExcludeBluebook] = useState(dashboard.exclude_bluebook);
  const [archSearch, setArchSearch] = useState("");
  const hasBundledCb = dashboard.bank_summary.official_cb_imported > 0;
  const [officialCbOnly, setOfficialCbOnly] = useState(hasBundledCb && !dashboard.include_non_official);
  const [sourceMode, setSourceMode] = useState<"cb_only" | "cb_plus_builtin" | "all_plus_non_official">(
    dashboard.include_non_official ? "all_plus_non_official" : hasBundledCb ? "cb_only" : "cb_plus_builtin"
  );
  const [togglingNonOfficial, setTogglingNonOfficial] = useState(false);
  const [sessions, setSessions] = useState<SessionSummary[]>(dashboard.recent_sessions);

  useEffect(() => {
    setSessions(dashboard.recent_sessions);
    setExcludeBluebook(dashboard.exclude_bluebook);
    setSourceMode((prev) => {
      const next = dashboard.include_non_official
        ? "all_plus_non_official"
        : prev === "cb_only"
          ? "cb_only"
          : "cb_plus_builtin";
      setOfficialCbOnly(next === "cb_only");
      return next;
    });
  }, [dashboard.recent_sessions, dashboard.exclude_bluebook, dashboard.include_non_official]);

  const visibleDomains = dashboard.domains.filter((d) => !section || d.section === section);
  const visibleArchetypes = archetypes.filter((a) => {
    if (section && a.section !== section) return false;
    if (selectedDomains.length > 0 && !selectedDomains.includes(a.domain_id)) return false;
    if (archSearch.trim()) {
      const q = archSearch.toLowerCase();
      return (
        a.code.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.skill.toLowerCase().includes(q) ||
        a.domain_name.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const toggleItem = (list: string[], val: string, setter: (next: string[]) => void) => {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const handleToggleNonOfficial = async (checked: boolean) => {
    setTogglingNonOfficial(true);
    try {
      const updated = await api.updateDiagnostic({ include_non_official: checked });
      onDashboardUpdated(updated);
      setSourceMode(checked ? "all_plus_non_official" : officialCbOnly ? "cb_only" : "cb_plus_builtin");
      onNotify(
        checked
          ? "Enabled 32 Non-Official Hard Module 2 questions."
          : "Turned off Non-Official questions — official & built-in items only."
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to update setting");
    } finally {
      setTogglingNonOfficial(false);
    }
  };

  const startScopedDrill = (opts: Record<string, unknown>) => {
    if (officialCbOnly && dashboard.bank_summary.official_cb_imported === 0) {
      onNotify("Upload your Official College Board PDFs first before drilling CB-only.");
      onNavigate("one_day");
      return;
    }
    onStartDrill({
      ...opts,
      ...(officialCbOnly
        ? {
            official_cb_only: true,
            sources: ["college_board_qb", "college_board_linear"],
            include_non_official: false,
            exclude_bluebook: false,
          }
        : {}),
    });
  };

  const selectSourceMode = async (modeChoice: "cb_only" | "cb_plus_builtin" | "all_plus_non_official") => {
    setSourceMode(modeChoice);
    if (modeChoice === "cb_only") {
      setOfficialCbOnly(true);
      if (dashboard.include_non_official) {
        setTogglingNonOfficial(true);
        try {
          const updated = await api.updateDiagnostic({ include_non_official: false });
          onDashboardUpdated(updated);
        } finally {
          setTogglingNonOfficial(false);
        }
      }
      onNotify(`Source filter set: Official CB Only (${dashboard.bank_summary.official_cb_imported} questions).`);
    } else if (modeChoice === "cb_plus_builtin") {
      setOfficialCbOnly(false);
      if (dashboard.include_non_official) {
        await handleToggleNonOfficial(false);
      } else {
        onNotify(
          `Source filter set: Official CB + Built-In (${dashboard.bank_summary.official_cb_imported + dashboard.bank_summary.builtin_questions} questions).`
        );
      }
    } else {
      setOfficialCbOnly(false);
      if (!dashboard.include_non_official) {
        await handleToggleNonOfficial(true);
      } else {
        onNotify(`Source filter set: All Active + Non-Official Hard & Generated (${dashboard.bank_summary.total_active_questions} questions).`);
      }
    }
  };

  const handleGenerateFiveSimilar = () => {
    if (!onDrillSimilar) return;
    const pool = getAllQuestions().filter((q) => {
      if (officialCbOnly && q.source !== "college_board_qb" && q.source !== "college_board_linear") return false;
      if (section && q.section !== section) return false;
      if (selectedArchetypes.length > 0 && !selectedArchetypes.includes(q.archetype_code)) return false;
      if (selectedDomains.length > 0 && !selectedDomains.includes(q.domain_id)) return false;
      return true;
    });
    const rep = pool[0] || getAllQuestions()[0];
    if (!rep) {
      onNotify("No matching sample question found to clone.");
      return;
    }
    onDrillSimilar(rep, 5);
  };

  const launchCustom = () => {
    startScopedDrill({
      mode,
      section: section || undefined,
      domain_ids: selectedDomains,
      archetype_codes: selectedArchetypes,
      difficulties: mode === "gauntlet" && difficulties.length === 0 ? ["Hard"] : difficulties,
      only_unseen: statusFilter === "unseen",
      only_missed: statusFilter === "missed",
      bookmarked: statusFilter === "bookmarked",
      exclude_bluebook: excludeBluebook,
      time_pressure: timePressure,
      survival_lives: mode === "gauntlet" && survivalLives ? 3 : undefined,
      limit,
    });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <header className="page-header">
        <div>
          <h1 className="page-title">Practice, Modules &amp; 1600 Gauntlets</h1>
          <p className="page-subtitle">
            Module 1 requires ~67%+ to unlock Hard Module 2; Hard Gauntlets drill pure tough items (with optional 3-Lives Survival), and Clock Multipliers tighten your timer.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <button type="button" className="btn btn-sm" onClick={() => onNavigate("manual")}>
            <HelpCircle size={13} /> Manual &amp; Definitions
          </button>
          <button
            type="button"
            className={`btn btn-sm ${moduleSection === "reading_writing" ? "btn-primary" : ""}`}
            onClick={() => setModuleSection("reading_writing")}
          >
            Module Target: R&amp;W
          </button>
          <button
            type="button"
            className={`btn btn-sm ${moduleSection === "math" ? "btn-primary" : ""}`}
            onClick={() => setModuleSection("math")}
          >
            Module Target: Math
          </button>
        </div>
      </header>

      {/* Time-Pressure Speed Control & Same-Page Source Switcher */}
      <section className="card" style={{ padding: "12px 16px", display: "flex", flexDirection: "column", gap: "10px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.84rem", flexWrap: "wrap" }}>
            <strong>Question Sources (Switch Any Time):</strong>
            <button
              type="button"
              className={`btn btn-sm ${sourceMode === "cb_only" ? "btn-primary" : ""}`}
              onClick={() => void selectSourceMode("cb_only")}
            >
              Official CB Only ({dashboard.bank_summary.official_cb_imported})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${sourceMode === "cb_plus_builtin" ? "btn-primary" : ""}`}
              onClick={() => void selectSourceMode("cb_plus_builtin")}
            >
              CB + Built-In ({dashboard.bank_summary.official_cb_imported + dashboard.bank_summary.builtin_questions})
            </button>
            <button
              type="button"
              disabled={togglingNonOfficial}
              className={`btn btn-sm ${sourceMode === "all_plus_non_official" ? "btn-primary" : ""}`}
              onClick={() => void selectSourceMode("all_plus_non_official")}
            >
              All + Non-Official Hard ({dashboard.bank_summary.community_hard_questions} Hard + AI Clones)
            </button>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", paddingTop: "10px", borderTop: "1px solid var(--border-subtle)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.84rem" }}>
            <Timer size={16} color="var(--brand-primary)" />
            <strong>Clock Speed Multiplier:</strong>
            <span style={{ color: "var(--text-secondary)" }}>Cut allowed test time to build speed headroom on Hard Module 2.</span>
          </div>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {(
              [
                [1.0, "1.0× Normal"],
                [0.85, "0.85× Tight"],
                [0.75, "0.75× Speed"],
                [0.65, "0.65× Sprint"],
              ] as const
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                className={`btn btn-sm ${timePressure === val ? "btn-primary" : ""}`}
                onClick={() => setTimePressure(val)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Launcher Cards */}
      <section className="grid-4">
        <div className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "10px" }}>
          <div>
            <span className="pill pill-blue">In-App Practice Tests</span>
            <h2 style={{ margin: "8px 0 4px", fontSize: "1.02rem" }}>Adaptive SAT Practice Tests</h2>
            <p style={{ margin: 0, fontSize: "0.81rem", color: "var(--text-secondary)" }}>
              Full 98-Q Digital SAT (Module 1 routes to Hard or Standard Module 2 + optional 10-min break), Compact 36-Q, or Section-Only Adaptive.
            </p>
            <div style={{ marginTop: "6px", fontSize: "0.73rem", color: "var(--text-muted)", lineHeight: 1.4 }}>
              <strong>Exact Exam Division:</strong> Math 35% Alg · 35% Adv · 15% PSDA · 15% Geo · 25% Grid-In | R&amp;W 28% C&amp;S · 26% I&amp;I · 26% SEC · 20% EoI
            </div>
            {hasBundledCb && (
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  marginTop: "8px",
                  padding: "4px 8px",
                  borderRadius: "var(--radius-sm)",
                  background: officialCbOnly ? "var(--cb-blue-soft)" : "var(--bg-subtle)",
                  border: `1px solid ${officialCbOnly ? "var(--brand-primary)" : "var(--border-subtle)"}`,
                  fontSize: "0.76rem",
                  fontWeight: 650,
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={officialCbOnly}
                  onChange={(e) => void selectSourceMode(e.target.checked ? "cb_only" : "cb_plus_builtin")}
                />
                100% Official CB Only ({dashboard.bank_summary.official_cb_imported.toLocaleString()} Qs)
              </label>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() =>
                startScopedDrill({
                  mode: "adaptive_mock",
                  mock_scale: "full",
                  adaptive_scope: "full",
                  exclude_bluebook: excludeBluebook,
                  time_pressure: timePressure,
                  title: "Full Adaptive SAT Test (98 Qs)",
                })
              }
            >
              Full Length (98 Qs) <Play size={13} />
            </button>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "5px" }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  startScopedDrill({
                    mode: "adaptive_mock",
                    mock_scale: "full",
                    adaptive_scope: "rw",
                    exclude_bluebook: excludeBluebook,
                    time_pressure: timePressure,
                    title: "R&W-Only Adaptive Test (54 Qs)",
                  })
                }
              >
                R&amp;W Adaptive
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  startScopedDrill({
                    mode: "adaptive_mock",
                    mock_scale: "full",
                    adaptive_scope: "math",
                    exclude_bluebook: excludeBluebook,
                    time_pressure: timePressure,
                    title: "Math-Only Adaptive Test (44 Qs)",
                  })
                }
              >
                Math Adaptive
              </button>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                startScopedDrill({
                  mode: "adaptive_mock",
                  mock_scale: "compact",
                  adaptive_scope: "full",
                  exclude_bluebook: excludeBluebook,
                  time_pressure: timePressure,
                  title: "Compact Adaptive Test (36 Qs)",
                })
              }
            >
              Compact Test (36 Qs) <ArrowRight size={13} />
            </button>
          </div>
        </div>

        <div className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "10px" }}>
          <div>
            <span className="pill">Module 1 Cutoff Check</span>
            <h2 style={{ margin: "8px 0 4px", fontSize: "1.02rem" }}>Module 1 Only</h2>
            <p style={{ margin: 0, fontSize: "0.81rem", color: "var(--text-secondary)" }}>
              Realistic Easy/Med/Hard spread. Shows if you cleared the Hard Module 2 routing threshold.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() =>
              startScopedDrill({
                mode: "module_1",
                section: moduleSection,
                exclude_bluebook: excludeBluebook,
                time_pressure: timePressure,
              })
            }
          >
            Start {moduleSection === "math" ? "Math" : "R&W"} Module 1 <Play size={13} />
          </button>
        </div>

        <div className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "10px" }}>
          <div>
            <span className="pill pill-hard">70% Hard / 30% Med</span>
            <h2 style={{ margin: "8px 0 4px", fontSize: "1.02rem" }}>Module 2 Hard Only</h2>
            <p style={{ margin: 0, fontSize: "0.81rem", color: "var(--text-secondary)" }}>
              Isolated upper-tier Module 2 practice built to close the gap from 1480 into 1580–1600.
            </p>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() =>
                startScopedDrill({
                  mode: "module_2_hard",
                  section: moduleSection,
                  exclude_bluebook: excludeBluebook,
                  time_pressure: timePressure,
                })
              }
            >
              Start {moduleSection === "math" ? "Math" : "R&W"} M2 Hard <Play size={13} />
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                startScopedDrill({
                  mode: "module_2_easy",
                  section: moduleSection,
                  exclude_bluebook: excludeBluebook,
                  time_pressure: timePressure,
                })
              }
            >
              M2 Standard Speed
            </button>
          </div>
        </div>

        {/* 1600 Hard Gauntlet Card */}
        <div className="card" style={{ borderColor: "var(--danger)", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "10px" }}>
          <div>
            <span className="pill pill-hard">
              <Flame size={12} /> 100% Hard Questions
            </span>
            <h2 style={{ margin: "8px 0 4px", fontSize: "1.02rem" }}>1600 Hard Gauntlet</h2>
            <p style={{ margin: 0, fontSize: "0.81rem", color: "var(--text-secondary)" }}>
              Strictly the hardest questions under timed pressure — zero Easy/Medium warmup, optional 3-lives Survival.
            </p>
            <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "0.78rem", marginTop: "6px", cursor: "pointer" }}>
              <input type="checkbox" checked={survivalLives} onChange={(e) => setSurvivalLives(e.target.checked)} />
              <ShieldAlert size={13} /> 3-Lives Survival Challenge
            </label>
          </div>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() =>
              startScopedDrill({
                mode: "gauntlet",
                section: section || undefined,
                difficulties: ["Hard"],
                exclude_bluebook: excludeBluebook,
                time_pressure: timePressure === 1 ? 0.85 : timePressure,
                survival_lives: survivalLives ? 3 : undefined,
                limit: 15,
                title: survivalLives ? "3-Lives Hard 1600 Survival Gauntlet" : "1600 Hard Gauntlet (Timed)",
              })
            }
          >
            Enter Gauntlet <Flame size={13} />
          </button>
        </div>
      </section>

      {/* Official CB Adaptive Practice Tests 1-8 (Non-Overlapping Official CB Forms) */}
      {hasBundledCb && (
        <section className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "8px" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <span className="pill pill-blue">Official CB Practice Tests 1–8</span>
                <span className="pill pill-easy">100% Official College Board Questions · Zero Overlap Across Forms</span>
              </div>
              <h2 style={{ margin: "6px 0 2px", fontSize: "1.06rem" }}>
                Full Adaptive Practice Tests (Blueprint-Matched CB Forms 1–8)
              </h2>
              <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-secondary)", maxWidth: "78ch" }}>
                Each test draws exclusively from its own dedicated partition of your 2,103 real Official College Board Question Bank items following the exact Digital SAT domain division (Math: 35% Alg, 35% Adv, 15% PSDA, 15% Geo, ~25% Grid-In; R&amp;W: 28% Craft &amp; Structure, 26% Info &amp; Ideas, 26% Standard English, 20% Expression of Ideas) and 3PL IRT adaptive routing. (College Board does not publish a static ID table for active Bluebook Tests 4–10; you can also import downloadable Linear Practice Test PDFs in Question Bank.)
              </p>
            </div>
          </div>

          <div className="grid-4">
            {getOfficialCbPracticeTestsStatus().map((form) => (
              <div
                key={form.formNumber}
                className="card"
                style={{
                  padding: "12px 14px",
                  background: "var(--bg-subtle)",
                  borderColor: form.completed ? "var(--success)" : "var(--border-subtle)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "10px",
                }}
              >
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px" }}>
                    <strong style={{ fontSize: "0.94rem" }}>{form.title}</strong>
                    {form.completed && form.latestScore ? (
                      <span className="pill pill-easy tabular">{form.latestScore}</span>
                    ) : form.inProgressSessionId ? (
                      <span className="pill pill-medium">In Progress</span>
                    ) : (
                      <span className="pill tabular">{form.cbPoolSize} CB Qs</span>
                    )}
                  </div>
                  <div style={{ fontSize: "0.74rem", color: "var(--text-secondary)", marginTop: "3px" }}>
                    {form.completed && form.latestRw && form.latestMath
                      ? `Last: R&W ${form.latestRw} | Math ${form.latestMath}`
                      : `Pool: ${form.rwCount} R&W · ${form.mathCount} Math (Disjoint CB)`}
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                  {form.inProgressSessionId ? (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onResumeSession(form.inProgressSessionId!)}
                    >
                      Resume Test #{form.formNumber} <Play size={12} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        onStartDrill({
                          mode: "adaptive_mock",
                          mock_scale: "full",
                          adaptive_scope: "full",
                          practice_form: form.formNumber,
                          official_cb_only: true,
                          sources: ["college_board_qb", "college_board_linear"],
                          exclude_bluebook: false,
                          time_pressure: timePressure,
                          title: `Official CB Adaptive Practice Test #${form.formNumber} (98 Qs)`,
                        })
                      }
                    >
                      Full Test (98 Qs) <Play size={12} />
                    </button>
                  )}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "5px" }}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() =>
                        onStartDrill({
                          mode: "adaptive_mock",
                          mock_scale: "full",
                          adaptive_scope: "rw",
                          practice_form: form.formNumber,
                          official_cb_only: true,
                          sources: ["college_board_qb", "college_board_linear"],
                          exclude_bluebook: false,
                          time_pressure: timePressure,
                          title: `Official CB Test #${form.formNumber} · R&W (54 Qs)`,
                        })
                      }
                    >
                      R&amp;W Only
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() =>
                        onStartDrill({
                          mode: "adaptive_mock",
                          mock_scale: "full",
                          adaptive_scope: "math",
                          practice_form: form.formNumber,
                          official_cb_only: true,
                          sources: ["college_board_qb", "college_board_linear"],
                          exclude_bluebook: false,
                          time_pressure: timePressure,
                          title: `Official CB Test #${form.formNumber} · Math (44 Qs)`,
                        })
                      }
                    >
                      Math Only
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Custom Drill & 46-Archetype Builder */}
      <section className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
          <h2 className="tabular" style={{ margin: 0, fontSize: "1.08rem", display: "flex", alignItems: "center", gap: "8px" }}>
            <SlidersHorizontal size={17} /> Custom Drill Builder (
            {sourceMode === "cb_only"
              ? dashboard.bank_summary.official_cb_imported
              : dashboard.bank_summary.total_active_questions}{" "}
            active Qs)
          </h2>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            <button type="button" className={`btn btn-sm ${mode === "rapid_drill" ? "btn-primary" : ""}`} onClick={() => setMode("rapid_drill")}>
              <Zap size={13} /> Rapid Drill
            </button>
            <button type="button" className={`btn btn-sm ${mode === "practice" ? "btn-primary" : ""}`} onClick={() => setMode("practice")}>
              Practice (Instant Help)
            </button>
            <button type="button" className={`btn btn-sm ${mode === "exam" ? "btn-primary" : ""}`} onClick={() => setMode("exam")}>
              Timed Test
            </button>
            <button type="button" className={`btn btn-sm ${mode === "gauntlet" ? "btn-danger" : ""}`} onClick={() => setMode("gauntlet")}>
              <Flame size={13} /> Hard Gauntlet
            </button>
          </div>
        </div>

        <div className="grid-3">
          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: 650, display: "block", marginBottom: "6px" }}>Section</label>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
              {(
                [
                  ["", "Both"],
                  ["reading_writing", "R&W"],
                  ["math", "Math"],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k || "both"}
                  type="button"
                  className={`btn btn-sm ${section === k ? "btn-primary" : ""}`}
                  onClick={() => {
                    setSection(k);
                    setSelectedDomains([]);
                    setSelectedArchetypes([]);
                  }}
                >
                  {lbl}
                </button>
              ))}
              {hasBundledCb && (
                <label
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    padding: "4px 8px",
                    borderRadius: "var(--radius-sm)",
                    background: officialCbOnly ? "var(--cb-blue-soft)" : "var(--bg-subtle)",
                    border: `1px solid ${officialCbOnly ? "var(--brand-primary)" : "var(--border-subtle)"}`,
                    fontSize: "0.76rem",
                    fontWeight: 650,
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={officialCbOnly}
                    onChange={(e) => void selectSourceMode(e.target.checked ? "cb_only" : "cb_plus_builtin")}
                  />
                  Strictly Official CB Only
                </label>
              )}
            </div>
          </div>

          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: 650, display: "block", marginBottom: "6px" }}>Difficulty</label>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              {["Easy", "Medium", "Hard"].map((d) => (
                <button key={d} type="button" className={`btn btn-sm ${difficulties.includes(d) ? "btn-primary" : ""}`} onClick={() => toggleItem(difficulties, d, setDifficulties)}>
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: 650, display: "block", marginBottom: "6px" }}>Count &amp; Filter</label>
            <div style={{ display: "flex", gap: "8px" }}>
              <select className="select" value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
                {[5, 10, 15, 22, 27, 44].map((n) => (
                  <option key={n} value={n}>
                    {n} Questions
                  </option>
                ))}
              </select>
              <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}>
                <option value="all">Any Status</option>
                <option value="unseen">Unseen Only</option>
                <option value="missed">Missed / Due</option>
                <option value="bookmarked">Bookmarked</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <label style={{ fontSize: "0.82rem", fontWeight: 650, display: "block", marginBottom: "6px" }}>Domains</label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {visibleDomains.map((d) => (
              <button
                key={d.id}
                type="button"
                className={`btn btn-sm ${selectedDomains.includes(d.id) ? "btn-primary" : ""}`}
                onClick={() => toggleItem(selectedDomains, d.id, setSelectedDomains)}
              >
                {d.name} ({d.bars}/7 · {d.question_count} Qs)
              </button>
            ))}
          </div>
        </div>

        <div style={{ paddingTop: "8px", borderTop: "1px solid var(--border-subtle)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "8px" }}>
            <label style={{ fontSize: "0.82rem", fontWeight: 650 }}>
              Specific Question Archetypes ({selectedArchetypes.length} selected of {archetypes.length})
            </label>
            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
              <input
                type="search"
                className="input"
                style={{ width: "210px", padding: "5px 9px", fontSize: "0.8rem" }}
                placeholder="Filter types (e.g. Circle, S1)..."
                value={archSearch}
                onChange={(e) => setArchSearch(e.target.value)}
              />
              {selectedArchetypes.length > 0 && (
                <button type="button" className="btn btn-sm" onClick={() => setSelectedArchetypes([])}>
                  Clear
                </button>
              )}
            </div>
          </div>

          <div style={{ maxHeight: "170px", overflowY: "auto", padding: "8px", background: "var(--bg-subtle)", borderRadius: "var(--radius-sm)", display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {visibleArchetypes.map((a) => {
              const sel = selectedArchetypes.includes(a.code);
              return (
                <button
                  key={a.code}
                  type="button"
                  className={`archetype-chip ${sel ? "selected" : ""}`}
                  onClick={() => toggleItem(selectedArchetypes, a.code, setSelectedArchetypes)}
                >
                  <strong>{a.code}</strong>
                  <span>{a.name}</span>
                  <span className="tabular" style={{ color: "var(--text-muted)" }}>
                    ({a.question_count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", paddingTop: "10px", borderTop: "1px solid var(--border-subtle)" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "14px", fontSize: "0.83rem" }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
              <input type="checkbox" checked={excludeBluebook} onChange={(e) => setExcludeBluebook(e.target.checked)} />
              Hide Bluebook Active Questions
            </label>

            <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
              <input
                type="checkbox"
                disabled={togglingNonOfficial}
                checked={dashboard.include_non_official}
                onChange={(e) => void handleToggleNonOfficial(e.target.checked)}
              />
              <span>Include Non-Official Extra Practice ({dashboard.bank_summary.community_hard_questions} Hard)</span>
              <span className="pill pill-non-official">Non-Official</span>
            </label>
          </div>

          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {onDrillSimilar && (
              <button type="button" className="btn" onClick={handleGenerateFiveSimilar}>
                <Wand2 size={14} /> Generate &amp; Drill 5 Similar
              </button>
            )}
            <button type="button" className="btn btn-primary" onClick={launchCustom}>
              Start Drill ({timePressure}× time) <Play size={14} />
            </button>
          </div>
        </div>
      </section>

      {sessions.length > 0 && (
        <section className="card">
          <h2 style={{ margin: "0 0 10px", fontSize: "1.02rem" }}>Recent Sessions</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {sessions.map((s) => (
              <div
                key={s.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "10px",
                  padding: "9px 12px",
                  background: "var(--bg-subtle)",
                  borderRadius: "var(--radius-sm)",
                }}
              >
                <div>
                  <strong style={{ fontSize: "0.88rem" }}>{s.title}</strong>
                  <div className="tabular" style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                    {s.mode} • {s.correct_count}/{s.total_questions} correct • {s.projected_total ? `Score: ${s.projected_total}` : s.status}
                  </div>
                </div>
                <button type="button" className="btn btn-sm" onClick={() => onResumeSession(s.id)}>
                  {s.status === "completed" ? "Review" : "Resume"}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
