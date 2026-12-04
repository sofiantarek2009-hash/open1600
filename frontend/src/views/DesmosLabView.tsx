import { ArrowRight, BookOpen, Calculator, CheckCircle2, Copy, ExternalLink, Minus, Plus, Search, Sparkles, Terminal } from "lucide-react";
import { useState } from "react";
import { MathText } from "../components/MathText";
import { DESMOS_GUIDE_CHAPTERS, SAT_TRICKS_SHEET } from "../engine/tricksAndDesmosData";
import type { DesmosTrick } from "../types";

interface DesmosLabViewProps {
  tricks: DesmosTrick[];
  onStartDrill: (opts: Record<string, unknown>) => void;
  onNotify: (msg: string) => void;
}

type GuideTab = "full_desmos" | "math_tricks" | "rw_tricks" | "interactive_drills";

export function DesmosLabView({ tricks, onStartDrill, onNotify }: DesmosLabViewProps) {
  const [activeTab, setActiveTab] = useState<GuideTab>("full_desmos");
  const [calcMode, setCalcMode] = useState<"calculator" | "scientific">("calculator");
  const [calcHeight, setCalcHeight] = useState(640);
  const [chapterId, setChapterId] = useState(DESMOS_GUIDE_CHAPTERS[0]?.id || "");
  const [mathDomainFilter, setMathDomainFilter] = useState("All");
  const [rwDomainFilter, setRwDomainFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState(tricks[0]?.id || "");
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [categoryFilter, setCategoryFilter] = useState("All");

  const activeChapter = DESMOS_GUIDE_CHAPTERS.find((c) => c.id === chapterId) || DESMOS_GUIDE_CHAPTERS[0];
  const categories = ["All", ...Array.from(new Set(tricks.map((t) => t.category)))];
  const filteredTricks = tricks.filter((t) => categoryFilter === "All" || t.category === categoryFilter);
  const activeInteractive = filteredTricks.find((t) => t.id === selectedId) || filteredTricks[0] || tricks[0];

  const mathTricks = SAT_TRICKS_SHEET.filter((t) => t.section === "math");
  const mathDomains = ["All", ...Array.from(new Set(mathTricks.map((t) => t.domainName)))];
  const rwTricks = SAT_TRICKS_SHEET.filter((t) => t.section === "reading_writing");
  const rwDomains = ["All", ...Array.from(new Set(rwTricks.map((t) => t.domainName)))];

  const qLower = searchQuery.trim().toLowerCase();
  const visibleMathTricks = mathTricks.filter(
    (t) =>
      (mathDomainFilter === "All" || t.domainName === mathDomainFilter) &&
      (!qLower || `${t.title} ${t.whenToUse} ${t.exactRule} ${t.domainName}`.toLowerCase().includes(qLower))
  );
  const visibleRwTricks = rwTricks.filter(
    (t) =>
      (rwDomainFilter === "All" || t.domainName === rwDomainFilter) &&
      (!qLower || `${t.title} ${t.whenToUse} ${t.exactRule} ${t.domainName}`.toLowerCase().includes(qLower))
  );

  const copyExpr = async (expr: string) => {
    try {
      await navigator.clipboard.writeText(expr);
      onNotify(`Copied \`${expr}\` — paste straight into Desmos.`);
    } catch {
      onNotify("Could not access clipboard.");
    }
  };

  const renderCalculatorCard = () => (
    <div className="card" style={{ padding: 0, overflow: "hidden", position: "sticky", top: "24px" }}>
      <div
        style={{
          padding: "10px 14px",
          background: "var(--bg-subtle)",
          borderBottom: "1px solid var(--border-subtle)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
          <button
            type="button"
            className={`btn btn-sm ${calcMode === "calculator" ? "btn-primary" : ""}`}
            aria-pressed={calcMode === "calculator"}
            onClick={() => setCalcMode("calculator")}
          >
            Graphing
          </button>
          <button
            type="button"
            className={`btn btn-sm ${calcMode === "scientific" ? "btn-primary" : ""}`}
            aria-pressed={calcMode === "scientific"}
            onClick={() => setCalcMode("scientific")}
          >
            Scientific
          </button>
        </div>
        <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
          <button
            type="button"
            className="btn btn-sm"
            aria-label="Make calculator shorter"
            disabled={calcHeight <= 400}
            onClick={() => setCalcHeight((h) => Math.max(400, h - 120))}
          >
            <Minus size={13} />
          </button>
          <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>Size</span>
          <button
            type="button"
            className="btn btn-sm"
            aria-label="Make calculator taller"
            disabled={calcHeight >= 880}
            onClick={() => setCalcHeight((h) => Math.min(880, h + 120))}
          >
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
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* Header */}
      <section className="card page-header" style={{ alignItems: "center" }}>
        <div>
          <h1 className="page-title">SAT Tricks &amp; Full Desmos Guide</h1>
          <p className="page-subtitle" style={{ fontSize: "0.94rem", lineHeight: 1.55 }}>
            Separate rules &amp; tricks portal: learn how to read <code>(x, y)</code> intersections like <code>(24, 23)</code>, run{" "}
            <code>~</code> regressions, apply Trig &amp; Algebra rules, and master R&amp;W grammar boundaries.
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <span className="pill pill-blue">Defaults: Degrees + Exact Check</span>
          <a
            href="https://www.desmos.com/testing/cb-digital-sat/graphing"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm"
          >
            Official CB Desmos Test Mode <ExternalLink size={13} />
          </a>
        </div>
      </section>

      {/* Top Navigation Tabs */}
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className={`btn ${activeTab === "full_desmos" ? "btn-primary" : ""}`}
            onClick={() => setActiveTab("full_desmos")}
          >
            <Terminal size={14} /> Full Desmos Playbook
          </button>
          <button
            type="button"
            className={`btn ${activeTab === "math_tricks" ? "btn-primary" : ""}`}
            onClick={() => setActiveTab("math_tricks")}
          >
            <Calculator size={14} /> Math Tricks Sheet ({mathTricks.length})
          </button>
          <button
            type="button"
            className={`btn ${activeTab === "rw_tricks" ? "btn-primary" : ""}`}
            onClick={() => setActiveTab("rw_tricks")}
          >
            <BookOpen size={14} /> Reading &amp; Writing Tricks ({rwTricks.length})
          </button>
          <button
            type="button"
            className={`btn ${activeTab === "interactive_drills" ? "btn-primary" : ""}`}
            onClick={() => setActiveTab("interactive_drills")}
          >
            <Sparkles size={14} /> Interactive Desmos Quizzes ({tricks.length})
          </button>
        </div>

        {(activeTab === "math_tricks" || activeTab === "rw_tricks") && (
          <div style={{ position: "relative", minWidth: "240px", flex: "0 1 300px" }}>
            <Search size={14} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            <input
              type="search"
              className="input"
              style={{ paddingLeft: "30px" }}
              placeholder="Search rules (e.g. trig, semicolon, discriminant)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        )}
      </div>

      {/* TAB 1: FULL DESMOS PLAYBOOK + LIVE CALCULATOR */}
      {activeTab === "full_desmos" && activeChapter && (
        <div className="desmos-split">
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "8px" }}>
              {DESMOS_GUIDE_CHAPTERS.map((chap) => (
                <button
                  key={chap.id}
                  type="button"
                  className="card"
                  onClick={() => setChapterId(chap.id)}
                  style={{
                    padding: "11px 13px",
                    textAlign: "left",
                    cursor: "pointer",
                    borderColor: chap.id === activeChapter.id ? "var(--brand-primary)" : "var(--border-subtle)",
                    background: chap.id === activeChapter.id ? "var(--cb-blue-soft)" : "var(--bg-surface)",
                  }}
                >
                  <div style={{ fontSize: "0.73rem", fontWeight: 700, color: "var(--brand-primary)" }}>{chap.badge}</div>
                  <div style={{ fontSize: "0.9rem", fontWeight: 680, marginTop: "3px", lineHeight: 1.35 }}>{chap.title}</div>
                </button>
              ))}
            </div>

            <article className="card guide-prose" style={{ display: "flex", flexDirection: "column", gap: "14px", maxWidth: "none" }}>
              <div>
                <span className="pill pill-blue">{activeChapter.badge}</span>
                <h2 style={{ margin: "8px 0 6px", fontSize: "1.22rem", lineHeight: 1.3 }}>{activeChapter.title}</h2>
                <p style={{ margin: 0 }}>{activeChapter.summary}</p>
              </div>

              <div className="guide-callout">
                <strong>When to use this:</strong>
                <p style={{ margin: "4px 0 0" }}>{activeChapter.whenToUse}</p>
              </div>

              <div>
                <strong style={{ fontSize: "0.92rem" }}>Click to Copy Desmos Syntax:</strong>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "8px" }}>
                  {activeChapter.desmosSyntax.map((expr) => (
                    <button
                      key={expr}
                      type="button"
                      className="btn btn-sm"
                      style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: "0.84rem" }}
                      onClick={() => void copyExpr(expr)}
                    >
                      <Copy size={12} /> {expr}
                    </button>
                  ))}
                </div>
              </div>

              <div className="guide-callout good">
                <strong>How to Read the Desmos Output:</strong>
                <p style={{ margin: "4px 0 0" }}>{activeChapter.howToReadOutput}</p>
              </div>

              <div className="card" style={{ background: "var(--bg-subtle)", padding: "14px", display: "flex", flexDirection: "column", gap: "8px" }}>
                <strong>Worked Example</strong>
                <p style={{ margin: 0 }}>{activeChapter.workedExample.prompt}</p>
                <ol style={{ margin: "4px 0", paddingLeft: "20px", display: "flex", flexDirection: "column", gap: "4px" }}>
                  {activeChapter.workedExample.steps.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ol>
                <div style={{ fontWeight: 700, color: "var(--success)" }}>Takeaway: {activeChapter.workedExample.answer}</div>
              </div>

              <div className="guide-callout warn">
                <strong>Watch Out (Top Mistake):</strong>
                <p style={{ margin: "4px 0 0" }}>{activeChapter.watchOut}</p>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button type="button" className="btn btn-primary" onClick={() => onStartDrill(activeChapter.drillParams)}>
                  Drill Related Questions Now <ArrowRight size={14} />
                </button>
              </div>
            </article>
          </div>

          {renderCalculatorCard()}
        </div>
      )}

      {/* TAB 2: MATH TRICKS CHEAT SHEET */}
      {activeTab === "math_tricks" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {mathDomains.map((dom) => (
              <button
                key={dom}
                type="button"
                className={`btn btn-sm ${mathDomainFilter === dom ? "btn-primary" : ""}`}
                onClick={() => setMathDomainFilter(dom)}
              >
                {dom}
              </button>
            ))}
          </div>

          <div className="grid-2">
            {visibleMathTricks.map((card) => (
              <article key={card.id} className="card guide-prose" style={{ display: "flex", flexDirection: "column", gap: "12px", maxWidth: "none" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px", flexWrap: "wrap" }}>
                  <div>
                    <span className="pill pill-blue">{card.domainName}</span>
                    <h2 style={{ margin: "8px 0 4px", fontSize: "1.1rem", lineHeight: 1.32 }}>{card.title}</h2>
                  </div>
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => onStartDrill(card.drillParams)}>
                    Drill This <ArrowRight size={12} />
                  </button>
                </div>

                <div style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>
                  <strong>When to recognize it:</strong> {card.whenToUse}
                </div>

                <div className="guide-callout">
                  <strong>Exact Rule / Formula:</strong>
                  <p style={{ margin: "4px 0 0" }}>{card.exactRule}</p>
                </div>

                <div>
                  <strong>How to Execute Step-by-Step:</strong>
                  <ul style={{ margin: "6px 0 0", paddingLeft: "20px", display: "flex", flexDirection: "column", gap: "4px" }}>
                    {card.stepByStep.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="guide-callout good">
                  <strong>Worked Example:</strong> {card.workedExample}
                </div>

                <div className="guide-callout warn">
                  <strong>Trap to Avoid:</strong> {card.trapToAvoid}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: READING & WRITING TRICKS SHEET */}
      {activeTab === "rw_tricks" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {rwDomains.map((dom) => (
              <button
                key={dom}
                type="button"
                className={`btn btn-sm ${rwDomainFilter === dom ? "btn-primary" : ""}`}
                onClick={() => setRwDomainFilter(dom)}
              >
                {dom}
              </button>
            ))}
          </div>

          <div className="grid-2">
            {visibleRwTricks.map((card) => (
              <article key={card.id} className="card guide-prose" style={{ display: "flex", flexDirection: "column", gap: "12px", maxWidth: "none" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px", flexWrap: "wrap" }}>
                  <div>
                    <span className="pill pill-blue">{card.domainName}</span>
                    <h2 style={{ margin: "8px 0 4px", fontSize: "1.1rem", lineHeight: 1.32 }}>{card.title}</h2>
                  </div>
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => onStartDrill(card.drillParams)}>
                    Drill This <ArrowRight size={12} />
                  </button>
                </div>

                <div style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>
                  <strong>Spot it by:</strong> {card.whenToUse}
                </div>

                <div className="guide-callout">
                  <strong>Exact Rule:</strong>
                  <p style={{ margin: "4px 0 0" }}>{card.exactRule}</p>
                </div>

                <div>
                  <strong>Execution Checklist:</strong>
                  <ul style={{ margin: "6px 0 0", paddingLeft: "20px", display: "flex", flexDirection: "column", gap: "4px" }}>
                    {card.stepByStep.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="guide-callout good">
                  <strong>Quick Example:</strong> {card.workedExample}
                </div>

                <div className="guide-callout warn">
                  <strong>Classic Trap:</strong> {card.trapToAvoid}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: INTERACTIVE DESMOS QUIZZES & RECIPES */}
      {activeTab === "interactive_drills" && activeInteractive && (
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
              {filteredTricks.map((t, i) => (
                <button
                  key={t.id}
                  type="button"
                  className="card"
                  onClick={() => setSelectedId(t.id)}
                  style={{
                    padding: "10px 12px",
                    textAlign: "left",
                    cursor: "pointer",
                    borderColor: t.id === activeInteractive.id ? "var(--cb-blue)" : "var(--border-subtle)",
                    background: t.id === activeInteractive.id ? "var(--cb-blue-soft)" : "var(--bg-surface)",
                  }}
                >
                  <div style={{ fontSize: "0.74rem", fontWeight: 680, color: "var(--cb-blue)" }}>
                    #{i + 1} · {t.category} · Saves {t.time_saved}
                  </div>
                  <div style={{ fontSize: "0.86rem", fontWeight: 680, marginTop: "2px" }}>{t.title}</div>
                </button>
              ))}
            </div>

            {(() => {
              const pickedIdx = quizAnswers[activeInteractive.id];
              return (
                <article className="card guide-prose" style={{ display: "flex", flexDirection: "column", gap: "12px", maxWidth: "none" }}>
                  <div>
                    <span className="pill pill-blue">
                      {activeInteractive.category} • Saves {activeInteractive.time_saved}
                    </span>
                    <h2 style={{ margin: "6px 0 4px", fontSize: "1.14rem" }}>{activeInteractive.title}</h2>
                    <p style={{ margin: 0 }}>
                      <strong>When to use:</strong> {activeInteractive.trigger_pattern}
                    </p>
                  </div>

                  <div>
                    <strong style={{ fontSize: "0.88rem" }}>Click to Copy into Desmos:</strong>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "6px" }}>
                      {activeInteractive.expressions.map((expr) => (
                        <button
                          key={expr}
                          type="button"
                          className="btn btn-sm"
                          style={{ fontFamily: "monospace", fontSize: "0.82rem" }}
                          onClick={() => void copyExpr(expr)}
                        >
                          <Copy size={12} /> {expr}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="card" style={{ background: "var(--bg-subtle)", padding: "12px" }}>
                    <strong>Worked SAT Example:</strong>
                    <MathText text={activeInteractive.worked_example.problem} />
                    <ol style={{ margin: "6px 0", paddingLeft: "18px" }}>
                      {activeInteractive.worked_example.desmos_steps.map((s, idx) => (
                        <li key={idx}>
                          <MathText text={s} />
                        </li>
                      ))}
                    </ol>
                    <div style={{ fontWeight: 700, color: "var(--success)" }}>Answer: {activeInteractive.worked_example.answer}</div>
                  </div>

                  <div className="guide-callout warn">
                    <strong>Watch Out:</strong> <MathText text={activeInteractive.pitfall_warning} />
                  </div>

                  <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "12px" }}>
                    <strong>Quick Syntax Check:</strong>
                    <MathText text={activeInteractive.syntax_quiz.prompt} />
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "8px" }}>
                      {activeInteractive.syntax_quiz.options.map((opt, idx) => {
                        const chosen = pickedIdx === idx;
                        const isRight = idx === activeInteractive.syntax_quiz.correct_index;
                        const cls =
                          pickedIdx === undefined ? "" : isRight ? "correct" : chosen ? "incorrect" : "";
                        return (
                          <button
                            key={opt}
                            type="button"
                            className={`choice-btn ${cls}`}
                            style={{ padding: "8px 12px", fontSize: "0.88rem" }}
                            onClick={() => setQuizAnswers((p) => ({ ...p, [activeInteractive.id]: idx }))}
                          >
                            <MathText text={opt} />
                          </button>
                        );
                      })}
                    </div>
                    {pickedIdx !== undefined && (
                      <div style={{ margin: "8px 0 0", fontSize: "0.88rem", color: "var(--cb-blue)", display: "flex", gap: "6px", alignItems: "flex-start" }}>
                        <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: "3px" }} />
                        <MathText text={activeInteractive.syntax_quiz.explanation} />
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
                          domain_ids: activeInteractive.related_domains,
                          skills: activeInteractive.related_skills,
                          limit: 10,
                          title: `Desmos Practice: ${activeInteractive.category}`,
                        })
                      }
                    >
                      Drill Related Questions <ArrowRight size={14} />
                    </button>
                  </div>
                </article>
              );
            })()}
          </div>

          {renderCalculatorCard()}
        </div>
      )}
    </div>
  );
}
