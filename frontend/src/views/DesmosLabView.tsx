import { ArrowRight, CheckCircle2, Copy, ExternalLink, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { MathText } from "../components/MathText";
import type { DesmosTrick } from "../types";

interface DesmosLabViewProps {
  tricks: DesmosTrick[];
  onStartDrill: (opts: Record<string, unknown>) => void;
  onNotify: (msg: string) => void;
}

export function DesmosLabView({ tricks, onStartDrill, onNotify }: DesmosLabViewProps) {
  const [calcMode, setCalcMode] = useState<"calculator" | "scientific">("calculator");
  const [calcHeight, setCalcHeight] = useState(640);
  const [selectedId, setSelectedId] = useState(tricks[0]?.id || "");
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [categoryFilter, setCategoryFilter] = useState("All");

  const categories = ["All", ...Array.from(new Set(tricks.map((t) => t.category)))];
  const filtered = tricks.filter((t) => categoryFilter === "All" || t.category === categoryFilter);
  const active = filtered.find((t) => t.id === selectedId) || filtered[0] || tricks[0];

  const copyExpr = async (expr: string) => {
    try {
      await navigator.clipboard.writeText(expr);
      onNotify(`Copied \`${expr}\` — paste straight into Desmos.`);
    } catch {
      onNotify("Could not access clipboard.");
    }
  };

  if (!active) return <div className="card">No Desmos guides loaded.</div>;

  const pickedIdx = quizAnswers[active.id];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <section className="card page-header" style={{ alignItems: "center" }}>
        <div>
          <h1 className="page-title">Desmos Guide &amp; Calculator Sandbox</h1>
          <p className="page-subtitle">
            12 practical Digital SAT shortcuts (<code>~</code> regression, list checks, circle graphing, intersections) paired with a live calculator.
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <span className="pill pill-blue">SAT Tip: Calculator defaults to Degrees &amp; Log-Mode</span>
          <a
            href="https://www.desmos.com/testing/cb-digital-sat/graphing"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm"
          >
            Official Test Mode <ExternalLink size={13} />
          </a>
        </div>
      </section>

      <div className="desmos-split">
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                className={`btn btn-sm ${categoryFilter === c ? "btn-primary" : ""}`}
                onClick={() => setCategoryFilter(c)}
              >
                {c}
              </button>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: "8px" }}>
            {filtered.map((t, i) => (
              <button
                key={t.id}
                type="button"
                className="card"
                onClick={() => setSelectedId(t.id)}
                style={{
                  padding: "10px 12px",
                  textAlign: "left",
                  cursor: "pointer",
                  borderColor: t.id === active.id ? "var(--cb-blue)" : "var(--border-subtle)",
                  background: t.id === active.id ? "var(--cb-blue-soft)" : "var(--bg-surface)",
                }}
              >
                <div style={{ fontSize: "0.74rem", fontWeight: 680, color: "var(--cb-blue)" }}>
                  #{i + 1} · {t.category} · Saves {t.time_saved}
                </div>
                <div style={{ fontSize: "0.86rem", fontWeight: 680, marginTop: "2px" }}>{t.title}</div>
              </button>
            ))}
          </div>

          <article className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div>
              <span className="pill pill-blue">{active.category} • Saves {active.time_saved}</span>
              <h2 style={{ margin: "6px 0 4px", fontSize: "1.12rem" }}>{active.title}</h2>
              <p className="measure" style={{ margin: 0, fontSize: "0.88rem" }}>
                <strong>When to use:</strong> {active.trigger_pattern}
              </p>
            </div>

            <div>
              <strong style={{ fontSize: "0.84rem" }}>Click to Copy into Desmos:</strong>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "6px" }}>
                {active.expressions.map((expr) => (
                  <button
                    key={expr}
                    type="button"
                    className="btn btn-sm"
                    style={{ fontFamily: "monospace", fontSize: "0.8rem" }}
                    onClick={() => void copyExpr(expr)}
                  >
                    <Copy size={12} /> {expr}
                  </button>
                ))}
              </div>
            </div>

            <div className="card" style={{ background: "var(--bg-subtle)", padding: "12px" }}>
              <strong style={{ fontSize: "0.86rem" }}>Worked SAT Example:</strong>
              <MathText text={active.worked_example.problem} />
              <ol style={{ margin: "6px 0", paddingLeft: "18px", fontSize: "0.86rem" }}>
                {active.worked_example.desmos_steps.map((s, idx) => (
                  <li key={idx}>
                    <MathText text={s} />
                  </li>
                ))}
              </ol>
              <div style={{ fontSize: "0.86rem", fontWeight: 700, color: "var(--success)" }}>
                Answer: {active.worked_example.answer}
              </div>
            </div>

            <div className="pill pill-medium" style={{ borderRadius: "8px", padding: "8px 12px", justifyContent: "flex-start" }}>
              <div>
                <strong>Watch Out:</strong> <MathText text={active.pitfall_warning} />
              </div>
            </div>

            <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "12px" }}>
              <strong style={{ fontSize: "0.88rem" }}>Quick Syntax Check:</strong>
              <MathText text={active.syntax_quiz.prompt} />
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "8px" }}>
                {active.syntax_quiz.options.map((opt, idx) => {
                  const chosen = pickedIdx === idx;
                  const isRight = idx === active.syntax_quiz.correct_index;
                  const cls =
                    pickedIdx === undefined
                      ? ""
                      : isRight
                      ? "correct"
                      : chosen
                      ? "incorrect"
                      : "";
                  return (
                    <button
                      key={opt}
                      type="button"
                      className={`choice-btn ${cls}`}
                      style={{ padding: "8px 12px", fontSize: "0.85rem" }}
                      onClick={() => setQuizAnswers((p) => ({ ...p, [active.id]: idx }))}
                    >
                      <MathText text={opt} />
                    </button>
                  );
                })}
              </div>
              {pickedIdx !== undefined && (
                <div style={{ margin: "8px 0 0", fontSize: "0.84rem", color: "var(--cb-blue)", display: "flex", gap: "6px", alignItems: "flex-start" }}>
                  <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
                  <MathText text={active.syntax_quiz.explanation} />
                </div>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  onStartDrill({
                    mode: "skill_drill",
                    domain_ids: active.related_domains,
                    skills: active.related_skills,
                    limit: 10,
                    title: `Desmos Practice: ${active.category}`,
                  })
                }
              >
                Drill Related Questions <ArrowRight size={14} />
              </button>
            </div>
          </article>
        </div>

        <div className="card" style={{ padding: 0, overflow: "hidden", position: "sticky", top: "24px" }}>
          <div style={{ padding: "10px 14px", background: "var(--bg-subtle)", borderBottom: "1px solid var(--border-subtle)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", gap: "4px", alignItems: "center", flexWrap: "wrap" }}>
              <button type="button" className={`btn btn-sm ${calcMode === "calculator" ? "btn-primary" : ""}`} aria-pressed={calcMode === "calculator"} onClick={() => setCalcMode("calculator")}>
                Graphing
              </button>
              <button type="button" className={`btn btn-sm ${calcMode === "scientific" ? "btn-primary" : ""}`} aria-pressed={calcMode === "scientific"} onClick={() => setCalcMode("scientific")}>
                Scientific
              </button>
            </div>
            <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
              <button type="button" className="btn btn-sm" aria-label="Make calculator shorter" disabled={calcHeight <= 400} onClick={() => setCalcHeight((h) => Math.max(400, h - 120))}>
                <Minus size={13} />
              </button>
              <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>Size</span>
              <button type="button" className="btn btn-sm" aria-label="Make calculator taller" disabled={calcHeight >= 880} onClick={() => setCalcHeight((h) => Math.min(880, h + 120))}>
                <Plus size={13} />
              </button>
            </div>
          </div>
          <iframe
            key={calcMode}
            title={calcMode === "calculator" ? "Desmos Graphing Calculator" : "Desmos Scientific Calculator"}
            src={`https://www.desmos.com/${calcMode}`}
            style={{ width: "100%", height: `${calcHeight}px`, border: "none", background: "#fff" }}
          />
        </div>
      </div>
    </div>
  );
}
