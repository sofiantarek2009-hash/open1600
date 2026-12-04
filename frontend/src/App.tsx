import {
  Activity,
  AlertTriangle,
  BookMarked,
  BookOpen,
  Calculator,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Command,
  Compass,
  Database,
  Flame,
  HelpCircle,
  LayoutDashboard,
  Menu,
  PlayCircle,
  Ruler,
  Settings,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import { CommandPalette } from "./components/CommandPalette";
import { OfficialFormulaSheet } from "./components/OfficialFormulaSheet";
import { OnboardingModal } from "./components/OnboardingModal";
import { ProgressCardModal } from "./components/ProgressCardModal";
import { SettingsDialog } from "./components/SettingsDialog";
import { getAllQuestions } from "./engine/localEngine";
import { generateSimilarBatch } from "./lib/instantCloneEngine";
import { syncThemeFromStorage } from "./lib/theme";
import type { ActiveSession, AppView, ArchetypeDef, CurriculumData, DashboardData, DeepAnalyticsData, Question } from "./types";
import { AnalyticsView } from "./views/AnalyticsView";
import { DashboardView } from "./views/DashboardView";
import { DesmosLabView } from "./views/DesmosLabView";
import { ExamRunnerView } from "./views/ExamRunnerView";
import { GeminiHubView } from "./views/GeminiHubView";
import { ImportLibraryView } from "./views/ImportLibraryView";
import { ManualView } from "./views/ManualView";
import { MistakeClinicView } from "./views/MistakeClinicView";
import { OneDayModeView } from "./views/OneDayModeView";
import { PlaybooksView } from "./views/PlaybooksView";
import { ResourcesView } from "./views/ResourcesView";
import { SevenDayPlanView } from "./views/SevenDayPlanView";
import { StudyGuidesView } from "./views/StudyGuidesView";
import { TestHubView } from "./views/TestHubView";

export function App() {
  const [view, setView] = useState<AppView>("dashboard");
  const [playbookTab, setPlaybookTab] = useState<string>("sec_grammar");
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [analytics, setAnalytics] = useState<DeepAnalyticsData | null>(null);
  const [curriculum, setCurriculum] = useState<CurriculumData | null>(null);
  const [archetypes, setArchetypes] = useState<ArchetypeDef[]>([]);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [baselineModalOpen, setBaselineModalOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [progressCardOpen, setProgressCardOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreToolsOpen, setMoreToolsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [updateAvailable, setUpdateAvailable] = useState(false);

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  // Global Cmd+K / Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const refreshDashboard = useCallback(async () => {
    try {
      const [d, a, an] = await Promise.all([api.getDashboard(), api.getArchetypes(), api.getAnalytics()]);
      setDashboard(d);
      setArchetypes(a.archetypes);
      setAnalytics(an);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to connect to Open1600");
    }
  }, []);

  const handleDashboardUpdated = useCallback((nextDash: DashboardData) => {
    setDashboard(nextDash);
    void Promise.all([api.getArchetypes(), api.getAnalytics()])
      .then(([a, an]) => {
        setArchetypes(a.archetypes);
        setAnalytics(an);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        await api.initStorage();
        const [d, c, a, an] = await Promise.all([
          api.getDashboard(),
          api.getCurriculum(),
          api.getArchetypes(),
          api.getAnalytics(),
        ]);
        setDashboard(d);
        setCurriculum(c);
        setArchetypes(a.archetypes);
        setAnalytics(an);
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : "Failed to load Open1600");
      }
    })();

    const onStorage = (e: StorageEvent) => {
      if (e.key === "color-scheme" || e.key === null) {
        syncThemeFromStorage();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Detect live production deployments on focus/visibility/poll so open tabs never get stuck on old bundles
  useEffect(() => {
    const runningSrc = document
      .querySelector<HTMLScriptElement>('script[type="module"][src*="/assets/"]')
      ?.getAttribute("src");
    if (!runningSrc) return;

    let cancelled = false;
    const checkUpdate = async () => {
      try {
        const resp = await fetch("/index.html", { cache: "no-store" });
        if (!resp.ok || cancelled) return;
        const html = await resp.text();
        const match = /<script\b[^>]*\bsrc=["'](\/assets\/index-[^"']+\.js)["']/i.exec(html);
        if (match && match[1] !== runningSrc && !cancelled) {
          setUpdateAvailable(true);
        }
      } catch {
        // Ignore offline/network errors during update polling
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void checkUpdate();
      }
    };

    window.addEventListener("focus", checkUpdate);
    document.addEventListener("visibilitychange", onVisibility);
    const interval = window.setInterval(checkUpdate, 90_000);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", checkUpdate);
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(interval);
    };
  }, []);

  const navigate = useCallback(
    (nextView: AppView, extra?: { playbookTab?: string }) => {
      if (extra?.playbookTab) setPlaybookTab(extra.playbookTab);
      if (nextView !== "runner") setFocusMode(false);
      if (nextView === "mistakes" || nextView === "analytics" || nextView === "dashboard" || nextView === "test_hub") {
        void refreshDashboard();
      }
      setView(nextView);
      setMobileMenuOpen(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [refreshDashboard]
  );

  const startDrill = useCallback(
    async (opts: Record<string, unknown>) => {
      try {
        const sess = await api.createSession({
          exclude_bluebook: dashboard?.exclude_bluebook ?? true,
          ...opts,
        });
        setActiveSession(sess);
        setView("runner");
        setMobileMenuOpen(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        notify(err instanceof Error ? err.message : "Could not start practice session");
      }
    },
    [dashboard?.exclude_bluebook, notify]
  );

  const startSimilarDrill = useCallback(
    async (source: Question, count = 5) => {
      try {
        notify(`Generating ${count} similar questions (${source.archetype_code || source.skill})...`);
        const res = await generateSimilarBatch(source, count, {
          allQuestions: getAllQuestions(),
        });
        await api.saveGeneratedQuestionsBatch(res.questions);
        void refreshDashboard();
        const sess = await api.createSession({
          mode: "practice",
          question_ids: res.questions.map((q) => q.id),
          exclude_bluebook: false,
          include_non_official: true,
          limit: res.questions.length,
          title: `${res.questions.length} Similar · ${source.archetype_code || source.skill}: ${source.archetype_name || source.domain_name}`,
        });
        setActiveSession(sess);
        setView("runner");
        setMobileMenuOpen(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
        notify(
          res.mode === "byok_ai"
            ? `${res.questions.length} AI-verified similar questions ready!`
            : `${res.questions.length} fresh similar practice questions ready!`
        );
      } catch (err) {
        notify(err instanceof Error ? err.message : "Could not generate similar questions");
      }
    },
    [notify, refreshDashboard]
  );

  const handleToggleNonOfficialGlobal = useCallback(
    async (enabled: boolean) => {
      try {
        const updated = await api.updateDiagnostic({ include_non_official: enabled });
        handleDashboardUpdated(updated);
        notify(enabled ? "Enabled Non-Official extra practice questions." : "Switched off Non-Official extra questions.");
      } catch (err) {
        notify(err instanceof Error ? err.message : "Could not update source setting");
      }
    },
    [handleDashboardUpdated, notify]
  );

  const resumeSession = useCallback(
    async (sessionId: string) => {
      try {
        const sess = await api.getSession(sessionId);
        setActiveSession(sess);
        setView("runner");
        setMobileMenuOpen(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        notify(err instanceof Error ? err.message : "Could not open session");
      }
    },
    [notify]
  );

  if (loadError) {
    return (
      <main className="main-container">
        <div className="card">
          <h1>Open1600 Initialization Error</h1>
          <p>{loadError}</p>
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      </main>
    );
  }

  if (!dashboard || !curriculum || !analytics) {
    return (
      <main className="main-container">
        <div className="card">Loading Open1600...</div>
      </main>
    );
  }

  const hideChrome = view === "runner" && focusMode;

  return (
    <div className="app-shell">
      {!hideChrome && (
        <header className="mobile-topbar">
          <div className="brand-left">
            <span className="brand-mark">16</span>
            <span>Open1600</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span className="pill pill-blue tabular">
              {dashboard.scores.total_score || "--"} / {dashboard.target_score}
            </span>
            <button type="button" className="btn btn-icon" aria-label="Quick Search" onClick={() => setPaletteOpen(true)}>
              <Command size={16} />
            </button>
            <button type="button" className="btn btn-icon" aria-label="Open Settings" onClick={() => setSettingsOpen(true)}>
              <Settings size={16} />
            </button>
            <button
              type="button"
              className="btn btn-icon"
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? "Close Navigation Menu" : "Open Navigation Menu"}
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </header>
      )}

      {!hideChrome && (
        <div className={`sidebar-backdrop ${mobileMenuOpen ? "mobile-open" : ""}`} onClick={() => setMobileMenuOpen(false)} />
      )}

      {!hideChrome && (
        <aside className={`sidebar ${mobileMenuOpen ? "mobile-open" : ""}`} aria-label="Primary Sidebar">
          <div className="sidebar-top">
            <div className="brand">
              <div className="brand-left">
                <span className="brand-mark">16</span>
                <span>Open1600</span>
              </div>
              <div style={{ display: "flex", gap: "4px" }}>
                <button type="button" className="btn btn-icon" aria-label="Command Palette" title="Quick Search (Cmd+K)" onClick={() => setPaletteOpen(true)}>
                  <Command size={14} />
                </button>
                <button type="button" className="btn btn-icon" aria-label="Open Settings" title="Settings & Backup" onClick={() => setSettingsOpen(true)}>
                  <Settings size={14} />
                </button>
              </div>
            </div>

            <div className="sidebar-groups">
              <div>
                <div className="nav-group-label">Study Core</div>
                <nav className="nav-links" aria-label="Primary Navigation">
                  <button type="button" className={`nav-btn ${view === "dashboard" ? "active" : ""}`} onClick={() => navigate("dashboard")}>
                    <LayoutDashboard size={15} /> Home
                  </button>
                  <button type="button" className={`nav-btn ${view === "test_hub" ? "active" : ""}`} onClick={() => navigate("test_hub")}>
                    <Target size={15} /> Practice &amp; Tests
                  </button>
                  {activeSession && (
                    <button type="button" className={`nav-btn ${view === "runner" ? "active" : ""}`} onClick={() => navigate("runner")}>
                      <PlayCircle size={15} /> Active Session
                    </button>
                  )}
                  <button type="button" className={`nav-btn ${view === "mistakes" ? "active" : ""}`} onClick={() => navigate("mistakes")}>
                    <AlertTriangle size={15} /> Wrong Pool
                    {dashboard.mistakes_summary.total_unresolved > 0 && (
                      <span className="nav-badge">{dashboard.mistakes_summary.total_unresolved}</span>
                    )}
                  </button>
                  <button type="button" className={`nav-btn ${view === "analytics" ? "active" : ""}`} onClick={() => navigate("analytics")}>
                    <Activity size={15} /> Score &amp; Weaknesses
                  </button>
                  <button type="button" className={`nav-btn ${view === "desmos" ? "active" : ""}`} onClick={() => navigate("desmos")}>
                    <Calculator size={15} /> Tricks &amp; Desmos
                  </button>
                  <button type="button" className={`nav-btn ${view === "formula_sheet" ? "active" : ""}`} onClick={() => navigate("formula_sheet")}>
                    <Ruler size={15} /> Formula Sheet
                  </button>
                  <button type="button" className={`nav-btn ${view === "library" ? "active" : ""}`} onClick={() => navigate("library")}>
                    <Database size={15} /> Question Bank
                  </button>
                </nav>
              </div>

              <div>
                <button
                  type="button"
                  className="nav-btn"
                  aria-expanded={
                    moreToolsOpen ||
                    ["one_day", "plan", "guides", "playbooks", "gemini", "manual", "resources"].includes(view)
                  }
                  onClick={() => setMoreToolsOpen((v) => !v)}
                  style={{ justifyContent: "space-between", fontWeight: 650 }}
                >
                  <span>More Tools</span>
                  {moreToolsOpen ||
                  ["one_day", "plan", "guides", "playbooks", "gemini", "manual", "resources"].includes(view) ? (
                    <ChevronUp size={14} />
                  ) : (
                    <ChevronDown size={14} />
                  )}
                </button>
                {(moreToolsOpen ||
                  ["one_day", "plan", "guides", "playbooks", "gemini", "manual", "resources"].includes(view)) && (
                  <nav className="nav-links" aria-label="Additional Tools" style={{ marginTop: "4px" }}>
                    <button type="button" className={`nav-btn ${view === "one_day" ? "active" : ""}`} onClick={() => navigate("one_day")}>
                      <Flame size={15} /> 1-Day Official CB
                      {dashboard.bank_summary.official_cb_imported > 0 && (
                        <span className="nav-badge" style={{ background: "var(--brand-primary)" }}>
                          {dashboard.bank_summary.official_cb_imported}
                        </span>
                      )}
                    </button>
                    <button type="button" className={`nav-btn ${view === "plan" ? "active" : ""}`} onClick={() => navigate("plan")}>
                      <CalendarDays size={15} /> Study Plan
                    </button>
                    <button type="button" className={`nav-btn ${view === "guides" ? "active" : ""}`} onClick={() => navigate("guides")}>
                      <BookMarked size={15} /> Study Guides
                    </button>
                    <button type="button" className={`nav-btn ${view === "playbooks" ? "active" : ""}`} onClick={() => navigate("playbooks")}>
                      <BookOpen size={15} /> Rules &amp; 46 Types
                    </button>
                    <button type="button" className={`nav-btn ${view === "gemini" ? "active" : ""}`} onClick={() => navigate("gemini")}>
                      <Sparkles size={15} /> AI Coach &amp; Skills
                    </button>
                    <button type="button" className={`nav-btn ${view === "manual" ? "active" : ""}`} onClick={() => navigate("manual")}>
                      <HelpCircle size={15} /> How to Use &amp; Glossary
                    </button>
                    <button type="button" className={`nav-btn ${view === "resources" ? "active" : ""}`} onClick={() => navigate("resources")}>
                      <Compass size={15} /> Resources &amp; Info
                    </button>
                  </nav>
                )}
              </div>
            </div>
          </div>

          <div className="sidebar-footer">
            <div
              className="score-pill"
              title={
                dashboard.honest_projection?.ready
                  ? `3PL IRT Estimate · Range ${dashboard.honest_projection.score_low}–${dashboard.honest_projection.score_high}`
                  : "Live predicted SAT score vs Target"
              }
            >
              <span style={{ color: "var(--text-secondary)", fontSize: "0.78rem" }}>
                Predicted{dashboard.honest_projection?.ready ? ` (${dashboard.honest_projection.sample_size} Qs)` : ""}
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                <strong style={{ color: "var(--brand-primary)" }}>{dashboard.scores.total_score || "--"}</strong>
                {Boolean(dashboard.honest_projection?.last_delta_pts) && (
                  <span
                    className={`pill tabular ${
                      (dashboard.honest_projection?.last_delta_pts ?? 0) > 0 ? "pill-easy" : "pill-hard"
                    }`}
                    style={{ fontSize: "0.68rem", padding: "1px 5px" }}
                  >
                    {(dashboard.honest_projection?.last_delta_pts ?? 0) > 0 ? "+" : ""}
                    {dashboard.honest_projection?.last_delta_pts}
                  </span>
                )}
                <span style={{ color: "var(--text-muted)" }}>/ {dashboard.target_score}</span>
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.73rem", color: "var(--text-muted)", padding: "0 4px" }}>
              <span className="tabular">
                R&amp;W {dashboard.scores.rw_score || "--"}
                {dashboard.honest_projection?.rw_tested && dashboard.honest_projection.rw_sem
                  ? ` (±${dashboard.honest_projection.rw_sem})`
                  : dashboard.honest_projection?.ready && !dashboard.honest_projection.rw_tested
                  ? " (est)"
                  : ""}
              </span>
              <span className="tabular">
                Math {dashboard.scores.math_score || "--"}
                {dashboard.honest_projection?.math_tested && dashboard.honest_projection.math_sem
                  ? ` (±${dashboard.honest_projection.math_sem})`
                  : dashboard.honest_projection?.ready && !dashboard.honest_projection.math_tested
                  ? " (est)"
                  : ""}
              </span>
            </div>
            {dashboard.include_non_official && (
              <span className="pill pill-non-official" style={{ justifyContent: "center" }}>
                Non-Official Qs: ON
              </span>
            )}
          </div>
        </aside>
      )}

      <div className="workspace-main">
        {updateAvailable && (
          <div
            role="status"
            aria-live="polite"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              flexWrap: "wrap",
              padding: "8px 16px",
              background: "var(--cb-blue-soft)",
              borderBottom: "1px solid var(--brand-primary)",
              fontSize: "0.84rem",
            }}
          >
            <span>
              <strong>Update ready:</strong> A newer version of Open1600 is live (your progress is saved).
            </span>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => window.location.reload()}>
                Reload to Update
              </button>
              <button
                type="button"
                className="btn btn-icon btn-sm"
                aria-label="Dismiss update notification"
                onClick={() => setUpdateAvailable(false)}
              >
                <X size={14} />
              </button>
            </div>
          </div>
        )}
        <main className="main-container">
          {view === "dashboard" && (
            <DashboardView
              dashboard={dashboard}
              archetypes={archetypes}
              onNavigate={navigate}
              onStartDrill={startDrill}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenBaseline={() => setBaselineModalOpen(true)}
              onOpenProgressCard={() => setProgressCardOpen(true)}
            />
          )}
          {view === "analytics" && (
            <AnalyticsView
              dashboard={dashboard}
              analytics={analytics}
              onStartDrill={startDrill}
              onDrillSimilar={startSimilarDrill}
              onNavigate={navigate}
            />
          )}
          {view === "plan" && (
            <SevenDayPlanView
              dashboard={dashboard}
              onNavigate={navigate}
              onStartDrill={startDrill}
              onPlanChanged={() => void refreshDashboard()}
              onDashboardUpdated={handleDashboardUpdated}
              onNotify={notify}
            />
          )}
          {view === "one_day" && (
            <OneDayModeView
              dashboard={dashboard}
              onStartDrill={startDrill}
              onNavigate={navigate}
              onBankUpdated={() => void refreshDashboard()}
              onDashboardUpdated={handleDashboardUpdated}
              onNotify={notify}
            />
          )}
          {view === "test_hub" && (
            <TestHubView
              dashboard={dashboard}
              archetypes={archetypes}
              onStartDrill={startDrill}
              onDrillSimilar={startSimilarDrill}
              onResumeSession={resumeSession}
              onNavigate={navigate}
              onDashboardUpdated={handleDashboardUpdated}
              onNotify={notify}
            />
          )}
          {view === "runner" && activeSession && (
            <ExamRunnerView
              session={activeSession}
              dashboard={dashboard}
              archetypes={archetypes}
              desmosTricks={curriculum.desmos_tricks}
              domains={dashboard.domains}
              focusMode={focusMode}
              includeNonOfficial={dashboard.include_non_official}
              onToggleNonOfficial={handleToggleNonOfficialGlobal}
              onToggleFocusMode={() => setFocusMode((v) => !v)}
              onSessionUpdate={setActiveSession}
              onSwitchFilter={startDrill}
              onDrillSimilar={startSimilarDrill}
              onOpenTricksGuide={() => navigate("desmos")}
              onComplete={() => void refreshDashboard()}
              onExit={() => {
                setFocusMode(false);
                void refreshDashboard();
                navigate("test_hub");
              }}
              onNotify={notify}
            />
          )}
          {view === "guides" && <StudyGuidesView onStartDrill={startDrill} />}
          {view === "desmos" && <DesmosLabView tricks={curriculum.desmos_tricks} onStartDrill={startDrill} onNotify={notify} />}
          {view === "formula_sheet" && <OfficialFormulaSheet />}
          {view === "playbooks" && (
            <PlaybooksView curriculum={curriculum} archetypes={archetypes} initialTab={playbookTab} onStartDrill={startDrill} onNotify={notify} />
          )}
          {view === "library" && (
            <ImportLibraryView
              dashboard={dashboard}
              archetypes={archetypes}
              desmosTricks={curriculum.desmos_tricks}
              onStartDrill={startDrill}
              onBankUpdated={() => void refreshDashboard()}
              onDashboardUpdated={handleDashboardUpdated}
              onNotify={notify}
            />
          )}
          {view === "mistakes" && (
            <MistakeClinicView
              archetypes={archetypes}
              desmosTricks={curriculum.desmos_tricks}
              domains={dashboard.domains}
              onStartDrill={startDrill}
              onDrillSimilar={startSimilarDrill}
              onOpenTricksGuide={() => navigate("desmos")}
              onMistakesUpdated={() => void refreshDashboard()}
              onNotify={notify}
            />
          )}
          {view === "manual" && <ManualView onNavigate={navigate} onStartDrill={startDrill} />}
          {view === "resources" && <ResourcesView />}
          {view === "gemini" && (
            <GeminiHubView
              dashboard={dashboard}
              archetypes={archetypes}
              onBankUpdated={() => void refreshDashboard()}
              onDashboardUpdated={handleDashboardUpdated}
              onNotify={notify}
            />
          )}
        </main>

        {!hideChrome && (
          <footer className="app-footer">
            <span>
              <strong>Open1600</strong> (MIT License) · Built by <strong>Sofian Mousa</strong> (
              <a href="https://github.com/sofiantarek2009-hash/open1600" target="_blank" rel="noopener noreferrer">
                @sofiantarek2009-hash
              </a>{" "}
              · <a href="mailto:sofiantarek2009@gmail.com">sofiantarek2009@gmail.com</a>)
            </span>
            <span>
              Independent open-source tool — SAT® &amp; Bluebook™ belong to College Board (no affiliation/endorsement).
            </span>
          </footer>
        )}
      </div>

      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} dashboard={dashboard} onUpdated={handleDashboardUpdated} onNotify={notify} />

      <OnboardingModal
        open={baselineModalOpen}
        dashboard={dashboard}
        onClose={() => setBaselineModalOpen(false)}
        onComplete={(d) => {
          handleDashboardUpdated(d);
          setBaselineModalOpen(false);
        }}
        onNotify={notify}
      />

      <ProgressCardModal open={progressCardOpen} onClose={() => setProgressCardOpen(false)} dashboard={dashboard} onNotify={notify} />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        archetypes={archetypes}
        desmosTricks={curriculum.desmos_tricks}
        onNavigate={navigate}
        onStartDrill={startDrill}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
