import {
  AlertCircle,
  BookOpen,
  Calculator,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  Lock,
  Play,
  SlidersHorizontal,
  Trash2,
  Upload,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import type { PdfParseProgress } from "../engine/browserPdfParser";
import { getAllQuestions, loadState } from "../engine/localEngine";
import type { AppView, DashboardData, Question, SectionId } from "../types";

interface OneDayModeViewProps {
  dashboard: DashboardData;
  onStartDrill: (opts: Record<string, unknown>) => void;
  onNavigate: (view: AppView) => void;
  onBankUpdated: () => void;
  onDashboardUpdated: (d: DashboardData) => void;
  onNotify: (msg: string) => void;
}

const CB_SOURCES = new Set(["college_board_qb", "college_board_linear"]);
const CHECKLIST_STORAGE_KEY = "open1600_oneday_checks_v1";

const EXAM_EVE_BLOCKS = [
  {
    id: "block_upload_math",
    title: "1. Upload CB PDFs & Attack Top Math Leaks",
    time: "60–90 min",
    detail:
      "Drill your weakest uploaded Official CB Math skills using Split-Screen Desmos on the right and Official Formula Sheet on demand.",
  },
  {
    id: "block_rw_hard",
    title: "2. Official CB R&W Hard Passages & Grammar Boundaries",
    time: "45–60 min",
    detail:
      "Lock in Standard English Conventions boundaries + practice Module 2 Hard Inferences / Command of Evidence items.",
  },
  {
    id: "block_missed_cleanup",
    title: "3. Re-Solve Every Missed CB Question + Formula Check",
    time: "30–45 min",
    detail:
      "Clear all unresolved missed CB items using Practice mode so every explanation and distractor trap sticks.",
  },
  {
    id: "block_cutoff_sleep",
    title: "4. Hard Stop, Bluebook Ready & 8 Hours Sleep",
    time: "Evening cutoff",
    detail:
      "Confirm Bluebook login, laptop fully charged, charger packed, photo ID + admission ticket ready, and stop studying by 9–10 PM.",
  },
];

export function OneDayModeView({
  dashboard,
  onStartDrill,
  onNavigate,
  onBankUpdated,
  onDashboardUpdated,
  onNotify,
}: OneDayModeViewProps) {
  const [uploading, setUploading] = useState(false);
  const [parseProgress, setParseProgress] = useState<PdfParseProgress | null>(null);
  const [importMsg, setImportMsg] = useState("");
  const [importWarnings, setImportWarnings] = useState<string[]>([]);
  const [showUploaderWhenPopulated, setShowUploaderWhenPopulated] = useState(false);

  const [section, setSection] = useState<"" | SectionId>("");
  const [selectedDomains, setSelectedDomains] = useState<string[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [difficulties, setDifficulties] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<"unseen" | "all" | "missed" | "bookmarked">("unseen");
  const [mode, setMode] = useState<"practice" | "rapid_drill" | "exam">("practice");
  const [sourceScope, setSourceScope] = useState<"cb_only" | "all_active">("cb_only");
  const [limit, setLimit] = useState(15);
  const [skillQuery, setSkillQuery] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const [checks, setChecks] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checks));
    } catch {
      // ignore
    }
  }, [checks]);

  // Extract strictly uploaded Official College Board questions (excludes 500 built-in & 32 non-official)
  const cbQuestions: Question[] = useMemo(() => {
    void refreshTick;
    void dashboard.bank_summary.official_cb_imported;
    const all = getAllQuestions();
    if (sourceScope === "all_active") return all;
    return all.filter((q) => CB_SOURCES.has(q.source));
  }, [refreshTick, dashboard.bank_summary.official_cb_imported, sourceScope]);

  const cbMathCount = useMemo(() => cbQuestions.filter((q) => q.section === "math").length, [cbQuestions]);
  const cbRwCount = useMemo(() => cbQuestions.filter((q) => q.section === "reading_writing").length, [cbQuestions]);

  const missedCbCount = useMemo(() => {
    const state = loadState();
    return cbQuestions.filter((q) => state.srs_cards[q.id] && !state.srs_cards[q.id].resolved).length;
  }, [cbQuestions, dashboard.mistakes_summary.total_unresolved]);

  const domainCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of cbQuestions) {
      map.set(q.domain_id, (map.get(q.domain_id) || 0) + 1);
    }
    return map;
  }, [cbQuestions]);

  const availableSkills = useMemo(() => {
    const counts = new Map<string, { skill: string; domainId: string; section: SectionId; count: number }>();
    for (const q of cbQuestions) {
      if (section && q.section !== section) continue;
      if (selectedDomains.length > 0 && !selectedDomains.includes(q.domain_id)) continue;
      const sk = (q.skill || q.domain_name || "General").trim();
      const prev = counts.get(sk);
      if (prev) prev.count += 1;
      else counts.set(sk, { skill: sk, domainId: q.domain_id, section: q.section, count: 1 });
    }
    let arr = Array.from(counts.values()).sort((a, b) => b.count - a.count);
    if (skillQuery.trim()) {
      const needle = skillQuery.toLowerCase();
      arr = arr.filter((item) => item.skill.toLowerCase().includes(needle));
    }
    return arr;
  }, [cbQuestions, section, selectedDomains, skillQuery]);

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setImportWarnings([]);
    setParseProgress(null);
    try {
      const res = await api.uploadPdfs(files, (info) => setParseProgress(info));
      const warns: string[] = [];
      for (const r of res.reports) {
        if (Array.isArray(r.warnings)) {
          for (const w of r.warnings) {
            if (typeof w === "string" && w.trim()) warns.push(w);
          }
        }
      }
      setImportWarnings(warns);
      setImportMsg(
        `Imported ${res.total_added.toLocaleString()} new Official College Board question(s)${
          res.total_updated ? ` (${res.total_updated} updated)` : ""
        }.`
      );
      setRefreshTick((t) => t + 1);
      onBankUpdated();
      onNotify(`Official CB Bank ready: +${res.total_added.toLocaleString()} questions.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to import file";
      setImportMsg(`Error: ${msg}`);
      onNotify(msg);
    } finally {
      setUploading(false);
      setParseProgress(null);
    }
  };

  const toggleArr = (arr: string[], val: string, setter: (next: string[]) => void) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const launchCbDrill = (opts: Record<string, unknown>) => {
    if (cbQuestions.length === 0) {
      onNotify("Upload your Official College Board PDF(s) first before starting 1-Day Official CB Mode.");
      return;
    }
    onStartDrill(
      sourceScope === "all_active"
        ? {
            official_cb_only: false,
            include_non_official: true,
            exclude_bluebook: false,
            ...opts,
          }
        : {
            official_cb_only: true,
            sources: ["college_board_qb", "college_board_linear"],
            include_non_official: false,
            exclude_bluebook: false,
            ...opts,
          }
    );
  };

  const visibleDomains = dashboard.domains.filter((d) => !section || d.section === section);
  const uploaderOpen = cbQuestions.length === 0 || showUploaderWhenPopulated || uploading;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      {/* Header Status Banner */}
      <section className="card">
        <div className="page-header">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "6px" }}>
              <span className="pill pill-hard">Test Tomorrow · 1-Day Mode</span>
              <span className="pill pill-blue tabular">
                {cbQuestions.length.toLocaleString()} Uploaded Official CB Qs ({cbMathCount} Math · {cbRwCount} R&amp;W)
              </span>
              <span className="pill pill-easy">100% Official CB Only · 0 Built-In / 0 Non-Official</span>
            </div>
            <h1 className="page-title">Test Tomorrow: Exclusive Official College Board Mode</h1>
            <p className="page-subtitle">
              Built for exam eve: upload your Official College Board Question Bank PDFs first, then drill <strong>exclusively</strong> those real questions by domain, specific skill, and difficulty with Split-Screen Desmos and comprehensive step-by-step explanations.
            </p>
          </div>

          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button type="button" className="btn btn-sm" onClick={() => onNavigate("formula_sheet")}>
              <BookOpen size={14} /> Official Formula Sheet
            </button>
            <button type="button" className="btn btn-sm" onClick={() => onNavigate("desmos")}>
              <Calculator size={14} /> Desmos Tricks
            </button>
            {cbQuestions.length > 0 && (
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => setShowUploaderWhenPopulated((v) => !v)}
              >
                <Upload size={14} /> {showUploaderWhenPopulated ? "Hide Uploader" : "Add More CB PDFs"}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Step 1: Official CB PDF Uploader (Required First) */}
      {uploaderOpen && (
        <section
          className="card"
          style={{
            border: "2px dashed var(--brand-primary)",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void handleUpload(e.dataTransfer.files);
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <span className="pill pill-blue">Step 1 · Required Before Drilling</span>
              <h2 style={{ margin: "6px 0 4px", fontSize: "1.08rem" }}>
                Upload Your Official College Board Question Bank PDFs
              </h2>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-secondary)", maxWidth: "68ch" }}>
                Drop your exported SAT Math and Reading &amp; Writing PDFs from{" "}
                <a href="https://satsuitequestionbank.collegeboard.org" target="_blank" rel="noopener noreferrer">
                  satsuitequestionbank.collegeboard.org
                </a>{" "}
                (or a <code>.jsonl</code> / <code>.jsonl.gz</code> export). Everything stays inside your browser&apos;s IndexedDB — equations and figures render crisp straight from the PDF.
              </p>
            </div>

            <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
              <label className="btn btn-primary" style={{ cursor: "pointer" }}>
                <Upload size={15} /> {uploading ? "Parsing PDF..." : "Choose Official CB Files"}
                <input
                  type="file"
                  multiple
                  accept=".pdf,.jsonl,.gz,.ndjson"
                  className="visually-hidden"
                  onChange={(e) => {
                    const fList = e.target.files;
                    void handleUpload(fList);
                    e.target.value = "";
                  }}
                />
              </label>
              {cbQuestions.length > 0 && (
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={uploading}
                  onClick={async () => {
                    const d = await api.clearImportedCbBank();
                    onDashboardUpdated(d);
                    setRefreshTick((t) => t + 1);
                    setImportMsg("Cleared uploaded Official CB questions.");
                  }}
                >
                  <Trash2 size={13} /> Clear Uploaded CB
                </button>
              )}
            </div>
          </div>

          {parseProgress && (
            <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                <span>
                  {parseProgress.filename}: {parseProgress.stage}
                </span>
                <span className="tabular">
                  {parseProgress.totalPages > 0 ? `${Math.round((parseProgress.page / parseProgress.totalPages) * 100)}%` : ""}
                </span>
              </div>
              <div style={{ height: "7px", background: "var(--bg-subtle)", borderRadius: "999px", overflow: "hidden" }}>
                <div
                  style={{
                    width: `${parseProgress.totalPages > 0 ? Math.min(100, Math.round((parseProgress.page / parseProgress.totalPages) * 100)) : 25}%`,
                    height: "100%",
                    background: "var(--brand-primary)",
                    transition: "width 120ms linear",
                  }}
                />
              </div>
            </div>
          )}

          {importMsg && (
            <div className="pill pill-easy" style={{ borderRadius: "8px", padding: "7px 12px", width: "fit-content" }}>
              {importMsg}
            </div>
          )}

          {importWarnings.length > 0 && (
            <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", background: "var(--bg-subtle)", padding: "8px 12px", borderRadius: "var(--radius-sm)" }}>
              {importWarnings.map((w, i) => (
                <div key={i}>• {w}</div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Gate Notice when zero CB questions uploaded yet */}
      {cbQuestions.length === 0 ? (
        <section className="card" style={{ display: "flex", alignItems: "center", gap: "14px", background: "var(--bg-subtle)" }}>
          <Lock size={24} color="var(--text-secondary)" style={{ flexShrink: 0 }} />
          <div>
            <strong style={{ fontSize: "0.95rem" }}>Exclusive Official CB Drills Are Locked Until Upload</strong>
            <p style={{ margin: "4px 0 0", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
              In 1-Day Mode, open-source starter questions and non-official questions are completely excluded so 100% of every drill uses real College Board items. Drop your PDF(s) above to unlock targeted drilling.
            </p>
          </div>
        </section>
      ) : (
        <>
          {/* 1-Click Exam-Eve Official CB Presets */}
          <section className="grid-4">
            <div className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "10px" }}>
              <div>
                <span className="pill pill-hard">Official CB · Math</span>
                <h2 style={{ margin: "8px 0 4px", fontSize: "1rem" }}>Hard Math Crunch</h2>
                <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                  15 Hard Official CB Math items. Open Desmos split-screen right next to the question.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={cbMathCount === 0}
                onClick={() =>
                  launchCbDrill({
                    mode: "practice",
                    section: "math",
                    difficulties: ["Hard"],
                    only_unseen: true,
                    limit: 15,
                    title: "Official CB Hard Math Crunch (15 Qs)",
                  })
                }
              >
                <Flame size={13} /> Drill Hard Math CB
              </button>
            </div>

            <div className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "10px" }}>
              <div>
                <span className="pill pill-blue">Official CB · R&amp;W</span>
                <h2 style={{ margin: "8px 0 4px", fontSize: "1rem" }}>Hard R&amp;W Passages</h2>
                <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                  15 Hard Official CB Reading &amp; Writing questions with distractor trap breakdowns.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={cbRwCount === 0}
                onClick={() =>
                  launchCbDrill({
                    mode: "practice",
                    section: "reading_writing",
                    difficulties: ["Hard"],
                    only_unseen: true,
                    limit: 15,
                    title: "Official CB Hard R&W Drill (15 Qs)",
                  })
                }
              >
                <Play size={13} /> Drill Hard R&amp;W CB
              </button>
            </div>

            <div className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "10px" }}>
              <div>
                <span className="pill">Timed Sim</span>
                <h2 style={{ margin: "8px 0 4px", fontSize: "1rem" }}>Official CB Module 2</h2>
                <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                  Timed 70% Hard / 30% Medium official CB Module 2 pacing check.
                </p>
              </div>
              <div style={{ display: "flex", gap: "6px" }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={cbMathCount === 0}
                  onClick={() =>
                    launchCbDrill({
                      mode: "module_2_hard",
                      section: "math",
                      limit: 22,
                      title: "Official CB Math Module 2 Hard",
                    })
                  }
                >
                  <Clock size={12} /> Math M2 (22)
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={cbRwCount === 0}
                  onClick={() =>
                    launchCbDrill({
                      mode: "module_2_hard",
                      section: "reading_writing",
                      limit: 27,
                      title: "Official CB R&W Module 2 Hard",
                    })
                  }
                >
                  <Clock size={12} /> R&amp;W M2 (27)
                </button>
              </div>
            </div>

            <div className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "10px" }}>
              <div>
                <span className="pill pill-medium">Final Polish</span>
                <h2 style={{ margin: "8px 0 4px", fontSize: "1rem" }}>Missed CB Cleanup</h2>
                <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                  Re-drill your {missedCbCount} unresolved Official CB mistake(s) so you don&apos;t miss them tomorrow.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                disabled={missedCbCount === 0}
                onClick={() =>
                  launchCbDrill({
                    mode: "mistake_review",
                    only_missed: true,
                    limit: Math.max(5, Math.min(25, missedCbCount)),
                    title: "Missed Official CB Re-Drill",
                  })
                }
              >
                <AlertCircle size={13} /> Re-Drill Missed ({missedCbCount})
              </button>
            </div>
          </section>

          {/* Specific Official CB Question Drill Builder */}
          <section className="card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
              <h2 className="tabular" style={{ margin: 0, fontSize: "1.08rem", display: "flex", alignItems: "center", gap: "8px" }}>
                <SlidersHorizontal size={17} /> Targeted Cram Filter ({cbQuestions.length.toLocaleString()} {sourceScope === "cb_only" ? "Official CB" : "Active"} Qs)
              </h2>
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
                <button
                  type="button"
                  className={`btn btn-sm ${sourceScope === "cb_only" ? "btn-primary" : ""}`}
                  onClick={() => setSourceScope("cb_only")}
                >
                  Official CB Only
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${sourceScope === "all_active" ? "btn-primary" : ""}`}
                  onClick={() => setSourceScope("all_active")}
                >
                  Include Built-In &amp; Non-Official
                </button>
                <button type="button" className={`btn btn-sm ${mode === "practice" ? "btn-primary" : ""}`} onClick={() => setMode("practice")}>
                  Practice (Full Explanation)
                </button>
                <button type="button" className={`btn btn-sm ${mode === "rapid_drill" ? "btn-primary" : ""}`} onClick={() => setMode("rapid_drill")}>
                  Rapid Drill
                </button>
                <button type="button" className={`btn btn-sm ${mode === "exam" ? "btn-primary" : ""}`} onClick={() => setMode("exam")}>
                  Timed Set
                </button>
              </div>
            </div>

            <div className="grid-3">
              <div>
                <label style={{ fontSize: "0.82rem", fontWeight: 650, display: "block", marginBottom: "6px" }}>Section</label>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {(
                    [
                      ["", `Both (${cbQuestions.length})`],
                      ["math", `Math (${cbMathCount})`],
                      ["reading_writing", `R&W (${cbRwCount})`],
                    ] as const
                  ).map(([k, lbl]) => (
                    <button
                      key={k || "both"}
                      type="button"
                      className={`btn btn-sm ${section === k ? "btn-primary" : ""}`}
                      onClick={() => {
                        setSection(k);
                        setSelectedDomains([]);
                        setSelectedSkills([]);
                      }}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ fontSize: "0.82rem", fontWeight: 650, display: "block", marginBottom: "6px" }}>Difficulty</label>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {["Easy", "Medium", "Hard"].map((d) => (
                    <button
                      key={d}
                      type="button"
                      className={`btn btn-sm ${difficulties.includes(d) ? "btn-primary" : ""}`}
                      onClick={() => toggleArr(difficulties, d, setDifficulties)}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ fontSize: "0.82rem", fontWeight: 650, display: "block", marginBottom: "6px" }}>Count &amp; Queue</label>
                <div style={{ display: "flex", gap: "8px" }}>
                  <select className="select" value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
                    {[5, 10, 15, 22, 27, 44].map((n) => (
                      <option key={n} value={n}>
                        {n} Questions
                      </option>
                    ))}
                  </select>
                  <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}>
                    <option value="unseen">Unseen First</option>
                    <option value="missed">Missed Only</option>
                    <option value="bookmarked">Bookmarked</option>
                    <option value="all">All Matching</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label style={{ fontSize: "0.82rem", fontWeight: 650, display: "block", marginBottom: "6px" }}>Official CB Domains</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {visibleDomains.map((d) => {
                  const cnt = domainCounts.get(d.id) || 0;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      disabled={cnt === 0}
                      className={`btn btn-sm ${selectedDomains.includes(d.id) ? "btn-primary" : ""}`}
                      onClick={() => {
                        toggleArr(selectedDomains, d.id, setSelectedDomains);
                        setSelectedSkills([]);
                      }}
                    >
                      {d.name} ({cnt})
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "8px" }}>
                <label style={{ fontSize: "0.82rem", fontWeight: 650 }}>
                  Specific College Board Skills ({selectedSkills.length} selected of {availableSkills.length})
                </label>
                <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                  <input
                    type="search"
                    className="input"
                    style={{ width: "220px", padding: "5px 9px", fontSize: "0.8rem" }}
                    placeholder="Filter skill (e.g. Circles, Linear)..."
                    value={skillQuery}
                    onChange={(e) => setSkillQuery(e.target.value)}
                  />
                  {selectedSkills.length > 0 && (
                    <button type="button" className="btn btn-sm" onClick={() => setSelectedSkills([])}>
                      Clear Skills
                    </button>
                  )}
                </div>
              </div>

              <div style={{ maxHeight: "175px", overflowY: "auto", padding: "8px", background: "var(--bg-subtle)", borderRadius: "var(--radius-sm)", display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {availableSkills.map((item) => {
                  const sel = selectedSkills.includes(item.skill);
                  return (
                    <button
                      key={item.skill}
                      type="button"
                      className={`archetype-chip ${sel ? "selected" : ""}`}
                      onClick={() => toggleArr(selectedSkills, item.skill, setSelectedSkills)}
                    >
                      <span>{item.skill}</span>
                      <span className="tabular" style={{ color: "var(--text-muted)" }}>
                        ({item.count})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: "8px", borderTop: "1px solid var(--border-subtle)" }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  launchCbDrill({
                    mode,
                    section: section || undefined,
                    domain_ids: selectedDomains,
                    skills: selectedSkills,
                    difficulties,
                    only_unseen: statusFilter === "unseen",
                    only_missed: statusFilter === "missed",
                    bookmarked: statusFilter === "bookmarked",
                    limit,
                    title: selectedSkills.length === 1 ? `Official CB: ${selectedSkills[0]}` : "Targeted Official CB Drill",
                  })
                }
              >
                <Play size={14} /> {sourceScope === "cb_only" ? "Start Official CB Drill" : "Start Targeted Cram Drill"}
              </button>
            </div>
          </section>
        </>
      )}

      {/* Practical Exam-Eve 4-Block Gameplan */}
      <section className="card" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        <h2 style={{ margin: 0, fontSize: "1.02rem" }}>Exam-Eve 1-Day Checklist</h2>
        <div className="grid-2">
          {EXAM_EVE_BLOCKS.map((b) => {
            const done = Boolean(checks[b.id]);
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setChecks((prev) => ({ ...prev, [b.id]: !prev[b.id] }))}
                style={{
                  textAlign: "left",
                  display: "flex",
                  gap: "10px",
                  alignItems: "flex-start",
                  padding: "11px 13px",
                  borderRadius: "var(--radius-sm)",
                  border: `1px solid ${done ? "var(--success)" : "var(--border-subtle)"}`,
                  background: done ? "var(--success-bg)" : "var(--bg-subtle)",
                  cursor: "pointer",
                  color: "var(--text-primary)",
                }}
              >
                {done ? (
                  <CheckCircle2 size={18} color="var(--success)" style={{ flexShrink: 0, marginTop: "2px" }} />
                ) : (
                  <Circle size={18} color="var(--text-muted)" style={{ flexShrink: 0, marginTop: "2px" }} />
                )}
                <div>
                  <div style={{ fontWeight: 680, fontSize: "0.9rem" }}>
                    {b.title}{" "}
                    <span className="pill" style={{ marginLeft: "6px", fontSize: "0.72rem" }}>
                      {b.time}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "3px" }}>{b.detail}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
