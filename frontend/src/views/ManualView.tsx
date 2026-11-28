import { ArrowRight, BookOpen, HelpCircle, Keyboard, Play, Search } from "lucide-react";
import { useState } from "react";
import {
  GLOSSARY_TERMS,
  MANUAL_SECTIONS,
  RUNNER_SHORTCUTS,
  type GlossaryCategory,
} from "../engine/manualData";
import type { AppView } from "../types";

interface ManualViewProps {
  onNavigate: (view: AppView) => void;
  onStartDrill: (opts: Record<string, unknown>) => void;
}

const CATEGORIES: Array<"All" | GlossaryCategory> = [
  "All",
  "SAT Format & Scoring",
  "Open1600 Features & Analytics",
  "AI & Privacy",
  "Core Math & R&W Concepts",
];

export function ManualView({ onNavigate, onStartDrill }: ManualViewProps) {
  const [tab, setTab] = useState<"manual" | "glossary" | "shortcuts">("manual");
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState<"All" | GlossaryCategory>("All");

  const q = search.trim().toLowerCase();
  const filteredTerms = GLOSSARY_TERMS.filter((item) => {
    if (cat !== "All" && item.category !== cat) return false;
    if (!q) return true;
    return (
      item.term.toLowerCase().includes(q) ||
      item.shortDef.toLowerCase().includes(q) ||
      (item.example || "").toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <header className="card">
        <div className="page-header">
          <div>
            <span className="pill pill-blue">Complete User Manual &amp; Definitions</span>
            <h1 className="page-title" style={{ marginTop: "8px", display: "flex", alignItems: "center", gap: "8px" }}>
              <HelpCircle size={20} /> How to Use Open1600 &amp; SAT Glossary
            </h1>
            <p className="page-subtitle">
              Plain-English walkthroughs for every feature, keyboard shortcut, and Digital SAT term—with zero jargon left unexplained.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onStartDrill({ mode: "rapid_drill", limit: 10, title: "Instant Mixed Drill" })}
          >
            <Play size={14} /> Start Solving Now
          </button>
        </div>

        <div className="cb-tabs" role="tablist" style={{ marginTop: "12px" }}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "manual"}
            className={`cb-tab ${tab === "manual" ? "active" : ""}`}
            onClick={() => setTab("manual")}
          >
            <BookOpen size={14} style={{ verticalAlign: "middle", marginRight: "5px" }} />
            How to Use the Site ({MANUAL_SECTIONS.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "glossary"}
            className={`cb-tab ${tab === "glossary" ? "active" : ""}`}
            onClick={() => setTab("glossary")}
          >
            <Search size={14} style={{ verticalAlign: "middle", marginRight: "5px" }} />
            Glossary &amp; Definitions ({GLOSSARY_TERMS.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "shortcuts"}
            className={`cb-tab ${tab === "shortcuts" ? "active" : ""}`}
            onClick={() => setTab("shortcuts")}
          >
            <Keyboard size={14} style={{ verticalAlign: "middle", marginRight: "5px" }} />
            Runner Controls &amp; Shortcuts ({RUNNER_SHORTCUTS.length})
          </button>
        </div>
      </header>

      {tab === "manual" && (
        <section className="grid-2">
          {MANUAL_SECTIONS.map((sec) => (
            <article key={sec.id} className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "12px" }}>
              <div>
                <span className="pill pill-blue">{sec.badge}</span>
                <h2 style={{ margin: "8px 0 6px", fontSize: "1.06rem" }}>{sec.title}</h2>
                <p style={{ margin: "0 0 10px", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
                  {sec.summary}
                </p>
                <ol style={{ margin: 0, paddingLeft: "18px", display: "flex", flexDirection: "column", gap: "6px", fontSize: "0.85rem" }}>
                  {sec.steps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
              {sec.actionLabel && (
                <div>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => {
                      if (sec.startDrillOpts) onStartDrill(sec.startDrillOpts);
                      else if (sec.targetView) onNavigate(sec.targetView);
                    }}
                  >
                    {sec.actionLabel} <ArrowRight size={13} />
                  </button>
                </div>
              )}
            </article>
          ))}
        </section>
      )}

      {tab === "glossary" && (
        <section style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
              <input
                type="search"
                className="input"
                style={{ flex: "1 1 260px" }}
                placeholder="Search any term (e.g., Module 1, Discriminant, Desmos, BYOK, 7-Bar)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <span className="pill tabular">{filteredTerms.length} matching definitions</span>
            </div>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`archetype-chip ${cat === c ? "selected" : ""}`}
                  onClick={() => setCat(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="grid-2">
            {filteredTerms.map((item) => (
              <article key={item.id} className="card" style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px", flexWrap: "wrap" }}>
                  <strong style={{ fontSize: "0.96rem", color: "var(--text-primary)" }}>{item.term}</strong>
                  <span className="pill">{item.category}</span>
                </div>
                <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-secondary)" }}>
                  {item.shortDef}
                </p>
                {item.example && (
                  <div style={{ marginTop: "4px", padding: "7px 10px", borderRadius: "var(--radius-sm)", background: "var(--bg-subtle)", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                    <strong>Example:</strong> {item.example}
                  </div>
                )}
              </article>
            ))}
            {filteredTerms.length === 0 && (
              <div className="card" style={{ gridColumn: "1 / -1", textAlign: "center", color: "var(--text-secondary)" }}>
                No definitions match &ldquo;{search}&rdquo;. Clear search or choose &ldquo;All&rdquo; above.
              </div>
            )}
          </div>
        </section>
      )}

      {tab === "shortcuts" && (
        <section className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <h2 style={{ margin: 0, fontSize: "1.06rem" }}>Exam Runner &amp; App Keyboard Shortcuts</h2>
          <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-secondary)" }}>
            Single-key shortcuts activate automatically while no text box or SPR grid-in field is focused.
          </p>
          <div className="table-wrapper" tabIndex={0}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Shortcut</th>
                  <th>Action</th>
                  <th>How It Helps</th>
                </tr>
              </thead>
              <tbody>
                {RUNNER_SHORTCUTS.map((s) => (
                  <tr key={s.key}>
                    <th>
                      <code style={{ fontWeight: 700 }}>{s.key}</code>
                    </th>
                    <td data-label="Action">
                      <strong>{s.action}</strong>
                    </td>
                    <td data-label="How It Helps">{s.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
