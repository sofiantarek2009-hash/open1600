import { BookOpen, Calculator, Check, ChevronDown, ChevronUp, Copy, Eye, Lightbulb, Sparkles, Timer, Wand2 } from "lucide-react";
import { useState } from "react";
import { buildRichExplanation } from "../lib/explanationEnricher";
import { resolveMediaSrc } from "../lib/mediaUrl";
import type { ArchetypeDef, DesmosTrick, Question } from "../types";
import { MathText } from "./MathText";
import { PdfCropCanvas } from "./PdfCropCanvas";

interface ComprehensiveExplanationProps {
  question: Question;
  archetypes: ArchetypeDef[];
  desmosTricks: DesmosTrick[];
  isCorrect?: boolean;
  clearedFromWrongPool?: boolean;
  timeSpentSec?: number;
  acceptedAnswers?: string[];
  correctAnswerOverride?: string;
  rationaleOverride?: string;
  trapAnalysisOverride?: Record<string, string>;
  desmosTipOverride?: string;
  desmosExpressionsOverride?: string[];
  ruleTagOverride?: string;
  compact?: boolean;
  onOpenDesmos?: (expressions?: string[]) => void;
  onAskAi?: () => void;
  onDrillSimilar?: (q: Question, count?: number) => void;
  onOpenTricksGuide?: () => void;
}

