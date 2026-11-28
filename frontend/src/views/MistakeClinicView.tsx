import { CheckCircle2, Download, FileText, Play, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api";
import { GeminiActionMenu } from "../components/GeminiActionMenu";
import { MathText } from "../components/MathText";
import type { MistakeCard } from "../types";

interface MistakeClinicViewProps {
  onStartDrill: (opts: Record<string, unknown>) => void;
  onMistakesUpdated: () => void;
  onNotify: (msg: string) => void;
}

export function MistakeClinicView({ onStartDrill, onMistakesUpdated, onNotify }: MistakeClinicViewProps) {
  const [cards, setCards] = useState<MistakeCard[]>([]);
  const [dueNow, setDueNow] = useState(0);
  const [unresolved, setUnresolved] = useState(0);
  const [reasons, setReasons] = useState<Record<string, number>>({});
  const [filter, setFilter] = useState<"due" | "unresolved" | "all">("unresolved");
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
    const md = `# Open1600 Mistake Review Sheet (${active.length} active)\n\n${active
      .map(
        (c, i) =>
          `## ${i + 1}. ${c.question.id} [${c.question.archetype_code} · ${c.question.domain_name} · ${c.question.difficulty}]\n- **Missed ${c.times_missed}x** (${c.last_reason || "review"})\n- **Your Answer:** ${c.last_user_answer || "Blank"} | **Correct:** ${c.question.correct_answer}\n\n${c.question.prompt}\n\n**Explanation:** ${c.question.rationale}\n${c.question.desmos_tip ? `\n**Desmos Shortcut:** ${c.question.desmos_tip}\n` : ""}`
      )
      .join("\n---\n\n")}`;
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "open1600-mistakes-review-sheet.md";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify("Downloaded printable Markdown Mistake Study Sheet.");
  };

  const visible = cards.filter((c) => {
    if (filter === "due") return c.is_due;
    if (filter === "unresolved") return !c.resolved;
    return true;
  });

  if (loading) return <div className="card">Loading Mistakes...</div>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <section className="card page-header" style={{ alignItems: "center" }}>
        <div>
          <h1 className="page-title">Mistakes &amp; Spaced Review</h1>
          <p className="page-subtitle">
            Missed questions schedule automatically at 2h → 8h → 24h → 72h so recurring errors lock in permanently before test day.
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={unresolved === 0}
            onClick={() =>
              onStartDrill({
                mode: "mistake_review",
                only_missed: true,
                limit: Math.max(5, unresolved),
                title: "Mistake Review Drill",
              })
            }
          >
            <Play size={14} /> Drill Missed ({unresolved})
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
                title: "Open1600 Missed Questions Pack",
                only_missed: true,
                include_answers: true,
                limit: 30,
              })
            }
          >
            <Download size={14} /> Export PDF / Pack
          </button>
        </div>
      </section>

      <section className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
        <div style={{ display: "flex", gap: "6px" }}>
          <button type="button" className={`btn btn-sm ${filter === "due" ? "btn-primary" : ""}`} onClick={() => setFilter("due")}>
            Due Now ({dueNow})
          </button>
          <button type="button" className={`btn btn-sm ${filter === "unresolved" ? "btn-primary" : ""}`} onClick={() => setFilter("unresolved")}>
            Needs Review ({unresolved})
          </button>
          <button type="button" className={`btn btn-sm ${filter === "all" ? "btn-primary" : ""}`} onClick={() => setFilter("all")}>
            All Logged ({cards.length})
          </button>
        </div>

        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          {Object.entries(reasons).map(([r, cnt]) => (
            <span key={r} className="pill">
              {r}: {cnt}
            </span>
          ))}
        </div>
      </section>

      {visible.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "32px" }}>
          <strong>No mistakes in this filter</strong>
          <p style={{ margin: "6px 0 0", color: "var(--text-secondary)", fontSize: "0.88rem" }}>
            Practice in <strong>Practice &amp; Gauntlets</strong> — any question you miss appears here automatically.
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
                  {c.question.is_non_official && <span className="pill pill-non-official">Non-Official</span>}
                  <span className="pill pill-hard tabular">Missed {c.times_missed}x</span>
                  {c.last_reason && <span className="pill">{c.last_reason}</span>}
                </div>
                <div style={{ display: "flex", gap: "6px" }}>
                  <button type="button" className="btn btn-sm" onClick={() => void markCard(c.question.id, 1, false)}>
                    <RotateCcw size={13} /> Review Again
                  </button>
                  <button type="button" className="btn btn-sm btn-success" onClick={() => void markCard(c.question.id, 5, true)}>
                    <CheckCircle2 size={13} /> Mark Learned
                  </button>
                </div>
              </div>

              {c.question.image_path && c.question.has_visual && (
                <img
                  src={`/api/media/${encodeURIComponent(c.question.image_path)}`}
                  alt={`Visual for ${c.question.id}`}
                  style={{ maxWidth: "520px", width: "100%", borderRadius: "8px", border: "1px solid var(--border-subtle)" }}
                />
              )}
              <MathText text={c.question.prompt} />
              <div style={{ fontSize: "0.86rem", padding: "10px 12px", background: "var(--bg-subtle)", borderRadius: "var(--radius-sm)" }}>
                <strong>Your last answer:</strong> {c.last_user_answer || "Blank"} •{" "}
                <strong style={{ color: "var(--success)" }}>Correct:</strong> {c.question.correct_answer}
                {c.question.rationale && <MathText text={c.question.rationale} />}
                {c.question.desmos_tip && (
                  <div style={{ marginTop: "6px", paddingTop: "6px", borderTop: "1px solid var(--border-subtle)" }}>
                    <strong style={{ color: "var(--brand-primary)" }}>Desmos Shortcut:</strong>
                    <MathText text={c.question.desmos_tip} />
                  </div>
                )}
              </div>

              <GeminiActionMenu questionId={c.question.id} userAnswer={c.last_user_answer} onNotify={onNotify} />
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
