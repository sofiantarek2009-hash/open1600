import { CheckCircle2, Download, FileText, Play, RotateCcw, Wand2 } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api";
import { ComprehensiveExplanation } from "../components/ComprehensiveExplanation";
import { GeminiActionMenu } from "../components/GeminiActionMenu";
import { MathText } from "../components/MathText";
import { PdfCropCanvas } from "../components/PdfCropCanvas";
import { resolveMediaSrc } from "../lib/mediaUrl";
import type { ArchetypeDef, DesmosTrick, DomainMastery, MistakeCard, Question, SectionId } from "../types";

interface MistakeClinicViewProps {
  archetypes?: ArchetypeDef[];
  desmosTricks?: DesmosTrick[];
  domains?: DomainMastery[];
  onStartDrill: (opts: Record<string, unknown>) => void;
  onDrillSimilar?: (q: Question, count?: number) => void;
  onOpenTricksGuide?: () => void;
  onMistakesUpdated: () => void;
  onNotify: (msg: string) => void;
}

const CB_SOURCES = new Set(["college_board_qb", "college_board_linear"]);

export function MistakeClinicView({
  archetypes = [],
  desmosTricks = [],
  domains = [],
  onStartDrill,
  onDrillSimilar,
  onOpenTricksGuide,
  onMistakesUpdated,
  onNotify,
}: MistakeClinicViewProps) {
  const [cards, setCards] = useState<MistakeCard[]>([]);
  const [dueNow, setDueNow] = useState(0);
  const [unresolved, setUnresolved] = useState(0);
  const [reasons, setReasons] = useState<Record<string, number>>({});
  const [filter, setFilter] = useState<"due" | "unresolved" | "all">("unresolved");
  const [sectionFilter, setSectionFilter] = useState<"" | SectionId>("");
  const [domainFilter, setDomainFilter] = useState("");
  const [diffFilter, setDiffFilter] = useState("");
  const [cbOnly, setCbOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await api.getMistakes();
      setCards(res.cards);
      setDueNow(res.due_now);
      setUnresolved(res.total_unresolved);
      setReasons(res.reason_breakdown);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to load mistakes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const markCard = async (qid: string, quality: number, resolved?: boolean) => {
    try {
      await api.reviewMistake(qid, { quality, resolved });
      onMistakesUpdated();
      await load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to update review card");
    }
  };

  const downloadMistakeSheetMd = () => {
    const active = cards.filter((c) => !c.resolved);
    const md = `# Open1600 Wrong-Answer Study Sheet (${active.length} active)\n\n${active
      .map(
        (c, i) =>
          `## ${i + 1}. ${c.question.id} [${c.question.archetype_code} · ${c.question.domain_name} · ${c.question.difficulty}]\n- **Missed ${c.times_missed}x** (${c.last_reason || "review"})\n- **Your Answer:** ${c.last_user_answer || "Blank"} | **Correct:** ${c.question.correct_answer}\n\n${c.question.prompt}\n\n**Explanation:** ${c.question.rationale}\n${c.question.desmos_tip ? `\n**Desmos Shortcut:** ${c.question.desmos_tip}\n` : ""}`
      )
      .join("\n---\n\n")}`;
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "open1600-wrong-answers-sheet.md";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify("Downloaded printable Markdown Wrong-Answer Study Sheet.");
  };

  const visible = cards.filter((c) => {
    if (filter === "due" && !c.is_due) return false;
    if (filter === "unresolved" && c.resolved) return false;
    if (sectionFilter && c.question.section !== sectionFilter) return false;
    if (domainFilter && c.question.domain_id !== domainFilter) return false;
    if (diffFilter && c.question.difficulty !== diffFilter) return false;
    if (cbOnly && !CB_SOURCES.has(c.question.source)) return false;
    return true;
  });

  const unresolvedVisibleCount = visible.filter((c) => !c.resolved).length;
  const visibleDomains = domains.filter((d) => !sectionFilter || d.section === sectionFilter);

  const drillFilteredWrongPool = () => {
    if (unresolvedVisibleCount === 0) return;
    onStartDrill({
      mode: "mistake_review",
      only_missed: true,
      section: sectionFilter || undefined,
      domain_ids: domainFilter ? [domainFilter] : [],
      difficulties: diffFilter ? [diffFilter] : [],
      official_cb_only: cbOnly,
      sources: cbOnly ? ["college_board_qb", "college_board_linear"] : undefined,
      exclude_bluebook: false,
      limit: Math.max(1, unresolvedVisibleCount),
      title: `Wrong Pool Drill (${unresolvedVisibleCount} Qs)`,
    });
  };

  if (loading) return <div className="card">Loading Wrong Pool...</div>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <section className="card page-header" style={{ alignItems: "center" }}>
        <div>
          <h1 className="page-title">Wrong-Answer Pool &amp; Retry Clinic</h1>
          <p className="page-subtitle">
            Every wrong answer is saved here automatically and also re-appears periodically during normal drills. Answer a wrong question correctly to clear it from this pool.
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={unresolvedVisibleCount === 0}
            onClick={drillFilteredWrongPool}
          >
            <Play size={14} /> Drill Wrong Pool ({unresolvedVisibleCount})
          </button>
          <button type="button" className="btn" disabled={unresolved === 0} onClick={downloadMistakeSheetMd}>
            <FileText size={14} /> Export Review Sheet
          </button>
          <button
            type="button"
            className="btn"
            disabled={unresolved === 0}
            onClick={() =>
              void api.downloadDrillPack({
                title: "Open1600 Wrong-Pool Practice Pack",
                only_missed: true,
                include_answers: true,
                limit: 30,
              })
            }
          >
            <Download size={14} /> Export Pack
          </button>
        </div>
      </section>

      <section className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            <button type="button" className={`btn btn-sm ${filter === "unresolved" ? "btn-primary" : ""}`} onClick={() => setFilter("unresolved")}>
              Active Wrong Pool ({unresolved})
            </button>
            <button type="button" className={`btn btn-sm ${filter === "due" ? "btn-primary" : ""}`} onClick={() => setFilter("due")}>
              Due Now ({dueNow})
            </button>
            <button type="button" className={`btn btn-sm ${filter === "all" ? "btn-primary" : ""}`} onClick={() => setFilter("all")}>
              All History ({cards.length})
            </button>
          </div>

          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {Object.entries(reasons).map(([r, cnt]) => (
              <span key={r} className="pill">
                {r}: {cnt}
              </span>
            ))}
          </div>
        </div>

        {/* Section, Domain, Difficulty & Source filters inside Wrong Pool */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center", paddingTop: "10px", borderTop: "1px solid var(--border-subtle)" }}>
          <div style={{ display: "flex", gap: "4px" }}>
            {(
              [
                ["", "All Sections"],
                ["math", "Math"],
                ["reading_writing", "R&W"],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k || "all"}
                type="button"
                className={`btn btn-sm ${sectionFilter === k ? "btn-primary" : ""}`}
                onClick={() => {
                  setSectionFilter(k);
                  setDomainFilter("");
                }}
              >
                {lbl}
              </button>
            ))}
          </div>

          {visibleDomains.length > 0 && (
            <select
              className="select"
              style={{ width: "auto", minWidth: "180px" }}
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value)}
            >
              <option value="">All Domains</option>
              {visibleDomains.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          )}

          <select
            className="select"
            style={{ width: "auto" }}
            value={diffFilter}
            onChange={(e) => setDiffFilter(e.target.value)}
          >
            <option value="">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>

          <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "0.82rem", cursor: "pointer" }}>
            <input type="checkbox" checked={cbOnly} onChange={(e) => setCbOnly(e.target.checked)} />
            Official CB Only
          </label>
        </div>
      </section>

      {visible.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "32px" }}>
          <strong>No wrong answers match this filter</strong>
          <p style={{ margin: "6px 0 0", color: "var(--text-secondary)", fontSize: "0.88rem" }}>
            Practice in <strong>Test Tomorrow (1-Day)</strong> or <strong>Practice &amp; Gauntlets</strong> — any question you miss appears here automatically and clears as soon as you solve it correctly.
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {visible.map((c) => (
            <article key={c.question.id} className="card" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
                  <code>{c.question.id}</code>
                  <span className="pill pill-blue">{c.question.domain_name}</span>
                  {c.question.archetype_code && (
                    <span className="pill">
                      {c.question.archetype_code} · {c.question.archetype_name}
                    </span>
                  )}
                  <span className={`pill pill-${c.question.difficulty.toLowerCase()}`}>{c.question.difficulty}</span>
                  {(c.question.source === "college_board_qb" || c.question.source === "college_board_linear") && (
                    <span className="pill pill-blue">Official CB</span>
                  )}
                  {c.question.is_non_official && <span className="pill pill-non-official">Non-Official</span>}
                  {c.resolved ? (
                    <span className="pill pill-easy">Cleared</span>
                  ) : (
                    <span className="pill pill-hard tabular">Missed {c.times_missed}x</span>
                  )}
                  {c.last_reason && <span className="pill">{c.last_reason}</span>}
                </div>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() =>
                      onStartDrill({
                        mode: "practice",
                        question_ids: [c.question.id],
                        exclude_bluebook: false,
                        limit: 1,
                        title: `Retry Missed: ${c.question.id}`,
                      })
                    }
                  >
                    <Play size={13} /> Retry Now
                  </button>
                  {onDrillSimilar && (
                    <button type="button" className="btn btn-sm" onClick={() => onDrillSimilar(c.question, 5)}>
                      <Wand2 size={13} /> 5 Similar
                    </button>
                  )}
                  <button type="button" className="btn btn-sm" onClick={() => void markCard(c.question.id, 1, false)}>
                    <RotateCcw size={13} /> Keep in Pool
                  </button>
                  {!c.resolved && (
                    <button type="button" className="btn btn-sm btn-success" onClick={() => void markCard(c.question.id, 5, true)}>
                      <CheckCircle2 size={13} /> Remove from Pool
                    </button>
                  )}
                </div>
              </div>

              {c.question.pdf_ref && c.question.pdf_ref.stem_spans.length > 0 && (c.question.pdf_ref.has_vector_math || c.question.has_visual) && (
                <PdfCropCanvas pdfKey={c.question.pdf_ref.pdf_key} spans={c.question.pdf_ref.stem_spans} />
              )}

              {c.question.image_path && (
                <div
                  style={{
                    background: "#ffffff",
                    padding: "10px",
                    borderRadius: "8px",
                    border: "1px solid var(--border-subtle)",
                    maxWidth: "560px",
                  }}
                >
                  <img
                    src={resolveMediaSrc(c.question.image_path)}
                    alt={`Visual for ${c.question.id}`}
                    style={{ width: "100%", display: "block" }}
                  />
                </div>
              )}

              {!c.question.pdf_ref?.has_vector_math && !(c.question.section === "math" && Boolean(c.question.image_path)) && (
                <MathText
                  text={
                    c.question.passage && !(c.question.section === "reading_writing" && Boolean(c.question.image_path))
                      ? `${c.question.passage}\n\n${c.question.prompt}`
                      : c.question.prompt
                  }
                />
              )}

              <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                <strong>Your last answer:</strong> {c.last_user_answer || "Blank"}
              </div>

              <ComprehensiveExplanation
                question={c.question}
                archetypes={archetypes}
                desmosTricks={desmosTricks}
                isCorrect={c.resolved ? true : false}
                compact
                onDrillSimilar={onDrillSimilar}
                onOpenTricksGuide={onOpenTricksGuide}
              />

              <GeminiActionMenu questionId={c.question.id} userAnswer={c.last_user_answer} onNotify={onNotify} />
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
