import { Copy, ExternalLink, Minus, Plus, X } from "lucide-react";
import { useState } from "react";

interface DesmosDrawerProps {
  open: boolean;
  onClose: () => void;
  expressions?: string[];
}

const SIZES = [
  { w: "min(92vw, 380px)", h: "min(60vh, 380px)", label: "Small" },
  { w: "min(92vw, 540px)", h: "min(72vh, 520px)", label: "Medium" },
  { w: "min(96vw, 760px)", h: "min(86vh, 700px)", label: "Large" },
];

const DEFAULT_SHORTCUTS = [
  "y_1 ~ m x_1 + b",
  "x_1 = [1.3, 2.7, 4.1]",
  "mean([a, b, c])",
];

export function DesmosDrawer({ open, onClose, expressions }: DesmosDrawerProps) {
  const [size, setSize] = useState(1);
  const [mode, setMode] = useState<"calculator" | "scientific">("calculator");
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  if (!open) return null;

  const chips = expressions && expressions.length > 0 ? expressions : DEFAULT_SHORTCUTS;

  const copyExpr = async (expr: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(expr);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1400);
    } catch {
      // ignore
    }
  };

  return (
    <aside
      className="desmos-floating"
      aria-label={mode === "calculator" ? "Desmos Graphing Calculator" : "Desmos Scientific Calculator"}
      style={{ width: SIZES[size].w, height: SIZES[size].h }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "8px 12px",
          borderBottom: "1px solid var(--border-subtle)",
          background: "var(--bg-subtle)",
          gap: "8px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <div role="group" aria-label="Calculator type" style={{ display: "flex", gap: "4px" }}>
            <button type="button" className={`btn btn-sm ${mode === "calculator" ? "btn-primary" : ""}`} aria-pressed={mode === "calculator"} onClick={() => setMode("calculator")}>
              Graphing
            </button>
            <button type="button" className={`btn btn-sm ${mode === "scientific" ? "btn-primary" : ""}`} aria-pressed={mode === "scientific"} onClick={() => setMode("scientific")}>
              Scientific
            </button>
          </div>
          {mode === "calculator" && <span className="pill pill-blue">Wrench → Degrees for trig</span>}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <a
            href="https://www.desmos.com/testing/cb-digital-sat/graphing"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm"
            title="Open official College Board test-mode Desmos in new tab"
          >
            SAT Mode <ExternalLink size={13} />
          </a>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setSize((v) => Math.max(0, v - 1))}
            disabled={size === 0}
            title="Make calculator smaller"
            aria-label="Make calculator smaller"
          >
            <Minus size={13} />
          </button>
          <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)", minWidth: "44px", textAlign: "center" }}>{SIZES[size].label}</span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setSize((v) => Math.min(SIZES.length - 1, v + 1))}
            disabled={size === SIZES.length - 1}
            title="Make calculator larger"
            aria-label="Make calculator larger"
          >
            <Plus size={13} />
          </button>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close Desmos Calculator">
            <X size={14} />
          </button>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: "6px",
          padding: "6px 10px",
          overflowX: "auto",
          borderBottom: "1px solid var(--border-subtle)",
          background: "var(--bg-surface)",
        }}
      >
        <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)", alignSelf: "center", whiteSpace: "nowrap" }}>
          Copy expr:
        </span>
        {chips.map((expr, i) => (
          <button
            key={`${expr}-${i}`}
            type="button"
            className="btn btn-sm"
            style={{ fontFamily: "monospace", fontSize: "0.76rem", whiteSpace: "nowrap" }}
            onClick={() => void copyExpr(expr, i)}
          >
            <Copy size={12} /> {copiedIdx === i ? "Copied!" : expr}
          </button>
        ))}
      </div>

      <iframe
        key={mode}
        title={mode === "calculator" ? "Desmos Graphing Calculator" : "Desmos Scientific Calculator"}
        src={`https://www.desmos.com/${mode}`}
        className="desmos-iframe"
      />
    </aside>
  );
}
