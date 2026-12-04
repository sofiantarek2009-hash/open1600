import { CheckCircle2, Download, Monitor, Moon, RotateCcw, Sun, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api";
import { detectGeminiExtension } from "../lib/geminiBridge";
import { applyThemeSetting, getStoredTheme, getSystemTheme, type ThemeSetting } from "../lib/theme";
import type { DashboardData, StudyTimeframe } from "../types";
import { ModalDialog } from "./ModalDialog";

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
  dashboard: DashboardData;
  onUpdated: (d: DashboardData) => void;
  onNotify: (msg: string) => void;
}

export function SettingsDialog({ open, onClose, dashboard, onUpdated, onNotify }: SettingsDialogProps) {
  const [theme, setTheme] = useState<ThemeSetting>(getStoredTheme());
  const [sysTheme, setSysTheme] = useState<"light" | "dark">(getSystemTheme());
  const [bars, setBars] = useState<Record<string, number>>({});
  const [baselineScore, setBaselineScore] = useState(dashboard.baseline.score);
  const [targetScore, setTargetScore] = useState(dashboard.target_score);
  const [timeframeDays, setTimeframeDays] = useState<StudyTimeframe>(dashboard.timeframe_days || 7);
  const [excludeBluebook, setExcludeBluebook] = useState(dashboard.exclude_bluebook);
  const [includeNonOfficial, setIncludeNonOfficial] = useState(dashboard.include_non_official);
  const [extConnected, setExtConnected] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const initBars: Record<string, number> = {};
    for (const d of dashboard.domains) {
      initBars[d.id] = d.baseline_bars;
    }
    setBars(initBars);
    setBaselineScore(dashboard.baseline.score);
    setTargetScore(dashboard.target_score);
    setTimeframeDays(dashboard.timeframe_days || 7);
    setExcludeBluebook(dashboard.exclude_bluebook);
    setIncludeNonOfficial(dashboard.include_non_official);
    setSysTheme(getSystemTheme());
    void detectGeminiExtension(350).then(setExtConnected);
  }, [open, dashboard]);

  const changeTheme = (next: ThemeSetting) => {
    setTheme(next);
    applyThemeSetting(next);
  };

  const saveDiagnostic = async () => {
    setSaving(true);
    try {
      const updated = await api.updateDiagnostic({
        domains: bars,
        baseline_score: baselineScore,
        target_score: targetScore,
        timeframe_days: timeframeDays,
        exclude_bluebook: excludeBluebook,
        include_non_official: includeNonOfficial,
      });
      onUpdated(updated);
      onNotify("Saved settings and baseline score.");
      onClose();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const downloadBackup = () => {
    const raw = api.exportBackupJson();
    const blob = new Blob([raw], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `open1600-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify("Exported Open1600 progress JSON backup.");
  };

  const handleRestoreFile = async (files: FileList | null) => {
    if (!files || !files[0]) return;
    try {
      const txt = await files[0].text();
      const dash = api.importBackupJson(txt);
      onUpdated(dash);
      onNotify("Restored progress backup successfully.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Invalid backup file");
    }
  };

  return (
    <ModalDialog open={open} onClose={onClose} title="Open1600 Settings &amp; Data Backup" width="min(94vw, 740px)">
      <div>
        <h2 style={{ margin: "0 0 8px", fontSize: "0.95rem" }}>Appearance</h2>
        <div className="grid-3" role="radiogroup" aria-label="Color theme">
          <button type="button" className={`btn ${theme === "system" ? "btn-primary" : ""}`} onClick={() => changeTheme("system")}>
            <Monitor size={15} /> System ({sysTheme})
          </button>
          <button type="button" className={`btn ${theme === "light" ? "btn-primary" : ""}`} onClick={() => changeTheme("light")}>
            <Sun size={15} /> Light
          </button>
          <button type="button" className={`btn ${theme === "dark" ? "btn-primary" : ""}`} onClick={() => changeTheme("dark")}>
            <Moon size={15} /> Dark
          </button>
        </div>
      </div>

      <div className="card" style={{ background: "var(--bg-subtle)", padding: "12px 14px", display: "flex", flexDirection: "column", gap: "12px" }}>
        <div>
          <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", fontWeight: 600 }}>
            <input type="checkbox" checked={excludeBluebook} onChange={(e) => setExcludeBluebook(e.target.checked)} />
            Hide Active Bluebook Practice Items from Drills
          </label>
          <p style={{ margin: "4px 0 0 26px", fontSize: "0.81rem", color: "var(--text-secondary)" }}>
            Keeps imported questions overlapping with Bluebook tests hidden so your practice exams remain unspoiled.
          </p>
        </div>

        <div style={{ paddingTop: "10px", borderTop: "1px solid var(--border-subtle)" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", fontWeight: 600 }}>
            <input type="checkbox" checked={includeNonOfficial} onChange={(e) => setIncludeNonOfficial(e.target.checked)} />
            <span>Use Non-Official Extra Practice Questions (32 Hard)</span>
            <span className="pill pill-non-official">Non-Official</span>
          </label>
          <p style={{ margin: "4px 0 0 26px", fontSize: "0.81rem", color: "var(--text-secondary)" }}>
            Adds 32 original Hard Module 2 questions (20 Math, 12 Reading &amp; Writing). Always tagged <strong>Non-Official</strong> and off by default unless enabled.
          </p>
        </div>
      </div>

      <div>
        <h2 style={{ margin: "0 0 8px", fontSize: "0.95rem" }}>Score Baseline, Target &amp; Timeframe</h2>
        <div className="grid-3" style={{ marginBottom: "12px" }}>
          <label style={{ fontSize: "0.84rem", fontWeight: 600 }}>
            Baseline Score
            <input type="number" min={0} max={1600} step={10} className="input" value={baselineScore} onChange={(e) => setBaselineScore(Number(e.target.value))} />
          </label>
          <label style={{ fontSize: "0.84rem", fontWeight: 600 }}>
            Target Score
            <input type="number" min={400} max={1600} step={10} className="input" value={targetScore} onChange={(e) => setTargetScore(Number(e.target.value))} />
          </label>
          <label style={{ fontSize: "0.84rem", fontWeight: 600 }}>
            Study Horizon
            <select className="select" value={timeframeDays} onChange={(e) => setTimeframeDays(Number(e.target.value) as StudyTimeframe)}>
              <option value={1}>1 Day (Test Tomorrow · Official CB Mode)</option>
              <option value={7}>7 Days (1600 Default)</option>
              <option value={14}>14 Days</option>
              <option value={21}>21 Days</option>
              <option value={30}>30 Days</option>
            </select>
          </label>
        </div>

        <div className="grid-2">
          {dashboard.domains.map((d) => (
            <label key={d.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", fontSize: "0.83rem" }}>
              <span>{d.name}</span>
              <select
                className="select"
                style={{ width: "128px" }}
                value={bars[d.id] ?? d.baseline_bars}
                onChange={(e) => setBars((prev) => ({ ...prev, [d.id]: Number(e.target.value) }))}
              >
                {[0, 1, 2, 3, 4, 5, 6, 7].map((v) => (
                  <option key={v} value={v}>
                    {v === 0 ? "0/7 (not set)" : `${v}/7 bars`}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </div>

      {/* JSON Backup Export / Restore / Reset */}
      <div className="card" style={{ background: "var(--bg-subtle)", padding: "12px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
        <div>
          <strong style={{ fontSize: "0.85rem" }}>Portability &amp; Progress Backup</strong>
          <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
            Move your practice history, mistakes, and imported questions across devices.
          </div>
        </div>
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          <button type="button" className="btn btn-sm" onClick={downloadBackup}>
            <Download size={13} /> Export JSON
          </button>
          <label className="btn btn-sm" style={{ cursor: "pointer" }}>
            <Upload size={13} /> Restore JSON
            <input type="file" accept=".json" className="visually-hidden" onChange={(e) => void handleRestoreFile(e.target.files)} />
          </label>
          <button
            type="button"
            className="btn btn-sm btn-danger"
            onClick={() => {
              const d = api.resetLocalProgress();
              onUpdated(d);
              onNotify("Reset local browser progress to clean baseline.");
              onClose();
            }}
          >
            <RotateCcw size={13} /> Reset Progress
          </button>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px", paddingTop: "8px", borderTop: "1px solid var(--border-subtle)" }}>
        <span style={{ fontSize: "0.8rem", color: extConnected ? "var(--success)" : "var(--text-secondary)", display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <CheckCircle2 size={14} />
          {extConnected === true ? "Chrome Extension Connected" : "Works standalone in browser + Multi-AI Skill exports"}
        </span>
        <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void saveDiagnostic()}>
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </div>
    </ModalDialog>
  );
}
