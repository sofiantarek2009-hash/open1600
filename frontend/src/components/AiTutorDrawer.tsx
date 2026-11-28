import { CheckCircle2, Copy, ShieldCheck, Sparkles, Wand2, X } from "lucide-react";
import { useState } from "react";
import { api } from "../api";
import { AI_PROVIDERS, callByokAI, getPreferredProvider, isVaultUnlocked } from "../lib/keyVault";
import { buildVariantPrompt, generateVerifiedVariant, type VariantValidationReport } from "../lib/variantEngine";
import type { Question } from "../types";
import { MathText } from "./MathText";

interface AiTutorDrawerProps {
  open: boolean;
  question: Question;
  userAnswer?: string;
  initialMode?: "hint" | "explain" | "variant";
  onClose: () => void;
  onVariantSaved?: (q: Question) => void;
  onNotify: (msg: string) => void;
}

export function AiTutorDrawer({
  open,
  question,
  userAnswer,
  initialMode = "hint",
  onClose,
  onVariantSaved,
  onNotify,
}: AiTutorDrawerProps) {
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState("");
  const [generated, setGenerated] = useState<{ question: Question; report: VariantValidationReport } | null>(null);
  const [customFollowUp, setCustomFollowUp] = useState("");
  const pref = getPreferredProvider();
  const hasKey = isVaultUnlocked();

  if (!open) return null;

  const askByok = async (mode: "hint" | "explain" | "desmos" | "custom") => {
    setBusy(true);
    setGenerated(null);
    try {
      let userPrompt = "";
      if (mode === "hint") {
        userPrompt = `Give ONE crisp guiding hint to solve this Digital SAT question without spoiling the final choice letter or numeric answer.\n\n${question.passage ? `Passage: ${question.passage}\n\n` : ""}Question: ${question.prompt}\n${question.choices.map((c) => `${c.label}. ${c.text}`).join("\n")}`;
      } else if (mode === "explain") {
        userPrompt = `Student answered "${userAnswer || "Blank"}". Official answer is "${question.correct_answer}". Walk step-by-step through: (1) fastest solving strategy, (2) why each distractor option fails, (3) one takeaway rule.\n\n${question.passage ? `Passage: ${question.passage}\n\n` : ""}Question: ${question.prompt}\n${question.choices.map((c) => `${c.label}. ${c.text}`).join("\n")}`;
      } else if (mode === "desmos") {
        userPrompt = `Give copy-pasteable Desmos expressions FIRST to solve or verify this SAT Math question in under 25 seconds, followed by a brief algebraic sanity check.\n\nQuestion: ${question.prompt}`;
      } else {
        userPrompt = `${customFollowUp}\n\nContext Question (${question.id}): ${question.prompt}`;
      }

      const res = await callByokAI({
        systemPrompt: "You are an elite Digital SAT tutor (Open1600). Be direct, concise, and mathematically exact.",
        userPrompt,
        temperature: 0.25,
      });
      setReply(res.text);
      if (mode === "custom") setCustomFollowUp("");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "AI Tutor call failed");
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateVariant = async (harder: boolean) => {
    setBusy(true);
    setReply("");
    try {
      const result = await generateVerifiedVariant(question, { harder });
      setGenerated({ question: result.question, report: result.report });
      await api.saveGeneratedVariant(result.question);
      onVariantSaved?.(result.question);
      onNotify(`Generated & saved verified ${harder ? "Hard " : ""}variant (${result.provider}).`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to generate variant");
    } finally {
      setBusy(false);
    }
  };

  const copyFreePrompt = async (kind: "hint" | "variant") => {
    const text =
      kind === "variant"
        ? buildVariantPrompt(question, true)
        : `Give ONE hint (no answer) for this SAT ${question.domain_name} question:\n${question.passage ? `${question.passage}\n\n` : ""}${question.prompt}\n${question.choices.map((c) => `${c.label}. ${c.text}`).join("\n")}`;
    await navigator.clipboard.writeText(text);
    onNotify("Copied prompt to clipboard — paste into Gemini, Claude, or ChatGPT.");
  };

  return (
    <aside
      className="desmos-floating"
      aria-label="Open1600 Live AI Tutor"
      style={{ right: "18px", width: "min(94vw, 520px)", height: "min(78vh, 580px)" }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "10px 14px",
          background: "var(--bg-subtle)",
          borderBottom: "1px solid var(--border-subtle)",
          gap: "8px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <Sparkles size={15} color="var(--gemini-accent)" />
          <strong style={{ fontSize: "0.9rem" }}>Live AI Tutor &amp; Variant Engine</strong>
          <span className="pill pill-blue">{hasKey ? `${AI_PROVIDERS[pref.provider].label}` : "Free Prompt Ready"}</span>
        </div>
        <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close AI Tutor Drawer">
          <X size={14} />
        </button>
      </div>

      <div style={{ padding: "12px 14px", overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: "12px" }}>
        {!hasKey ? (
          <div className="card" style={{ background: "var(--gemini-bg)", padding: "12px" }}>
            <strong style={{ fontSize: "0.86rem" }}>No BYOK API Key Configured (100% Optional)</strong>
            <p style={{ margin: "4px 0 8px", fontSize: "0.81rem", color: "var(--text-secondary)" }}>
              Copy free prompts straight into Gemini / ChatGPT / Claude, or add your own encrypted BYOK key in{" "}
              <strong>AI Coach &amp; Skills</strong> for instant in-app replies &amp; infinite verified variants.
            </p>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => void copyFreePrompt("variant")}>
                <Copy size={12} /> Copy Variant Prompt
              </button>
              <button type="button" className="btn btn-sm" onClick={() => void copyFreePrompt("hint")}>
                <Copy size={12} /> Copy Hint Prompt
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            <button
              type="button"
              className={`btn btn-sm ${initialMode === "hint" ? "btn-primary" : ""}`}
              disabled={busy}
              onClick={() => void askByok("hint")}
            >
              Hint (No Answer)
            </button>
            <button
              type="button"
              className={`btn btn-sm ${initialMode === "explain" ? "btn-primary" : ""}`}
              disabled={busy}
              onClick={() => void askByok("explain")}
            >
              Full Breakdown
            </button>
            {question.section === "math" && (
              <button type="button" className="btn btn-sm" disabled={busy} onClick={() => void askByok("desmos")}>
                Desmos Steps
              </button>
            )}
            <button type="button" className="btn btn-sm btn-ai" disabled={busy} onClick={() => void handleGenerateVariant(false)}>
              <Wand2 size={12} /> Verified Variant
            </button>
            <button type="button" className="btn btn-sm btn-ai" disabled={busy} onClick={() => void handleGenerateVariant(true)}>
              <Wand2 size={12} /> Harder Variant
            </button>
          </div>
        )}

        {busy && <div className="pill pill-blue">Running verified AI pass...</div>}

        {reply && (
          <div className="card" style={{ background: "var(--bg-subtle)", padding: "12px" }}>
            <MathText text={reply} />
          </div>
        )}

        {generated && (
          <div className="card" style={{ borderColor: "var(--success)", padding: "12px", display: "flex", flexDirection: "column", gap: "8px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "6px" }}>
              <span className="pill pill-easy">
                <ShieldCheck size={12} /> Verified Variant Saved to Bank
              </span>
              <span className="pill">{generated.question.difficulty}</span>
            </div>
            {generated.report.checksPassed.length > 0 && (
              <div style={{ fontSize: "0.75rem", color: "var(--success)", display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {generated.report.checksPassed.map((c) => (
                  <span key={c} style={{ display: "inline-flex", alignItems: "center", gap: "3px" }}>
                    <CheckCircle2 size={11} /> {c}
                  </span>
                ))}
              </div>
            )}
            {generated.question.passage && <MathText text={generated.question.passage} />}
            <MathText text={generated.question.prompt} />
            {generated.question.choices.length > 0 && (
              <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.84rem" }}>
                {generated.question.choices.map((c) => (
                  <li key={c.label}>
                    <strong>{c.label}.</strong> <MathText text={c.text} />
                  </li>
                ))}
              </ul>
            )}
            <details style={{ fontSize: "0.82rem" }}>
              <summary style={{ cursor: "pointer", fontWeight: 650 }}>Reveal Answer &amp; Explanation</summary>
              <div style={{ marginTop: "6px" }}>
                <strong>Answer:</strong> {generated.question.correct_answer}
                <MathText text={generated.question.rationale} />
              </div>
            </details>
          </div>
        )}

        {hasKey && (
          <div style={{ display: "flex", gap: "6px", marginTop: "auto" }}>
            <input
              type="text"
              className="input"
              placeholder="Ask a follow-up about this problem..."
              value={customFollowUp}
              onChange={(e) => setCustomFollowUp(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && customFollowUp.trim() && void askByok("custom")}
            />
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={busy || !customFollowUp.trim()}
              onClick={() => void askByok("custom")}
            >
              Ask
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
