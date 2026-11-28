import { Rocket, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { api } from "../api";
import type { DashboardData, StudyTimeframe } from "../types";
import { ModalDialog } from "./ModalDialog";

interface OnboardingModalProps {
  open: boolean;
  dashboard: DashboardData;
  onComplete: (nextDash: DashboardData) => void;
  onClose?: () => void;
  onNotify: (msg: string) => void;
}

export function OnboardingModal({ open, dashboard, onComplete, onClose, onNotify }: OnboardingModalProps) {
  const [baselineScore, setBaselineScore] = useState(dashboard.baseline.score);
  const [targetScore, setTargetScore] = useState(dashboard.target_score);
  const [timeframe, setTimeframe] = useState<StudyTimeframe>(dashboard.timeframe_days || 7);
  const [bars, setBars] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const d of dashboard.domains) map[d.id] = d.baseline_bars;
    return map;
  });
  const [saving, setSaving] = useState(false);

  const saveAndEnter = async (useDemo: boolean) => {
    setSaving(true);
    try {
      const updated = await api.updateDiagnostic({
        onboarded: true,
        baseline_score: useDemo ? 1120 : baselineScore,
        target_score: useDemo ? 1590 : targetScore,
        timeframe_days: useDemo ? 7 : timeframe,
        practice_test_name: useDemo ? "Sample Practice 4 Baseline" : "My Diagnostic",
        domains: useDemo ? undefined : bars,
      });
      onComplete(updated);
      onNotify(useDemo ? "Loaded Sample 1120 -> 1590 profile." : "Saved your personal SAT diagnostic profile.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to save diagnostic profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={() => (onClose ? onClose() : void saveAndEnter(true))}
      title="Set or Customize Your SAT Starting Point"
      width="min(94vw, 720px)"
    >
      <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-secondary)" }}>
        Open1600 adapts every drill, study schedule, and speed target around your actual score bars. Enter your latest Bluebook practice score below, or try it immediately with the sample 1120 baseline.
      </p>

      <div className="grid-3">
        <label style={{ fontSize: "0.82rem", fontWeight: 650 }}>
          Current / Baseline Score
          <input
            type="number"
            min={400}
            max={1600}
            step={10}
            className="input"
            value={baselineScore}
            onChange={(e) => setBaselineScore(Number(e.target.value))}
          />
        </label>
        <label style={{ fontSize: "0.82rem", fontWeight: 650 }}>
          Target Score
          <input
            type="number"
            min={400}
            max={1600}
            step={10}
            className="input"
            value={targetScore}
            onChange={(e) => setTargetScore(Number(e.target.value))}
          />
        </label>
        <label style={{ fontSize: "0.82rem", fontWeight: 650 }}>
          Study Timeframe
          <select
            className="select"
            value={timeframe}
            onChange={(e) => setTimeframe(Number(e.target.value) as StudyTimeframe)}
          >
            <option value={7}>7 Days (Sprint to 1600 Default)</option>
            <option value={14}>14 Days (2-Week Push)</option>
            <option value={21}>21 Days (Balanced Build)</option>
            <option value={30}>30 Days (Full Month Prep)</option>
          </select>
        </label>
      </div>

      <div>
        <div style={{ fontSize: "0.82rem", fontWeight: 650, marginBottom: "8px", display: "flex", alignItems: "center", gap: "6px" }}>
          <SlidersHorizontal size={14} /> Optional: Match Your 8-Domain Score Bars (1–7)
        </div>
        <div className="grid-2">
          {dashboard.domains.map((d) => (
            <label
              key={d.id}
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", fontSize: "0.82rem" }}
            >
              <span>{d.name}</span>
              <select
                className="select"
                style={{ width: "105px" }}
                value={bars[d.id] ?? d.baseline_bars}
                onChange={(e) => setBars((p) => ({ ...p, [d.id]: Number(e.target.value) }))}
              >
                {[1, 2, 3, 4, 5, 6, 7].map((v) => (
                  <option key={v} value={v}>
                    {v}/7
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "10px", paddingTop: "8px", borderTop: "1px solid var(--border-subtle)" }}>
        <button type="button" className="btn" disabled={saving} onClick={() => void saveAndEnter(true)}>
          Load Sample 1120 Profile
        </button>
        <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void saveAndEnter(false)}>
          <Rocket size={14} /> Save My Scores &amp; Start
        </button>
      </div>
    </ModalDialog>
  );
}
