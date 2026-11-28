import { AlertCircle, BookOpen, Calculator, CheckSquare, Play, Square } from "lucide-react";
import { useState } from "react";
import { MathText } from "../components/MathText";
import {
  DESMOS_DECISION_TREE,
  STUDY_GUIDES,
  TEST_DAY_CHECKLIST,
  TOP_12_SAT_TRAPS,
} from "../engine/studyGuidesData";
import { loadState, saveState } from "../engine/localEngine";

interface StudyGuidesViewProps {
  onStartDrill: (opts: Record<string, unknown>) => void;
}

export function StudyGuidesView({ onStartDrill }: StudyGuidesViewProps) {
  const [tab, setTab] = useState<"lessons" | "traps" | "decision" | "checklist">("lessons");
  const [sectionFilter, setSectionFilter] = useState<"all" | "reading_writing" | "math">("all");
  const [checks, setChecks] = useState<Record<number, boolean>>(() => loadState().settings.test_day_checks || {});

  const toggleCheck = (idx: number) => {
    const next = { ...checks, [idx]: !checks[idx] };
    setChecks(next);
    const st = loadState();
    st.settings.test_day_checks = next;
    saveState(st);
  };

  const visibleGuides = STUDY_GUIDES.filter((g) => sectionFilter === "all" || g.section === sectionFilter);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <header className="card">
        <div className="page-header">
          <div>
            <h1 className="page-title" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <BookOpen size={20} /> Study Guides, Top 12 SAT Traps &amp; Desmos Decision Tree
            </h1>
            <p className="page-subtitle">
              Concise solving-first lessons distilled from top SAT guides so you can immediately drill each rule in practice problems.
            </p>
          </div>
        </div>

        <div className="cb-tabs" role="tablist" style={{ marginTop: "10px" }}>
          <button type="button" role="tab" aria-selected={tab === "lessons"} className={`cb-tab ${tab === "lessons" ? "active" : ""}`} onClick={() => setTab("lessons")}>
            Solving Guides ({STUDY_GUIDES.length})
          </button>
          <button type="button" role="tab" aria-selected={tab === "traps"} className={`cb-tab ${tab === "traps" ? "active" : ""}`} onClick={() => setTab("traps")}>
            Top 12 SAT Traps
          </button>
          <button type="button" role="tab" aria-selected={tab === "decision"} className={`cb-tab ${tab === "decision" ? "active" : ""}`} onClick={() => setTab("decision")}>
            Desmos vs. Algebra Tree
          </button>
          <button type="button" role="tab" aria-selected={tab === "checklist"} className={`cb-tab ${tab === "checklist" ? "active" : ""}`} onClick={() => setTab("checklist")}>
            Test-Day Checklist
          </button>
        </div>
      </header>

      {tab === "lessons" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button type="button" className={`btn btn-sm ${sectionFilter === "all" ? "btn-primary" : ""}`} onClick={() => setSectionFilter("all")}>
              All Guides
            </button>
            <button type="button" className={`btn btn-sm ${sectionFilter === "reading_writing" ? "btn-primary" : ""}`} onClick={() => setSectionFilter("reading_writing")}>
              Reading &amp; Writing
            </button>
            <button type="button" className={`btn btn-sm ${sectionFilter === "math" ? "btn-primary" : ""}`} onClick={() => setSectionFilter("math")}>
              Math
            </button>
          </div>

          <div className="grid-2">
            {visibleGuides.map((g) => (
              <article key={g.id} className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "10px" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <span className="pill pill-blue">{g.domain_name}</span>
                    <span className="pill tabular">Goal: {g.target_time}</span>
                  </div>
                  <h2 style={{ margin: 0, fontSize: "1.06rem" }}>{g.title}</h2>
                  <p className="measure" style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                    {g.core_idea}
                  </p>
                  <ol style={{ margin: 0, paddingLeft: "18px", fontSize: "0.84rem", display: "flex", flexDirection: "column", gap: "4px" }}>
                    {g.steps.map((s, i) => (
                      <li key={i}>
                        <MathText text={s} />
                      </li>
                    ))}
                  </ol>
                  <div className="card" style={{ background: "var(--bg-subtle)", padding: "9px 11px", fontSize: "0.82rem" }}>
                    <strong>Example:</strong> <MathText text={g.worked_example} />
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "var(--warning)" }}>
                    <strong>Trap Check:</strong> {g.quick_trap}
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() =>
                      onStartDrill({
                        mode: "rapid_drill",
                        section: g.section,
                        domain_ids: [g.domain_id],
                        archetype_codes: g.drill_archetypes,
                        limit: 10,
                        title: g.title,
                      })
                    }
                  >
                    <Play size={12} /> Practice These Questions Now
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === "traps" && (
        <div className="grid-2">
          {TOP_12_SAT_TRAPS.map((t, i) => (
            <article key={t.id} className="card" style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: "0.95rem", display: "flex", alignItems: "center", gap: "6px" }}>
                  <AlertCircle size={15} color="var(--danger)" /> #{i + 1} · {t.name}
                </strong>
                <span className="pill">{t.section === "reading_writing" ? "R&W" : "Math"}</span>
              </div>
              <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                <strong>How it tricks you:</strong> <MathText text={t.how_it_tricks_you} />
              </div>
              <div style={{ fontSize: "0.84rem", color: "var(--success)" }}>
                <strong>How to beat it:</strong> <MathText text={t.how_to_beat_it} />
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === "decision" && (
        <section className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <h2 style={{ margin: 0, fontSize: "1.08rem", display: "flex", alignItems: "center", gap: "6px" }}>
            <Calculator size={17} color="var(--brand-primary)" /> 5-Second Desmos vs. Hand Algebra Rule
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {DESMOS_DECISION_TREE.map((row) => (
              <div
                key={row.trigger}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "10px",
                  padding: "10px 12px",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--bg-subtle)",
                }}
              >
                <div>
                  <strong style={{ fontSize: "0.88rem" }}>{row.trigger}</strong>
                  <div style={{ fontSize: "0.81rem", color: "var(--text-secondary)", marginTop: "2px" }}>{row.why}</div>
                </div>
                <span className={`pill ${row.useDesmos ? "pill-easy" : "pill-medium"}`}>
                  {row.useDesmos ? "Use Desmos Immediately" : "Solve By Hand"}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === "checklist" && (
        <section className="card" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <h2 style={{ margin: 0, fontSize: "1.08rem" }}>Pre-Test &amp; Exam-Day Strategy Checklist</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {TEST_DAY_CHECKLIST.map((item, idx) => (
              <button
                key={idx}
                type="button"
                className="btn"
                style={{
                  justifyContent: "flex-start",
                  textAlign: "left",
                  padding: "10px 12px",
                  background: checks[idx] ? "var(--success-bg)" : "var(--bg-subtle)",
                  borderColor: checks[idx] ? "var(--success)" : "var(--border-subtle)",
                  whiteSpace: "normal",
                }}
                onClick={() => toggleCheck(idx)}
              >
                {checks[idx] ? <CheckSquare size={16} color="var(--success)" /> : <Square size={16} color="var(--text-muted)" />}
                <span style={{ textDecoration: checks[idx] ? "line-through" : "none" }}>{item}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
