import { Download } from "lucide-react";
import { useRef } from "react";
import type { DashboardData } from "../types";
import { ModalDialog } from "./ModalDialog";

interface ProgressCardModalProps {
  open: boolean;
  onClose: () => void;
  dashboard: DashboardData;
  onNotify: (msg: string) => void;
}

export function ProgressCardModal({ open, onClose, dashboard, onNotify }: ProgressCardModalProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const delta = dashboard.scores.total_score - dashboard.baseline.score;

  const downloadPng = () => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const svgData = new XMLSerializer().serializeToString(svgEl);
    const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 630;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, 1200, 630);
        canvas.toBlob((blob) => {
          if (!blob) return;
          const pngUrl = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = pngUrl;
          a.download = `open1600-score-${dashboard.scores.total_score}.png`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(pngUrl);
          onNotify("Downloaded shareable Open1600 score card PNG.");
        }, "image/png");
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <ModalDialog open={open} onClose={onClose} title="Shareable Score Progress Card" width="min(95vw, 720px)">
      <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-secondary)" }}>
        Export a clean PNG progress card of your Digital SAT climb to track milestones or share on r/SAT.
      </p>

      <div style={{ overflow: "hidden", borderRadius: "10px", border: "1px solid var(--border-subtle)" }}>
        <svg ref={svgRef} viewBox="0 0 800 420" width="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="o16bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#1e1b4b" />
            </linearGradient>
          </defs>
          <rect width="800" height="420" fill="url(#o16bg)" />
          <rect x="32" y="30" width="736" height="360" rx="16" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.12)" />

          <text x="64" y="82" fill="#60a5fa" fontSize="18" fontWeight="700" fontFamily="system-ui, sans-serif">
            OPEN1600 · DIGITAL SAT SCORE REPORT
          </text>
          <text x="64" y="160" fill="#ffffff" fontSize="72" fontWeight="800" fontFamily="system-ui, sans-serif">
            {dashboard.scores.total_score || "--"}
          </text>
          <text x="275" y="156" fill="#34d399" fontSize="24" fontWeight="700" fontFamily="system-ui, sans-serif">
            {delta >= 0 ? `+${delta} pts` : `${delta} pts`} vs baseline ({dashboard.baseline.score})
          </text>

          <rect x="64" y="195" width="210" height="84" rx="10" fill="rgba(255,255,255,0.06)" />
          <text x="84" y="226" fill="#94a3b8" fontSize="14" fontWeight="600" fontFamily="system-ui, sans-serif">
            READING &amp; WRITING
          </text>
          <text x="84" y="262" fill="#f8fafc" fontSize="30" fontWeight="800" fontFamily="system-ui, sans-serif">
            {dashboard.scores.rw_score} / 800
          </text>

          <rect x="294" y="195" width="210" height="84" rx="10" fill="rgba(255,255,255,0.06)" />
          <text x="314" y="226" fill="#94a3b8" fontSize="14" fontWeight="600" fontFamily="system-ui, sans-serif">
            MATH
          </text>
          <text x="314" y="262" fill="#f8fafc" fontSize="30" fontWeight="800" fontFamily="system-ui, sans-serif">
            {dashboard.scores.math_score} / 800
          </text>

          <rect x="524" y="195" width="210" height="84" rx="10" fill="rgba(255,255,255,0.06)" />
          <text x="544" y="226" fill="#94a3b8" fontSize="14" fontWeight="600" fontFamily="system-ui, sans-serif">
            STREAK &amp; PRACTICE
          </text>
          <text x="544" y="262" fill="#38bdf8" fontSize="26" fontWeight="800" fontFamily="system-ui, sans-serif">
            {dashboard.streak_days}d · {dashboard.live_stats.total_attempts} Qs
          </text>

          <text x="64" y="338" fill="#cbd5e1" fontSize="15" fontFamily="system-ui, sans-serif">
            Target: {dashboard.target_score} ({dashboard.timeframe_days}-day study horizon) · Open-Source MIT
          </text>
          <text x="64" y="362" fill="#64748b" fontSize="13" fontFamily="system-ui, sans-serif">
            github.com/sofiantarek2009-hash/open1600
          </text>
        </svg>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
        <button type="button" className="btn btn-primary" onClick={downloadPng}>
          <Download size={15} /> Download PNG Card
        </button>
      </div>
    </ModalDialog>
  );
}
