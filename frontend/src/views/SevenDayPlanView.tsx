import { ArrowRight, CheckCircle2, Circle, Clock, Sparkles, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api";
import { sendPromptToGeminiWeb } from "../lib/geminiBridge";
import type { AppView, DashboardData, PlanDay, PlanTask, StudyTimeframe } from "../types";

interface SevenDayPlanViewProps {
  dashboard: DashboardData;
  onNavigate: (view: AppView, extra?: { playbookTab?: string }) => void;
  onStartDrill: (opts: Record<string, unknown>) => void;
  onPlanChanged: () => void;
  onDashboardUpdated: (d: DashboardData) => void;
  onNotify: (msg: string) => void;
}

const TIMEFRAME_LABELS: Record<StudyTimeframe, { label: string; note: string }> = {
  1: { label: "1 Day (Test Tomorrow · Official CB Only)", note: "Upload Official College Board PDFs first and drill strictly those items with Split-Screen Desmos." },
  7: { label: "7 Days (Default · 1600 Sprint)", note: "High-intensity 7-block sequence: ~2.5–3.5 hrs/block targeting your starting score → 1590+." },
  14: { label: "14 Days (2-Week Build)", note: "Spread each Phase across 2 days (~1.5 hrs/day) + extra timed Module 2 reps." },
  21: { label: "21 Days (3-Week Steady)", note: "Spread each Phase across 3 days (~60 min/day) with deeper mistake reviews." },
  30: { label: "30 Days (Full Month Prep)", note: "Spread each Phase across ~4 days (~45 min/day) + weekly Bluebook practice benchmarks." },
};

export function SevenDayPlanView({
  dashboard,
  onNavigate,
  onStartDrill,
  onPlanChanged,
  onDashboardUpdated,
  onNotify,
}: SevenDayPlanViewProps) {
  const [days, setDays] = useState<PlanDay[]>([]);
  const [activeDayNum, setActiveDayNum] = useState(1);
  const [loading, setLoading] = useState(true);
  const [savingTf, setSavingTf] = useState(false);
  const timeframe = dashboard.timeframe_days || 7;
  const multiplier = timeframe / 7;

  useEffect(() => {
    void (async () => {
      try {
        const res = await api.getPlan();
        setDays(res.days);
        const firstIncomplete = res.days.find((d) => d.completed_count < d.total_count);
        if (firstIncomplete) setActiveDayNum(firstIncomplete.day);
      } catch (err) {
        onNotify(err instanceof Error ? err.message : "Failed to load study schedule");
      } finally {
        setLoading(false);
      }
    })();
  }, [onNotify]);

  const changeTimeframe = async (nextTf: StudyTimeframe) => {
    setSavingTf(true);
    try {
      const updated = await api.updateDiagnostic({ timeframe_days: nextTf });
      onDashboardUpdated(updated);
      onNotify(`Updated study schedule window to ${nextTf} days.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to change timeframe");
    } finally {
      setSavingTf(false);
    }
  };

  const toggleTask = async (task: PlanTask) => {
    const next = !task.completed;
    setDays((prev) =>
      prev.map((d) => ({
        ...d,
        tasks: d.tasks.map((t) => (t.id === task.id ? { ...t, completed: next } : t)),
        completed_count: d.tasks.reduce(
          (acc, t) => acc + ((t.id === task.id ? next : t.completed) ? 1 : 0),
          0
        ),
      }))
    );
    try {
      await api.patchPlanTask(task.id, { completed: next });
      onPlanChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Could not save task status");
    }
  };

  const launchTask = (task: PlanTask) => {
    const p = task.action_params || {};
    if (task.action_type === "drill") {
      onStartDrill({
        mode: (p.mode as string) || "practice",
        section: p.section,
        domain_ids: p.domain_id ? [p.domain_id] : [],
        difficulties: (p.difficulties as string[]) || [],
        limit: (p.limit as number) || 15,
        title: task.title,
      });
    } else if (task.action_type === "mock") {
      onStartDrill({ mode: "adaptive_mock", mock_scale: "compact", title: task.title });
    } else if (task.action_type === "desmos") {
      onNavigate("desmos");
    } else if (task.action_type === "playbook") {
      onNavigate("playbooks", { playbookTab: (p.tab as string) || "sec_grammar" });
    } else if (task.action_type === "mistakes") {
      onNavigate("mistakes");
    } else if (task.action_type === "guide") {
      onNavigate("guides");
    } else {
      onNavigate("gemini");
    }
  };

  const coachTaskOnGemini = async (task: PlanTask) => {
    try {
      const res = await api.generateGeminiPrompt({ kind: "plan_task", task_id: task.id });
      const launch = await sendPromptToGeminiWeb(res.prompt, { mode: "plan_task" });
      onNotify(
        launch.via === "extension"
          ? `Phase ${activeDayNum} coaching block sent to Gemini Web.`
          : "Coaching prompt copied & Gemini Web opened."
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to generate prompt");
    }
  };

  if (loading) return <div className="card">Loading Study Schedule...</div>;

  const activeDay = days.find((d) => d.day === activeDayNum) || days[0];
  const daySpanStart = Math.round((activeDayNum - 1) * multiplier) + 1;
  const daySpanEnd = Math.max(daySpanStart, Math.round(activeDayNum * multiplier));
  const phaseLabel = timeframe === 7 ? `Day ${activeDayNum}` : `Days ${daySpanStart}–${daySpanEnd}`;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <div className="card">
        <div className="page-header">
          <div>
            <h1 className="page-title">{timeframe}-Day Study Plan ({dashboard.baseline.score} → {dashboard.target_score})</h1>
            <p className="page-subtitle">
              {TIMEFRAME_LABELS[timeframe].note}
            </p>
          </div>
          {activeDay && (
            <span className="pill pill-blue tabular">
              <TrendingUp size={13} /> Checkpoint Goal: {activeDay.projected_score_end_of_day}
            </span>
          )}
        </div>

        {/* Study Horizon Switcher (1 - 30 days) */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center", marginTop: "14px", paddingTop: "12px", borderTop: "1px solid var(--border-subtle)" }}>
          <span style={{ fontSize: "0.8rem", fontWeight: 650 }}>Timeframe:</span>
          {([1, 7, 14, 21, 30] as StudyTimeframe[]).map((tf) => (
            <button
              key={tf}
              type="button"
              disabled={savingTf}
              className={`btn btn-sm ${timeframe === tf ? "btn-primary" : ""}`}
              onClick={async () => {
                await changeTimeframe(tf);
                if (tf === 1) onNavigate("one_day");
              }}
            >
              {tf === 1 ? "1 Day (Test Tomorrow)" : tf === 7 ? "7 Days (Default)" : `${tf} Days`}
            </button>
          ))}
        </div>

        {timeframe === 1 && (
          <div style={{ marginTop: "12px", padding: "12px 14px", borderRadius: "var(--radius-sm)", background: "var(--cb-blue-soft)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
            <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>
              1-Day Mode uses exclusively your uploaded Official College Board PDFs.
            </span>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate("one_day")}>
              Open Test Tomorrow (1-Day CB Mode) <ArrowRight size={13} />
            </button>
          </div>
        )}

        {/* Phase Selector Strip */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: "8px", marginTop: "14px" }}>
          {days.map((d) => {
            const isActive = d.day === activeDay?.day;
            const doneAll = d.completed_count === d.total_count && d.total_count > 0;
            const dStart = Math.round((d.day - 1) * multiplier) + 1;
            const dEnd = Math.max(dStart, Math.round(d.day * multiplier));
            return (
              <button
                key={d.day}
                type="button"
                className="btn"
                onClick={() => setActiveDayNum(d.day)}
                style={{
                  flexDirection: "column",
                  alignItems: "flex-start",
                  padding: "9px 11px",
                  borderColor: isActive ? "var(--brand-primary)" : "var(--border-subtle)",
                  background: isActive ? "var(--cb-blue-soft)" : "var(--bg-subtle)",
                  color: "var(--text-primary)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", width: "100%", fontSize: "0.75rem" }}>
                  <strong style={{ color: isActive ? "var(--brand-primary)" : "var(--text-secondary)" }}>
                    {timeframe === 7 ? `Day ${d.day}` : `D${dStart}–${dEnd}`}
                  </strong>
                  <span className="tabular" style={{ color: doneAll ? "var(--success)" : "var(--text-muted)" }}>
                    {d.completed_count}/{d.total_count}
                  </span>
                </div>
                <span className="tabular" style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                  Goal {d.projected_score_end_of_day}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {activeDay && (
        <section className="card">
          <div style={{ marginBottom: "14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
              <h2 style={{ margin: 0, fontSize: "1.12rem" }}>
                {phaseLabel}: {activeDay.title}
              </h2>
              <span className="pill tabular">Est. {activeDay.target_hours} hrs block</span>
            </div>
            <p style={{ margin: "4px 0", color: "var(--text-secondary)", fontSize: "0.88rem" }}>{activeDay.subtitle}</p>
            <div style={{ fontSize: "0.84rem", padding: "9px 12px", background: "var(--cb-blue-soft)", borderRadius: "var(--radius-sm)", marginTop: "8px" }}>
              <strong>Focus:</strong> {activeDay.roi_focus}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {activeDay.tasks.map((task) => (
              <article
                key={task.id}
                className="card"
                style={{
                  background: task.completed ? "var(--success-bg)" : "var(--bg-subtle)",
                  borderColor: task.completed ? "var(--success)" : "var(--border-subtle)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", alignItems: "flex-start", flexWrap: "wrap" }}>
                  <div style={{ display: "flex", gap: "10px", alignItems: "flex-start", flex: "1 1 320px" }}>
                    <button
                      type="button"
                      className="btn btn-icon"
                      aria-label={task.completed ? `Unmark ${task.title}` : `Complete ${task.title}`}
                      onClick={() => void toggleTask(task)}
                      style={{ border: "none", background: "transparent", padding: "2px" }}
                    >
                      {task.completed ? <CheckCircle2 size={20} color="var(--success)" /> : <Circle size={20} color="var(--text-muted)" />}
                    </button>
                    <div>
                      <div style={{ fontWeight: 680, fontSize: "0.95rem" }}>
                        {task.title}{" "}
                        <span className="pill tabular" style={{ marginLeft: "6px" }}>
                          <Clock size={12} /> {task.duration_min} min
                        </span>
                      </div>
                      <p className="measure" style={{ margin: "4px 0", fontSize: "0.86rem" }}>
                        {task.description}
                      </p>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                        <strong>Why it matters:</strong> {task.why_roi}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <button type="button" className="btn btn-sm btn-ai" onClick={() => void coachTaskOnGemini(task)}>
                      <Sparkles size={13} /> Coach in AI
                    </button>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => launchTask(task)}>
                      {task.action_label} <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
