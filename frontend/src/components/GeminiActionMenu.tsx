import { Copy, Sparkles } from "lucide-react";
import { useState } from "react";
import { api } from "../api";
import { sendPromptToGeminiWeb } from "../lib/geminiBridge";
import { ModalDialog } from "./ModalDialog";

interface GeminiActionMenuProps {
  questionId: string;
  userAnswer?: string;
  onNotify: (msg: string) => void;
  onOpenByok?: (mode: "hint" | "explain" | "variant") => void;
}

export function GeminiActionMenu({ questionId, userAnswer, onNotify, onOpenByok }: GeminiActionMenuProps) {
  const [busyMode, setBusyMode] = useState<string | null>(null);
  const [previewPrompt, setPreviewPrompt] = useState<string | null>(null);

  const runAction = async (mode: "hint" | "explain" | "harder_questions", openWeb: boolean) => {
    setBusyMode(mode);
    try {
      const res = await api.generateGeminiPrompt({
        kind: "question",
        question_id: questionId,
        mode,
        user_answer: userAnswer,
      });
      if (openWeb) {
        const launch = await sendPromptToGeminiWeb(res.prompt, { questionId, mode });
        onNotify(
          launch.via === "extension"
            ? "Prompt sent straight into Gemini Web."
            : "Prompt copied & Gemini Web opened — paste with Cmd+V."
        );
      } else {
        setPreviewPrompt(res.prompt);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to generate prompt");
    } finally {
      setBusyMode(null);
    }
  };

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
      <span style={{ fontSize: "0.8rem", fontWeight: 650, color: "var(--gemini-accent)", display: "inline-flex", alignItems: "center", gap: "4px" }}>
        <Sparkles size={14} /> AI Coach:
      </span>
      {onOpenByok && (
        <button type="button" className="btn btn-sm btn-primary" onClick={() => onOpenByok("variant")}>
          Generate Similar Question
        </button>
      )}
      <button type="button" className="btn btn-sm btn-ai" disabled={busyMode !== null} onClick={() => void runAction("hint", true)}>
        Hint (No Answer)
      </button>
      <button type="button" className="btn btn-sm btn-ai" disabled={busyMode !== null} onClick={() => void runAction("explain", true)}>
        Explain Why I Missed It
      </button>
      <button type="button" className="btn btn-sm btn-ai" disabled={busyMode !== null} onClick={() => void runAction("harder_questions", true)}>
        Make 3 Harder Questions
      </button>
      <button type="button" className="btn btn-sm" disabled={busyMode !== null} onClick={() => void runAction("explain", false)}>
        <Copy size={13} /> Copy Prompt
      </button>

      <ModalDialog open={previewPrompt !== null} onClose={() => setPreviewPrompt(null)} title="AI Prompt Preview (Gemini / ChatGPT / Claude)">
        <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-secondary)" }}>
          Paste this into any chat on <strong>gemini.google.com</strong>, <strong>claude.ai</strong>, or <strong>chatgpt.com</strong>.
        </p>
        <textarea className="textarea" rows={12} readOnly value={previewPrompt || ""} style={{ fontFamily: "monospace", fontSize: "0.81rem" }} />
        <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
          <button
            type="button"
            className="btn"
            onClick={async () => {
              if (!previewPrompt) return;
              await navigator.clipboard.writeText(previewPrompt);
              onNotify("Copied prompt to clipboard.");
            }}
          >
            <Copy size={14} /> Copy Prompt
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={async () => {
              if (!previewPrompt) return;
              await sendPromptToGeminiWeb(previewPrompt, { questionId });
              onNotify("Opened Gemini Web with prompt copied.");
            }}
          >
            <Sparkles size={14} /> Open Gemini Web
          </button>
        </div>
      </ModalDialog>
    </div>
  );
}