export function ComprehensiveExplanation({
  question,
  archetypes,
  desmosTricks,
  isCorrect,
  clearedFromWrongPool,
  timeSpentSec,
  acceptedAnswers,
  correctAnswerOverride,
  rationaleOverride,
  trapAnalysisOverride,
  desmosTipOverride,
  desmosExpressionsOverride,
  ruleTagOverride,
  compact = false,
  onOpenDesmos,
  onAskAi,
  onDrillSimilar,
  onOpenTricksGuide,
}: ComprehensiveExplanationProps) {
  const effectiveQ: Question = {
    ...question,
    correct_answer: correctAnswerOverride ?? question.correct_answer,
    accepted_answers: acceptedAnswers ?? question.accepted_answers,
    rationale: rationaleOverride ?? question.rationale,
    trap_analysis:
      trapAnalysisOverride && Object.keys(trapAnalysisOverride).length > 0
        ? trapAnalysisOverride
        : question.trap_analysis,
    desmos_tip: desmosTipOverride || question.desmos_tip,
    desmos_expressions:
      desmosExpressionsOverride && desmosExpressionsOverride.length > 0
        ? desmosExpressionsOverride
        : question.desmos_expressions,
    rule_tag: ruleTagOverride || question.rule_tag,
  };

  const rich = buildRichExplanation(effectiveQ, archetypes, desmosTricks, timeSpentSec);
  const hasPdfRat = Boolean(question.pdf_ref && question.pdf_ref.rationale_spans.length > 0);
  const [showPdfRat, setShowPdfRat] = useState(
    Boolean(!compact && hasPdfRat && (question.pdf_ref?.has_vector_math || question.has_visual))
  );
  const [showTraps, setShowTraps] = useState(false);
  const [showGeneralDropdown, setShowGeneralDropdown] = useState(false);
  const [copiedExpr, setCopiedExpr] = useState<string | null>(null);

  const copyExpr = async (expr: string) => {
    try {
      await navigator.clipboard.writeText(expr);
      setCopiedExpr(expr);
      setTimeout(() => setCopiedExpr(null), 1300);
    } catch {
      // ignore
    }
  };

  const sprExtras =
    effectiveQ.question_type === "spr" && effectiveQ.accepted_answers.length > 1
      ? effectiveQ.accepted_answers.join(" or ")
      : "";

  const distractorEntries = Object.entries(rich.parsed.choiceBreakdowns).sort((a, b) =>
    a[0].localeCompare(b[0])
  );

  return (
    <div
      className="card"
      style={{
        borderColor:
          isCorrect === undefined
            ? "var(--border-strong)"
            : isCorrect
            ? "var(--success)"
            : "var(--danger)",
        background:
          isCorrect === undefined
            ? "var(--bg-subtle)"
            : isCorrect
            ? "var(--success-bg)"
            : "var(--danger-bg)",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
      }}
    >
      {/* Header Banner */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <strong style={{ fontSize: "0.96rem" }}>
            {isCorrect === undefined
              ? `Official Answer: ${effectiveQ.correct_answer || "See Rationale"}`
              : isCorrect
              ? `Correct (${effectiveQ.correct_answer || "Confirmed"})`
              : `Incorrect — Correct Answer: ${effectiveQ.correct_answer || "See Official Rationale"}`}
          </strong>
          {clearedFromWrongPool && (
            <span className="pill pill-easy">Cleared from Wrong Pool</span>
          )}
          {sprExtras && (
            <span className="pill" style={{ fontSize: "0.75rem" }}>
              Accepted: {sprExtras}
            </span>
          )}
          {effectiveQ.rule_tag && <span className="pill">{effectiveQ.rule_tag}</span>}
        </div>

        <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
          {timeSpentSec !== undefined && timeSpentSec > 0 && (
            <span className="pill tabular" style={{ fontSize: "0.74rem" }}>
              <Timer size={12} /> {rich.pacingNote}
            </span>
          )}
          {hasPdfRat && (
            <button type="button" className="btn btn-sm" onClick={() => setShowPdfRat((v) => !v)}>
              <Eye size={12} /> {showPdfRat ? "Hide Original PDF Solution" : "Show Original PDF Solution"}
            </button>
          )}
          {onDrillSimilar && (
            <button type="button" className="btn btn-sm btn-primary" onClick={() => onDrillSimilar(effectiveQ, 5)}>
              <Wand2 size={12} /> Generate 5 Similar
            </button>
          )}
          {onAskAi && (
            <button type="button" className="btn btn-sm btn-ai" onClick={onAskAi}>
              <Sparkles size={12} /> Ask AI Tutor
            </button>
          )}
        </div>
      </div>

      {/* Original Official PDF Rationale Render (keeps vector math fractions/radicals 100% legible) */}
      {hasPdfRat && showPdfRat && question.pdf_ref && (
        <PdfCropCanvas
          pdfKey={question.pdf_ref.pdf_key}
          spans={question.pdf_ref.rationale_spans}
          caption="Official College Board PDF Solution"
        />
      )}

      {question.rationale_image_path && (
        <div
          className="card"
          style={{
            padding: "12px 14px",
            background: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div style={{ fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color: "var(--text-secondary)", marginBottom: "8px" }}>
            Official College Board Step-by-Step Solution
          </div>
          <div
            style={{
              background: "#ffffff",
              padding: "10px",
              borderRadius: "8px",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <img
              src={resolveMediaSrc(question.rationale_image_path)}
              alt={`Rationale graphic for ${question.id}`}
              style={{ maxWidth: "100%", display: "block" }}
            />
          </div>
        </div>
      )}

      {/* Step-by-Step Explanation (suppressed on Math CB items where crisp _r.webp preserves every equation) */}
      {rich.parsed.correctExplanation && !(question.section === "math" && Boolean(question.rationale_image_path)) && (
        <div
          className="card"
          style={{
            padding: "12px 14px",
            background: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
            lineHeight: 1.6,
          }}
        >
          <div style={{ fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color: "var(--text-secondary)", marginBottom: "6px" }}>
            Step-by-Step Solution
          </div>
          <MathText text={rich.parsed.correctExplanation} />

          {rich.parsed.alternateApproach && (
            <div
              style={{
                marginTop: "10px",
                padding: "9px 11px",
                borderRadius: "var(--radius-sm)",
                background: "var(--cb-blue-soft)",
                fontSize: "0.86rem",
              }}
            >
              <strong style={{ color: "var(--brand-primary)" }}>Alternate Approach: </strong>
              <MathText text={rich.parsed.alternateApproach} />
            </div>
          )}
        </div>
      )}

      {/* Why Every Other Choice Is Wrong (Collapsible to avoid clutter) */}
      {distractorEntries.length > 0 && !(question.section === "math" && Boolean(question.rationale_image_path)) && (
        <div
          className="card"
          style={{
            padding: "10px 14px",
            background: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <button
            type="button"
            onClick={() => setShowTraps((v) => !v)}
            aria-expanded={showTraps}
            style={{
              width: "100%",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              background: "transparent",
              border: 0,
              padding: 0,
              cursor: "pointer",
              color: "var(--text-primary)",
            }}
          >
            <span style={{ fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color: "var(--text-secondary)" }}>
              Why Other Choices Are Wrong ({distractorEntries.length})
            </span>
            {showTraps ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
          {showTraps && (
            <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "0.86rem", marginTop: "8px" }}>
              {distractorEntries.map(([lbl, why]) => (
                <div key={lbl} style={{ paddingLeft: "10px", borderLeft: "2px solid var(--border-strong)" }}>
                  <MathText text={`**${lbl}:** ${why}`} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Desmos Quick Expressions */}
      {question.section === "math" && (rich.desmosTip || rich.desmosExpressions.length > 0) && (
        <div
          className="card"
          style={{
            padding: "12px 14px",
            background: "var(--bg-surface)",
            borderColor: "var(--brand-primary)",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <strong style={{ fontSize: "0.88rem", color: "var(--brand-primary)", display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <Calculator size={14} /> Desmos Shortcut
            </strong>
            {onOpenDesmos && (
              <button type="button" className="btn btn-sm btn-primary" onClick={() => onOpenDesmos(rich.desmosExpressions)}>
                <Calculator size={12} /> Open Split-Screen Desmos
              </button>
            )}
          </div>
          {rich.desmosTip && <MathText text={rich.desmosTip} />}
          {rich.desmosExpressions.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {rich.desmosExpressions.map((expr, idx) => (
                <button
                  key={`${expr}-${idx}`}
                  type="button"
                  className="btn btn-sm"
                  style={{ fontFamily: "monospace", fontSize: "0.76rem" }}
                  onClick={() => void copyExpr(expr)}
                >
                  {copiedExpr === expr ? <Check size={12} /> : <Copy size={12} />} {copiedExpr === expr ? "Copied!" : expr}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Expandable Dropdown: How to Generally Solve Similar Questions, Tricks & Rules */}
      {(rich.conceptRule || rich.archetype) && (
        <div
          className="card"
          style={{
            padding: "11px 14px",
            background: "var(--bg-surface)",
            borderColor: isCorrect === false ? "var(--brand-primary)" : "var(--border-subtle)",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          <button
            type="button"
            onClick={() => setShowGeneralDropdown((v) => !v)}
            aria-expanded={showGeneralDropdown}
            style={{
              width: "100%",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "8px",
              background: "transparent",
              border: 0,
              padding: 0,
              cursor: "pointer",
              textAlign: "left",
              color: "var(--text-primary)",
            }}
          >
            <span style={{ fontWeight: 720, fontSize: "0.9rem", display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <BookOpen size={15} color="var(--brand-primary)" />
              How to Generally Solve Similar Questions, Tricks &amp; Rules
            </span>
            <span className="pill" style={{ fontSize: "0.74rem", display: "inline-flex", alignItems: "center", gap: "4px" }}>
              {rich.archetype?.code || "Rule"} {showGeneralDropdown ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </span>
          </button>

          {showGeneralDropdown && (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", paddingTop: "8px", borderTop: "1px solid var(--border-subtle)", fontSize: "0.87rem", lineHeight: 1.6 }}>
              {rich.conceptRule ? (
                <>
                  <div>
                    <strong>Rule ({rich.conceptRule.ruleTitle}):</strong> {rich.conceptRule.whenAndHow}
                  </div>
                  <div>
                    <strong>General Step-by-Step Playbook:</strong>
                    <ol style={{ margin: "4px 0 0", paddingLeft: "20px", display: "flex", flexDirection: "column", gap: "4px" }}>
                      {rich.conceptRule.solveBlueprint.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  </div>
                  {rich.conceptRule.desmosReadGuide && (
                    <div
                      style={{
                        padding: "9px 11px",
                        borderRadius: "var(--radius-sm)",
                        background: "var(--cb-blue-soft)",
                        fontSize: "0.85rem",
                      }}
                    >
                      <strong style={{ color: "var(--brand-primary)" }}>Which Number Is the Answer in Desmos? </strong>
                      {rich.conceptRule.desmosReadGuide}
                    </div>
                  )}
                </>
              ) : rich.archetype ? (
                <>
                  <div>
                    <strong>How to spot:</strong> <MathText text={rich.archetype.how_to_spot} />
                  </div>
                  <div>
                    <strong>Fastest method:</strong> <MathText text={rich.archetype.method} />
                  </div>
                </>
              ) : null}

              {rich.archetype?.main_trap && (
                <div style={{ display: "flex", alignItems: "flex-start", gap: "6px", color: "var(--warning)" }}>
                  <Lightbulb size={15} style={{ flexShrink: 0, marginTop: "2px" }} />
                  <div>
                    <strong>Top Trap to Avoid:</strong> <MathText text={rich.archetype.main_trap} />
                  </div>
                </div>
              )}

              {(onDrillSimilar || onOpenTricksGuide) && (
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", paddingTop: "4px" }}>
                  {onDrillSimilar && (
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => onDrillSimilar(effectiveQ, 5)}>
                      <Wand2 size={13} /> Generate &amp; Drill 5 Similar Questions
                    </button>
                  )}
                  {onOpenTricksGuide && (
                    <button type="button" className="btn btn-sm" onClick={onOpenTricksGuide}>
                      <BookOpen size={13} /> Open Full Tricks &amp; Desmos Guide
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
