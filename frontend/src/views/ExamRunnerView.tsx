import {
  Bookmark,
  BookOpen,
  Calculator,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eraser,
  Eye,
  EyeOff,
  Filter,
  Flag,
  Grid,
  Heart,
  Highlighter,
  Maximize2,
  Minimize2,
  NotebookPen,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Wand2,
  XCircle,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api";
import { AiTutorDrawer } from "../components/AiTutorDrawer";
import { ComprehensiveExplanation } from "../components/ComprehensiveExplanation";
import { DesmosDrawer } from "../components/DesmosDrawer";
import { GeminiActionMenu } from "../components/GeminiActionMenu";
import { MathText } from "../components/MathText";
import { ModalDialog } from "../components/ModalDialog";
import { OfficialFormulaSheet } from "../components/OfficialFormulaSheet";
import { PdfCropCanvas } from "../components/PdfCropCanvas";
import { notifyExtensionActiveQuestion, sendPromptToGeminiWeb } from "../lib/geminiBridge";
import { resolveMediaSrc } from "../lib/mediaUrl";
import type { ActiveSession, ArchetypeDef, ConfidenceRating, DashboardData, DesmosTrick, DomainMastery, Question, SolveMethod } from "../types";

interface ExamRunnerViewProps {
  session: ActiveSession;
  dashboard?: DashboardData;
  archetypes?: ArchetypeDef[];
  desmosTricks?: DesmosTrick[];
  domains?: DomainMastery[];
  focusMode: boolean;
  includeNonOfficial?: boolean;
  onToggleNonOfficial?: (enabled: boolean) => Promise<void>;
  onToggleFocusMode: () => void;
  onSessionUpdate: (s: ActiveSession) => void;
  onSwitchFilter?: (opts: Record<string, unknown>) => void;
  onDrillSimilar?: (q: Question, count?: number) => void;
  onOpenTricksGuide?: () => void;
  onComplete: () => void;
  onExit: () => void;
  onNotify: (msg: string) => void;
}

const DESMOS_PREF_KEY = "open1600_desmos_prefs";

function loadDesmosPrefs(): { open: boolean; layout: "split" | "floating"; width: number } {
  try {
    const raw = sessionStorage.getItem(DESMOS_PREF_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { open?: boolean; layout?: string; width?: number };
      return {
        open: Boolean(parsed.open),
        layout: parsed.layout === "floating" ? "floating" : "split",
        width: typeof parsed.width === "number" ? Math.min(72, Math.max(30, parsed.width)) : 48,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { open: false, layout: "split", width: 48 };
}

const MISTAKE_REASONS = [
  ["careless", "Careless / Misread"],
  ["concept_gap", "Concept / Formula Gap"],
  ["missed_desmos", "Missed Desmos Trick"],
  ["time_pressure", "Running Out of Time"],
  ["trap_choice", "Fell for Distractor Choice"],
] as const;

const TIMED_MODES = new Set(["exam", "adaptive_mock", "module_1", "module_2_hard", "module_2_easy"]);

export function ExamRunnerView({
  session,
  dashboard,
  archetypes = [],
  desmosTricks = [],
  domains = [],
  focusMode,
  includeNonOfficial = false,
  onToggleNonOfficial,
  onToggleFocusMode,
  onSessionUpdate,
  onSwitchFilter,
  onDrillSimilar,
  onOpenTricksGuide,
  onComplete,
  onExit,
  onNotify,
}: ExamRunnerViewProps) {
  const initialDesmos = loadDesmosPrefs();
  const splitWorkspaceRef = useRef<HTMLDivElement | null>(null);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [breakSecondsLeft, setBreakSecondsLeft] = useState<number | null>(null);
  const [queue, setQueue] = useState<Question[]>(session.questions || []);
  const [idx, setIdx] = useState(0);
  const [draftAnswer, setDraftAnswer] = useState("");
  const [confidence, setConfidence] = useState<ConfidenceRating | undefined>(undefined);
  const [solveMethod, setSolveMethod] = useState<SolveMethod | undefined>(undefined);
  const [eliminated, setEliminated] = useState<string[]>([]);
  const [flagged, setFlagged] = useState(false);

  const [showDesmos, setShowDesmos] = useState(initialDesmos.open);
  const [desmosLayout, setDesmosLayout] = useState<"split" | "floating">(initialDesmos.layout);
  const [splitWidthPct, setSplitWidthPct] = useState(initialDesmos.width);
  const [showFilters, setShowFilters] = useState(false);
  const [filterDifficulty, setFilterDifficulty] = useState<string>(
    session.config?.filter_snapshot?.difficulties?.[0] || ""
  );
  const [filterSection, setFilterSection] = useState<string>(
    session.config?.filter_snapshot?.section || session.config?.section || ""
  );
  const [filterDomain, setFilterDomain] = useState<string>(
    session.config?.filter_snapshot?.domain_ids?.[0] || ""
  );
  const [filterArchetype, setFilterArchetype] = useState<string>(
    session.config?.filter_snapshot?.archetype_codes?.[0] || ""
  );
  const [filterPool, setFilterPool] = useState<"smart" | "wrong" | "cb_only" | "unseen" | "all_non_official">(
    session.config?.filter_snapshot?.only_missed
      ? "wrong"
      : session.config?.filter_snapshot?.official_cb_only
        ? "cb_only"
        : session.config?.filter_snapshot?.only_unseen
          ? "unseen"
          : "smart"
  );
  const [customDesmosExprs, setCustomDesmosExprs] = useState<string[] | null>(null);
  const [showAiDrawer, setShowAiDrawer] = useState(false);
  const [aiDrawerMode, setAiDrawerMode] = useState<"hint" | "explain" | "variant">("hint");
  const [showScratchpad, setShowScratchpad] = useState(false);
  const [scratchText, setScratchText] = useState("");
  const [showRefSheet, setShowRefSheet] = useState(false);
  const [showNavigator, setShowNavigator] = useState(false);
  const [showTimer, setShowTimer] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [questionSec, setQuestionSec] = useState(0);
  const [streak, setStreak] = useState(0);
  const [livesLeft, setLivesLeft] = useState<number | null>(session.config?.survival_lives ?? null);
  const [requeuedIds, setRequeuedIds] = useState<Record<string, boolean>>({});
  const [highlightsByQ, setHighlightsByQ] = useState<Record<string, string[]>>({});
  const [showPdfCrop, setShowPdfCrop] = useState(false);
  const [showRwTextFallback, setShowRwTextFallback] = useState(false);
  const [showSelfGradeSolution, setShowSelfGradeSolution] = useState(false);
  const [notesDraft, setNotesDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMap, setFeedbackMap] = useState<
    Record<
      string,
      {
        is_correct: boolean;
        correct_answer: string;
        accepted_answers: string[];
        rationale: string;
        trap_analysis: Record<string, string>;
        desmos_tip: string;
        desmos_expressions: string[];
        rule_tag: string;
        cleared_from_wrong_pool?: boolean;
      }
    >
  >({});

  useEffect(() => {
    try {
      sessionStorage.setItem(
        DESMOS_PREF_KEY,
        JSON.stringify({ open: showDesmos, layout: desmosLayout, width: splitWidthPct })
      );
    } catch {
      // ignore storage errors
    }
  }, [showDesmos, desmosLayout, splitWidthPct]);

  useEffect(() => {
    setQueue(session.questions || []);
    setIdx(0);
    setLivesLeft(session.config?.survival_lives ?? null);
    setFilterDifficulty(session.config?.filter_snapshot?.difficulties?.[0] || "");
    setFilterSection(session.config?.filter_snapshot?.section || session.config?.section || "");
    setFilterDomain(session.config?.filter_snapshot?.domain_ids?.[0] || "");
    setFilterArchetype(session.config?.filter_snapshot?.archetype_codes?.[0] || "");
    setFilterPool(
      session.config?.filter_snapshot?.only_missed
        ? "wrong"
        : session.config?.filter_snapshot?.official_cb_only
          ? "cb_only"
          : session.config?.filter_snapshot?.only_unseen
            ? "unseen"
            : "smart"
    );
  }, [session.id, session.questions, session.config]);

  const q: Question | undefined = queue[idx];
  const isCompleted = session.status === "completed";
  const isTimedExam = TIMED_MODES.has(session.mode);
  const isPractice = !isTimedExam;

  const stageName = session.config?.stage || "single";
  const stageQuestionIds =
    session.mode === "adaptive_mock" && session.config?.stages?.[stageName]
      ? new Set(session.config.stages[stageName])
      : null;

  useEffect(() => {
    if (!q) return;
    notifyExtensionActiveQuestion(q.id);
    const existing = session.attempts[q.id];
    setDraftAnswer(existing?.user_answer || "");
    setConfidence(existing?.confidence);
    setSolveMethod(existing?.solve_method);
    setEliminated(existing?.eliminated || []);
    setFlagged(existing?.flagged || false);
    setShowPdfCrop(
      Boolean(
        (q.has_visual && q.image_path) ||
          (q.pdf_ref && q.pdf_ref.stem_spans.length > 0 && (q.pdf_ref.has_vector_math || q.has_visual))
      )
    );
    setShowRwTextFallback(false);
    setCustomDesmosExprs(null);
    setShowSelfGradeSolution(false);
    setNotesDraft(q.user_notes || "");
    setQuestionSec(0);
  }, [q?.id, idx, session.id]);

  useEffect(() => {
    if (!isDraggingSplit) return;
    const onMove = (e: PointerEvent) => {
      const rect = splitWorkspaceRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      const rightPct = ((rect.right - e.clientX) / rect.width) * 100;
      const clamped = Math.round(Math.min(70, Math.max(30, rightPct)));
      setSplitWidthPct(clamped);
    };
    const onUp = () => setIsDraggingSplit(false);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [isDraggingSplit]);

  useEffect(() => {
    if (isCompleted || breakSecondsLeft !== null) return;
    const t = setInterval(() => {
      setElapsedSec((s) => s + 1);
      setQuestionSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [isCompleted, breakSecondsLeft]);

  const timeLimit = session.config?.time_limit_sec;
  const remainingSec = timeLimit ? Math.max(0, timeLimit - elapsedSec) : null;
  const baseTargetSec = q?.section === "reading_writing" ? 71 : 95;
  const pressure = session.config?.time_pressure || 1.0;
  const targetPerQSec = Math.round(baseTargetSec * pressure);
  const twoPassThreshold = q?.section === "reading_writing" ? 75 : 100;

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const currentFeedback =
    q &&
    (feedbackMap[q.id] ||
      (isCompleted
        ? {
            is_correct: Boolean(session.attempts[q.id]?.is_correct),
            correct_answer: q.correct_answer,
            accepted_answers: q.accepted_answers,
            rationale: q.rationale,
            trap_analysis: q.trap_analysis,
            desmos_tip: q.desmos_tip,
            desmos_expressions: q.desmos_expressions,
            rule_tag: q.rule_tag,
            cleared_from_wrong_pool: false,
          }
        : null));

  const persistAttempt = useCallback(
    async (
      ansOverride?: string,
      flagOverride?: boolean,
      elimOverride?: string[],
      selfGradedCorrect?: boolean
    ) => {
      if (!q) return;
      const ans = ansOverride !== undefined ? ansOverride : draftAnswer;
      const flg = flagOverride !== undefined ? flagOverride : flagged;
      const elms = elimOverride !== undefined ? elimOverride : eliminated;
      const timeSpent = Math.max(1, questionSec);
      const chosenMethod: SolveMethod = solveMethod || (q.section === "reading_writing" ? "reading" : showDesmos ? "desmos" : "algebra");

      setSubmitting(true);
      try {
        const res = await api.submitAnswer(session.id, {
          question_id: q.id,
          user_answer: ans,
          time_spent_sec: timeSpent,
          eliminated: elms,
          flagged: flg,
          confidence,
          solve_method: chosenMethod,
          ...(typeof selfGradedCorrect === "boolean" ? { self_graded_correct: selfGradedCorrect } : {}),
        });

        const updatedAttempts = {
          ...session.attempts,
          [q.id]: {
            id: session.attempts[q.id]?.id || Date.now(),
            session_id: session.id,
            question_id: q.id,
            user_answer: ans,
            is_correct: Boolean(res.is_correct),
            time_spent_sec: timeSpent,
            eliminated: elms,
            flagged: flg,
            mistake_reason: session.attempts[q.id]?.mistake_reason || "",
            confidence,
            solve_method: chosenMethod,
          },
        };
        onSessionUpdate({ ...session, attempts: updatedAttempts });
        if (ans.trim() || typeof selfGradedCorrect === "boolean") {
          onComplete();
        }

        if (isPractice && res.correct_answer !== undefined) {
          const isOk = Boolean(res.is_correct);
          const clearedWrong = Boolean(res.cleared_from_wrong_pool);
          setFeedbackMap((prev) => ({
            ...prev,
            [q.id]: {
              is_correct: isOk,
              correct_answer: res.correct_answer || "",
              accepted_answers: res.accepted_answers || [],
              rationale: res.rationale || "",
              trap_analysis: res.trap_analysis || {},
              desmos_tip: res.desmos_tip || "",
              desmos_expressions: res.desmos_expressions || [],
              rule_tag: res.rule_tag || "",
              cleared_from_wrong_pool: clearedWrong,
            },
          }));
          if (clearedWrong) {
            onNotify("Got it right — removed from your active Wrong Pool!");
          }

          if (ans.trim() || typeof selfGradedCorrect === "boolean") {
            if (isOk) {
              setStreak((s) => s + 1);
            } else {
              setStreak(0);
              if (livesLeft !== null) {
                const nextLives = Math.max(0, livesLeft - 1);
                setLivesLeft(nextLives);
                if (nextLives === 0) {
                  const finished = await api.completeSession(session.id, elapsedSec);
                  onSessionUpdate(finished);
                  onComplete();
                  onNotify("Out of lives in Survival Gauntlet — session scored.");
                  return;
                }
              }
              if (session.mode === "rapid_drill" && !requeuedIds[q.id]) {
                setRequeuedIds((prev) => ({ ...prev, [q.id]: true }));
                setQueue((prev) => [...prev, q]);
                onNotify("Missed — added one retry copy at the end of this Rapid Drill.");
              }
            }
          }
        }
      } catch (err) {
        onNotify(err instanceof Error ? err.message : "Failed to save answer");
      } finally {
        setSubmitting(false);
      }
    },
    [q, draftAnswer, flagged, eliminated, questionSec, solveMethod, showDesmos, session, confidence, onSessionUpdate, isPractice, livesLeft, elapsedSec, onComplete, requeuedIds, onNotify]
  );

  const selectChoice = useCallback(
    (lbl: string) => {
      if (isCompleted || eliminated.includes(lbl)) return;
      setDraftAnswer(lbl);
      if (!isPractice) {
        void persistAttempt(lbl);
      }
    },
    [isCompleted, eliminated, isPractice, persistAttempt]
  );

  const toggleEliminate = (lbl: string) => {
    if (isCompleted) return;
    const next = eliminated.includes(lbl) ? eliminated.filter((x) => x !== lbl) : [...eliminated, lbl];
    setEliminated(next);
    if (draftAnswer === lbl) setDraftAnswer("");
    if (!isPractice) {
      void persistAttempt(draftAnswer === lbl ? "" : draftAnswer, flagged, next);
    }
  };

  const toggleFlag = useCallback(() => {
    const next = !flagged;
    setFlagged(next);
    void persistAttempt(draftAnswer, next, eliminated);
  }, [flagged, persistAttempt, draftAnswer, eliminated]);

  const toggleBookmark = async () => {
    if (!q) return;
    try {
      const updated = await api.patchQuestion(q.id, { bookmarked: !q.bookmarked });
      onSessionUpdate({
        ...session,
        questions: session.questions.map((item) => (item.id === q.id ? updated : item)),
      });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to update bookmark");
    }
  };

  const saveNotes = async () => {
    if (!q) return;
    try {
      const updated = await api.patchQuestion(q.id, { user_notes: notesDraft });
      onSessionUpdate({
        ...session,
        questions: session.questions.map((item) => (item.id === q.id ? updated : item)),
      });
      onNotify("Saved note.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to save note");
    }
  };

  const tagMistakeReason = async (reason: string) => {
    if (!q) return;
    try {
      await api.reviewMistake(q.id, { mistake_reason: reason });
      onNotify(`Saved mistake cause: ${reason}`);
    } catch {
      onNotify("Submit an answer first before tagging.");
    }
  };

  const proceedToNextAdaptiveModule = useCallback(async () => {
    setBreakSecondsLeft(null);
    try {
      const nextSess = await api.advanceModule(session.id);
      onSessionUpdate(nextSess);
      if (nextSess.routing_message) onNotify(nextSess.routing_message);
      setElapsedSec(0);
      setIdx(queue.length);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to advance module");
    }
  }, [session.id, queue.length, onSessionUpdate, onNotify]);

  useEffect(() => {
    if (breakSecondsLeft === null) return;
    if (breakSecondsLeft <= 0) {
      void proceedToNextAdaptiveModule();
      return;
    }
    const timer = setTimeout(() => setBreakSecondsLeft((s) => (s !== null ? s - 1 : null)), 1000);
    return () => clearTimeout(timer);
  }, [breakSecondsLeft, proceedToNextAdaptiveModule]);

  const handleNextOrModule = useCallback(async () => {
    if (!q) return;
    if (!isCompleted && draftAnswer && !session.attempts[q.id]?.user_answer) {
      await persistAttempt();
    }

    if (idx < queue.length - 1) {
      setIdx(idx + 1);
      return;
    }

    const isFinalAdaptiveStage =
      stageName === "math_m2" || (session.config?.adaptive_scope === "rw" && stageName === "rw_m2");
    if (session.mode === "adaptive_mock" && !isFinalAdaptiveStage) {
      if (stageName === "rw_m2" && session.config?.adaptive_scope !== "rw") {
        setBreakSecondsLeft(600);
        return;
      }
      await proceedToNextAdaptiveModule();
      return;
    }

    try {
      const finished = await api.completeSession(session.id, elapsedSec);
      onSessionUpdate(finished);
      onComplete();
      onNotify("Session completed and scored.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to finish session");
    }
  }, [q, isCompleted, draftAnswer, session, persistAttempt, idx, queue.length, stageName, proceedToNextAdaptiveModule, onSessionUpdate, onNotify, elapsedSec, onComplete]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!q || showNavigator || showRefSheet || showAiDrawer) return;
      const target = e.target as HTMLElement | null;
      const inTextInput =
        target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT");

      if (e.key === "Enter" && !e.shiftKey) {
        if (!isCompleted && draftAnswer.trim()) {
          e.preventDefault();
          void persistAttempt();
        }
        return;
      }

      if (inTextInput) return;

      const keyUpper = e.key.toUpperCase();
      if (q.question_type === "mcq" && ["A", "B", "C", "D"].includes(keyUpper)) {
        if (q.choices.some((c) => c.label === keyUpper)) {
          e.preventDefault();
          selectChoice(keyUpper);
        }
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setIdx((i) => Math.max(0, i - 1));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        void handleNextOrModule();
      } else if (keyUpper === "F") {
        e.preventDefault();
        toggleFlag();
      } else if (keyUpper === "D") {
        e.preventDefault();
        setShowDesmos((v) => !v);
      } else if (keyUpper === "R") {
        e.preventDefault();
        setShowRefSheet((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [q, showNavigator, showRefSheet, showAiDrawer, isCompleted, draftAnswer, persistAttempt, selectChoice, handleNextOrModule, toggleFlag]);

  const highlightSelection = () => {
    if (!q) return;
    const sel = window.getSelection()?.toString().trim() || "";
    if (sel.length < 2) {
      onNotify("Select text inside the passage first, then click Highlight Selection.");
      return;
    }
    setHighlightsByQ((prev) => {
      const curr = prev[q.id] || [];
      if (curr.includes(sel)) return prev;
      return { ...prev, [q.id]: [...curr, sel] };
    });
    window.getSelection()?.removeAllRanges();
  };

  const clearHighlights = () => {
    if (!q) return;
    setHighlightsByQ((prev) => ({ ...prev, [q.id]: [] }));
  };

  const launchDebrief = async () => {
    try {
      const res = await api.generateGeminiPrompt({ kind: "session_debrief", session_id: session.id });
      const launch = await sendPromptToGeminiWeb(res.prompt, { mode: "session_debrief" });
      onNotify(
        launch.via === "extension" ? "Session debrief sent into Gemini Web." : "Debrief prompt copied & Gemini Web opened."
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to generate debrief");
    }
  };

  if (!q) {
    return (
      <div className="card">
        <p>No questions loaded in this session.</p>
        <button type="button" className="btn" onClick={onExit}>
          Back to Practice &amp; Gauntlets
        </button>
      </div>
    );
  }

  const hasSplitPassage =
    q.section === "reading_writing" ||
    (Boolean(q.passage) && !(q.section === "math" && Boolean(q.image_path)));
  const currentHighlights = highlightsByQ[q.id] || [];
  const isSplitDesmosActive = showDesmos && desmosLayout === "split";
  const hasPdfStem = Boolean(q.pdf_ref && q.pdf_ref.stem_spans.length > 0);
  const hideRedundantPromptText = Boolean(
    (q.section === "math" && Boolean(q.image_path)) ||
      (showPdfCrop && hasPdfStem && q.pdf_ref?.has_vector_math)
  );
  const choicesInImage = Boolean(
    q.section === "math" && q.image_path && q.choices.length === 4
  );
  const isWrongPoolRetry = Boolean(session.config?.wrong_pool_retry_ids?.includes(q.id));
  const repeatInfo = session.config?.repeated_meta?.[q.id];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      {/* Top Runner Controls */}
      <div className="runner-bar">
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <strong style={{ fontSize: "0.92rem" }}>{session.title}</strong>
          <span className="pill pill-blue tabular">
            Q {idx + 1} / {queue.length}
          </span>
          {(session.mode === "rapid_drill" || streak > 0) && (
            <span className="pill pill-easy tabular">
              <Zap size={12} /> Streak: {streak}
            </span>
          )}
          {livesLeft !== null && (
            <span className="pill pill-hard tabular">
              <Heart size={12} /> Lives: {livesLeft}
            </span>
          )}
          <span className={`stopwatch-badge ${questionSec <= targetPerQSec ? "ok" : "slow"}`} title={`Target pace: ${targetPerQSec}s/Q`}>
            <Clock size={12} /> {questionSec}s / {targetPerQSec}s
          </span>
          {pressure < 1 && <span className="pill pill-medium">{pressure}× speed</span>}
          {session.mode === "adaptive_mock" && <span className="pill">{stageName.replace("_", " ").toUpperCase()}</span>}
          {dashboard?.honest_projection?.ready && (
            <span
              className="pill pill-blue tabular"
              title={`Live 3PL IRT Estimate: R&W ${dashboard.honest_projection.rw_est} · Math ${dashboard.honest_projection.math_est} · Range ${dashboard.honest_projection.score_low}–${dashboard.honest_projection.score_high}`}
            >
              Est. {dashboard.honest_projection.score_mid}
              {!isTimedExam && Boolean(dashboard.honest_projection.last_delta_pts) && (
                <strong
                  style={{
                    marginLeft: "4px",
                    color: (dashboard.honest_projection.last_delta_pts ?? 0) > 0 ? "var(--success)" : "var(--danger)",
                  }}
                >
                  {(dashboard.honest_projection.last_delta_pts ?? 0) > 0 ? "+" : ""}
                  {dashboard.honest_projection.last_delta_pts}
                </strong>
              )}
            </span>
          )}
          {session.config?.blueprint_summary && (
            <span
              className="pill tabular"
              style={{ fontSize: "0.72rem" }}
              title="Aligned strictly to the official Digital SAT Assessment Framework"
            >
              {session.config.blueprint_summary.official_cb_count === session.config.blueprint_summary.total ? "100% CB Blueprint" : "SAT Blueprint"}:{" "}
              {Object.entries(session.config.blueprint_summary.domain_counts)
                .map(([k, v]) => {
                  const abbr: Record<string, string> = {
                    algebra: "Alg",
                    advanced_math: "Adv",
                    problem_solving_data: "PSDA",
                    geometry_trig: "Geo",
                    craft_structure: "C&S",
                    info_ideas: "I&I",
                    standard_english: "SEC",
                    expression_ideas: "EoI",
                  };
                  return `${abbr[k] || k} ${v}`;
                })
                .join(" · ")}
              {session.config.blueprint_summary.spr_count > 0 ? ` · ${session.config.blueprint_summary.spr_count} Grid-In` : ""}
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
          {showTimer && (
            <span className="pill timer-pill" style={{ fontWeight: 700 }}>
              {remainingSec !== null ? formatClock(remainingSec) : formatClock(elapsedSec)}
            </span>
          )}
          <button type="button" className="btn btn-sm" onClick={() => setShowTimer((v) => !v)}>
            {showTimer ? <EyeOff size={13} /> : <Eye size={13} />} Timer
          </button>
          <button type="button" className={`btn btn-sm ${showDesmos ? "btn-primary" : ""}`} onClick={() => setShowDesmos((v) => !v)}>
            <Calculator size={13} /> Desmos
          </button>
          {!isTimedExam && onSwitchFilter && (
            <button type="button" className={`btn btn-sm ${showFilters ? "btn-primary" : ""}`} onClick={() => setShowFilters((v) => !v)}>
              <Filter size={13} /> Filters / Topic
            </button>
          )}
          <button type="button" className={`btn btn-sm ${showScratchpad ? "btn-primary" : ""}`} onClick={() => setShowScratchpad((v) => !v)}>
            <NotebookPen size={13} /> Scratchpad
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setShowRefSheet(true)}>
            <BookOpen size={13} /> Ref Sheet
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setShowNavigator(true)}>
            <Grid size={13} /> Navigator
          </button>
          <button type="button" className="btn btn-sm" onClick={onToggleFocusMode} title="Toggle distraction-free focus mode">
            {focusMode ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>
          <button type="button" className="btn btn-sm" onClick={onExit}>
            Exit
          </button>
        </div>
      </div>

      {/* Live In-Session Topic & Difficulty Filters */}
      {showFilters && !isTimedExam && onSwitchFilter && (
        <div className="card" style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: "10px", borderColor: "var(--brand-primary)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
            <strong style={{ fontSize: "0.86rem" }}>Switch Topic, Difficulty, or Pool Live (while solving)</strong>
            <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
              Smart Pool auto-prioritizes unseen Easy → Medium → Hard questions and weaves in unresolved Wrong Pool items.
            </span>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
              {(["", "Easy", "Medium", "Hard"] as const).map((diff) => (
                <button
                  key={diff || "all_diff"}
                  type="button"
                  className={`btn btn-sm ${filterDifficulty === diff ? "btn-primary" : ""}`}
                  onClick={() => setFilterDifficulty(diff)}
                >
                  {diff || "All Levels"}
                </button>
              ))}
            </div>

            <select
              className="select"
              style={{ maxWidth: "160px" }}
              value={filterSection}
              onChange={(e) => {
                setFilterSection(e.target.value);
                setFilterDomain("");
                setFilterArchetype("");
              }}
              aria-label="Filter section"
            >
              <option value="">All Sections</option>
              <option value="math">Math</option>
              <option value="reading_writing">Reading &amp; Writing</option>
            </select>

            <select
              className="select"
              style={{ maxWidth: "230px" }}
              value={filterDomain}
              onChange={(e) => {
                setFilterDomain(e.target.value);
                setFilterArchetype("");
              }}
              aria-label="Filter domain"
            >
              <option value="">All Domains</option>
              {domains
                .filter((d) => !filterSection || d.section === filterSection)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
            </select>

            <select
              className="select"
              style={{ maxWidth: "240px" }}
              value={filterArchetype}
              onChange={(e) => setFilterArchetype(e.target.value)}
              aria-label="Filter skill type"
            >
              <option value="">All 46 Skill Types</option>
              {archetypes
                .filter(
                  (a) =>
                    (!filterSection || a.section === filterSection) &&
                    (!filterDomain || a.domain_id === filterDomain)
                )
                .map((a) => (
                  <option key={a.code} value={a.code}>
                    {a.code} · {a.name}
                  </option>
                ))}
            </select>

            <select
              className="select"
              style={{ maxWidth: "240px" }}
              value={filterPool}
              onChange={(e) =>
                setFilterPool(e.target.value as "smart" | "wrong" | "cb_only" | "unseen" | "all_non_official")
              }
              aria-label="Filter question pool"
            >
              <option value="smart">Smart (CB + Built-In + Wrong Retries)</option>
              <option value="cb_only">Official CB Only</option>
              <option value="all_non_official">All + Non-Official Hard &amp; Generated</option>
              <option value="wrong">Wrong Pool Only</option>
              <option value="unseen">Unseen Only</option>
            </select>

            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "5px 10px",
                borderRadius: "var(--radius-sm)",
                background: filterPool === "cb_only" ? "var(--cb-blue-soft)" : "var(--bg-subtle)",
                border: `1px solid ${filterPool === "cb_only" ? "var(--brand-primary)" : "var(--border-subtle)"}`,
                fontSize: "0.8rem",
                fontWeight: 650,
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={filterPool === "cb_only"}
                onChange={(e) => setFilterPool(e.target.checked ? "cb_only" : "smart")}
              />
              Strictly Official CB Only
            </label>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={async () => {
                if (filterPool === "all_non_official" && !includeNonOfficial && onToggleNonOfficial) {
                  await onToggleNonOfficial(true);
                }
                const domainLabel = domains.find((d) => d.id === filterDomain)?.name;
                const archLabel = archetypes.find((a) => a.code === filterArchetype)?.name;
                const labelParts = [
                  filterDifficulty || "",
                  archLabel || domainLabel || (filterSection === "math" ? "Math" : filterSection === "reading_writing" ? "Reading & Writing" : "Mixed"),
                  filterPool === "wrong"
                    ? "Wrong Pool"
                    : filterPool === "cb_only"
                      ? "Official CB"
                      : filterPool === "all_non_official"
                        ? "All + Hard"
                        : filterPool === "unseen"
                          ? "Unseen"
                          : "Drill",
                ].filter(Boolean);
                onSwitchFilter({
                  mode: filterPool === "wrong" ? "mistake_review" : "practice",
                  title: labelParts.join(" · "),
                  limit: Math.max(10, session.total_questions || 15),
                  ...(filterSection ? { section: filterSection } : {}),
                  ...(filterDomain ? { domain_ids: [filterDomain] } : {}),
                  ...(filterArchetype ? { archetype_codes: [filterArchetype] } : {}),
                  ...(filterDifficulty ? { difficulties: [filterDifficulty] } : {}),
                  only_missed: filterPool === "wrong",
                  only_unseen: filterPool === "unseen",
                  official_cb_only: filterPool === "cb_only",
                  ...(filterPool === "cb_only"
                    ? { sources: ["college_board_qb", "college_board_linear"], exclude_bluebook: false }
                    : {}),
                  ...(filterPool === "all_non_official" ? { include_non_official: true } : {}),
                });
                setShowFilters(false);
              }}
            >
              <RefreshCw size={13} /> Apply Filter
            </button>
          </div>
        </div>
      )}

      {/* 2-Pass Pacing Alert */}
      {!isCompleted && questionSec > twoPassThreshold && !currentFeedback && (
        <div className="pill pill-medium" style={{ borderRadius: "var(--radius-sm)", padding: "8px 12px", justifyContent: "space-between", flexWrap: "wrap" }}>
          <span>
            <Clock size={13} style={{ verticalAlign: "middle" }} /> <strong>2-Pass Reminder:</strong> You are past {twoPassThreshold}s on this question — consider flagging it and moving forward so easier points aren&apos;t left behind.
          </span>
          <button type="button" className="btn btn-sm" onClick={() => { toggleFlag(); void handleNextOrModule(); }}>
            Flag &amp; Next →
          </button>
        </div>
      )}

      {/* Optional 10-Minute SAT Section Break Between R&W and Math */}
      {breakSecondsLeft !== null && (
        <div className="card" style={{ borderColor: "var(--brand-primary)", background: "var(--cb-blue-soft)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <span className="pill pill-blue">Optional Digital SAT Break</span>
            <h2 style={{ margin: "6px 0 4px", fontSize: "1.1rem" }}>
              R&amp;W Complete — Math Section Next ({formatClock(breakSecondsLeft)} left)
            </h2>
            <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-secondary)" }}>
              In real Bluebook tests you get a 10-minute break before Math Module 1. Rest a minute or start Math right away.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => void proceedToNextAdaptiveModule()}>
            Skip Break &amp; Start Math Module 1 →
          </button>
        </div>
      )}

      {/* Completion Summary */}
      {isCompleted && (
        <div className="card" style={{ borderColor: "var(--brand-primary)", background: "var(--cb-blue-soft)", display: "flex", flexDirection: "column", gap: "10px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <strong style={{ fontSize: "1.08rem" }}>
                Completed: {session.correct_count}/{session.total_questions} Correct
                {session.projected_total
                  ? ` · Scaled Score: ${session.projected_total}${
                      session.projected_rw && session.projected_math
                        ? ` (R&W ${session.projected_rw} | Math ${session.projected_math})`
                        : session.projected_rw
                        ? ` (R&W ${session.projected_rw})`
                        : session.projected_math
                        ? ` (Math ${session.projected_math})`
                        : ""
                    }`
                  : ""}
              </strong>
              {session.routing_message && (
                <div style={{ fontSize: "0.86rem", fontWeight: 650, color: "var(--brand-primary)", marginTop: "4px" }}>
                  {session.routing_message}
                </div>
              )}
              {session.mode === "adaptive_mock" && (
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "6px" }}>
                  {session.config.rw_m2_hard !== null && session.config.rw_m2_hard !== undefined && (
                    <span className={`pill ${session.config.rw_m2_hard ? "pill-easy" : "pill-medium"}`}>
                      R&amp;W Module 2: {session.config.rw_m2_hard ? "Hard Tier" : "Standard (Cap ~600)"}
                    </span>
                  )}
                  {session.config.math_m2_hard !== null && session.config.math_m2_hard !== undefined && (
                    <span className={`pill ${session.config.math_m2_hard ? "pill-easy" : "pill-medium"}`}>
                      Math Module 2: {session.config.math_m2_hard ? "Hard Tier" : "Standard (Cap ~600)"}
                    </span>
                  )}
                </div>
              )}
              <div style={{ fontSize: "0.83rem", color: "var(--text-secondary)", marginTop: "4px" }}>
                Missed questions are queued in Wrong Pool automatically, and timing/honest score estimates updated.
              </div>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {(() => {
                const missedQ = queue.find((item) => session.attempts[item.id] && !session.attempts[item.id].is_correct);
                return (
                  missedQ &&
                  onDrillSimilar && (
                    <button type="button" className="btn btn-primary" onClick={() => onDrillSimilar(missedQ, 5)}>
                      <Wand2 size={14} /> Drill 5 Similar on First Missed ({missedQ.archetype_code || "Topic"})
                    </button>
                  )
                );
              })()}
              <button type="button" className="btn btn-ai" onClick={() => void launchDebrief()}>
                <Sparkles size={14} /> Debrief in AI
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Scratchpad Strip */}
      {showScratchpad && (
        <div className="card" style={{ padding: "12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
            <strong style={{ fontSize: "0.83rem" }}>Quick Workpad (scratch algebra / elimination notes)</strong>
            <button type="button" className="btn btn-sm" onClick={() => setScratchText("")}>
              Clear
            </button>
          </div>
          <textarea
            className="textarea"
            rows={3}
            placeholder="Write intermediate values, formulas, or elimination notes..."
            value={scratchText}
            onChange={(e) => setScratchText(e.target.value)}
            style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "0.82rem" }}
          />
        </div>
      )}

      <div
        ref={splitWorkspaceRef}
        className={isSplitDesmosActive ? "runner-desmos-workspace" : hasSplitPassage ? "runner-split" : "runner-single"}
        style={
          isSplitDesmosActive
            ? { gridTemplateColumns: `minmax(0, ${100 - splitWidthPct}%) 10px minmax(300px, ${splitWidthPct}%)` }
            : undefined
        }
      >
        <div
          style={
            isSplitDesmosActive
              ? { display: "flex", flexDirection: "column", gap: "14px", minWidth: 0 }
              : { display: "contents" }
          }
        >
        {hasSplitPassage && (
          <section className="card" style={{ minHeight: "260px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "6px", marginBottom: "10px" }}>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Passage
              </span>
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                {q.section === "reading_writing" && q.image_path && q.passage && (
                  <button type="button" className="btn btn-sm" onClick={() => setShowRwTextFallback((v) => !v)}>
                    {showRwTextFallback ? "Show Original Figure" : "Show Selectable Text"}
                  </button>
                )}
                {Boolean(q.passage) && (!q.image_path || showRwTextFallback) && (
                  <>
                    <button type="button" className="btn btn-sm" onClick={highlightSelection}>
                      <Highlighter size={13} /> Highlight Selection
                    </button>
                    {currentHighlights.length > 0 && (
                      <button type="button" className="btn btn-sm" onClick={clearHighlights}>
                        <Eraser size={13} /> Clear ({currentHighlights.length})
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
            {q.section === "reading_writing" && q.image_path && !showRwTextFallback ? (
              <div
                style={{
                  background: "#ffffff",
                  padding: "12px",
                  borderRadius: "8px",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <img
                  src={resolveMediaSrc(q.image_path)}
                  alt={`Passage and figure for question ${q.id}`}
                  style={{ maxWidth: "100%", display: "block" }}
                />
              </div>
            ) : q.passage ? (
              <MathText text={q.passage} highlights={currentHighlights} />
            ) : (
              <p style={{ color: "var(--text-secondary)" }}>Read the question stem on the right.</p>
            )}
          </section>
        )}

        <section className="card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
              <span className="pill pill-blue">{q.domain_name}</span>
              {q.archetype_code && (
                <span className="pill">
                  {q.archetype_code} · {q.archetype_name}
                </span>
              )}
              <span className={`pill pill-${q.difficulty.toLowerCase()}`}>{q.difficulty}</span>
              {isWrongPoolRetry && (
                <span className="pill pill-medium" title="Scheduled from your active Wrong Pool — solve it correctly once to clear it">
                  <RotateCcw size={11} /> Retry from Wrong Pool
                </span>
              )}
              {!isWrongPoolRetry && repeatInfo && repeatInfo.seen_count > 0 && (
                <span
                  className="pill"
                  title={repeatInfo.last_correct ? "You previously solved this question correctly; shown again because unseen matches were exhausted" : "Repeated from earlier practice"}
                >
                  Repeated · Seen {repeatInfo.seen_count}×
                </span>
              )}
              {(q.source === "college_board_qb" || q.source === "college_board_linear") && (
                <span className="pill pill-blue">Official CB</span>
              )}
              {q.is_non_official && <span className="pill pill-non-official">Non-Official</span>}
              {q.is_bluebook_active && <span className="pill">Bluebook Item</span>}
            </div>

            <div style={{ display: "flex", gap: "6px" }}>
              <button type="button" className={`btn btn-sm ${flagged ? "btn-primary" : ""}`} onClick={toggleFlag} title="Flag (F)">
                <Flag size={13} /> {flagged ? "Flagged" : "Flag"}
              </button>
              <button type="button" className={`btn btn-sm ${q.bookmarked ? "btn-primary" : ""}`} onClick={() => void toggleBookmark()} title="Bookmark">
                <Bookmark size={13} />
              </button>
            </div>
          </div>

          {hasPdfStem && q.pdf_ref && (
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {showPdfCrop ? (
                <>
                  <PdfCropCanvas
                    pdfKey={q.pdf_ref.pdf_key}
                    spans={q.pdf_ref.stem_spans}
                    caption="Official College Board Question (equations & figures preserved)"
                  />
                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <button type="button" className="btn btn-sm" onClick={() => setShowPdfCrop(false)}>
                      Switch to Text Only
                    </button>
                  </div>
                </>
              ) : (
                <div>
                  <button type="button" className="btn btn-sm" onClick={() => setShowPdfCrop(true)}>
                    Show Original PDF View
                  </button>
                </div>
              )}
            </div>
          )}

          {q.image_path && !(hasSplitPassage && q.section === "reading_writing") && (
            <div
              style={{
                background: "#ffffff",
                padding: "12px",
                borderRadius: "8px",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <img
                src={resolveMediaSrc(q.image_path)}
                alt={`Official College Board figure and question ${q.id}`}
                style={{ maxWidth: "100%", display: "block" }}
              />
            </div>
          )}

          {!hideRedundantPromptText && (
            <div style={{ fontSize: "1rem", fontWeight: 540 }}>
              <MathText text={q.prompt} />
            </div>
          )}

          {q.question_type === "mcq" ? (
            choicesInImage ? (
              <div>
                <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: "8px" }}>
                  Select your answer matching options A–D shown above:
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "8px" }}>
                  {q.choices.map((ch) => {
                    const isSelected = draftAnswer === ch.label;
                    const isElim = eliminated.includes(ch.label);
                    let stateCls = "";
                    if (currentFeedback) {
                      if (ch.label === currentFeedback.correct_answer) stateCls = "correct";
                      else if (isSelected && !currentFeedback.is_correct) stateCls = "incorrect";
                    } else if (isSelected) {
                      stateCls = "selected";
                    }
                    return (
                      <div key={ch.label} style={{ display: "flex", alignItems: "stretch", gap: "4px" }}>
                        <button
                          type="button"
                          className={`choice-btn ${stateCls} ${isElim ? "eliminated" : ""}`}
                          disabled={isCompleted}
                          onClick={() => selectChoice(ch.label)}
                          style={{ flex: 1, justifyContent: "center", padding: "10px 8px" }}
                        >
                          <span className="choice-letter">{ch.label}</span>
                        </button>
                        {!isCompleted && (
                          <button
                            type="button"
                            className="btn btn-sm"
                            title={`Eliminate choice ${ch.label}`}
                            onClick={() => toggleEliminate(ch.label)}
                            style={{ padding: "0 7px" }}
                          >
                            <XCircle size={14} color={isElim ? "var(--danger)" : "var(--text-muted)"} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div>
                {q.choices.map((ch) => {
                  const isSelected = draftAnswer === ch.label;
                  const isElim = eliminated.includes(ch.label);
                  let stateCls = "";
                  if (currentFeedback) {
                    if (ch.label === currentFeedback.correct_answer) stateCls = "correct";
                    else if (isSelected && !currentFeedback.is_correct) stateCls = "incorrect";
                  } else if (isSelected) {
                    stateCls = "selected";
                  }
                  return (
                    <div className="choice-row" key={ch.label}>
                      <button
                        type="button"
                        className={`choice-btn ${stateCls} ${isElim ? "eliminated" : ""}`}
                        disabled={isCompleted}
                        onClick={() => selectChoice(ch.label)}
                      >
                        <span className="choice-letter">{ch.label}</span>
                        <span style={{ flex: 1 }}>
                          <MathText text={ch.text} />
                        </span>
                      </button>
                      {!isCompleted && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          title={`Eliminate choice ${ch.label}`}
                          onClick={() => toggleEliminate(ch.label)}
                          style={{ padding: "0 10px" }}
                        >
                          <XCircle size={15} color={isElim ? "var(--danger)" : "var(--text-muted)"} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <label style={{ fontSize: "0.86rem", fontWeight: 650 }}>
                Student-Produced Response (Grid-In):
                <input
                  type="text"
                  className="input"
                  style={{ maxWidth: "240px", marginTop: "6px", fontSize: "1.05rem", fontWeight: 650 }}
                  placeholder="e.g. 5/2 or 2.5"
                  disabled={isCompleted}
                  value={draftAnswer}
                  onChange={(e) => setDraftAnswer(e.target.value)}
                  onBlur={() => {
                    if (!isPractice && !isCompleted && draftAnswer.trim()) {
                      void persistAttempt(draftAnswer);
                    }
                  }}
                />
              </label>
              <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                Accepts fractions (<code>41/2</code>) and decimals (<code>20.5</code>).
              </span>
            </div>
          )}

          {/* Confidence Calibration & Solve Method Strip */}
          {!isCompleted && (
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "8px", padding: "8px 10px", background: "var(--bg-subtle)", borderRadius: "var(--radius-sm)", fontSize: "0.78rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "5px", flexWrap: "wrap" }}>
                <span style={{ fontWeight: 650, color: "var(--text-secondary)" }}>Confidence:</span>
                {(
                  [
                    ["sure", "Sure"],
                    ["fifty", "50/50"],
                    ["guess", "Guess"],
                  ] as const
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    className={`btn btn-sm ${confidence === val ? "btn-primary" : ""}`}
                    style={{ minBlockSize: "24px", padding: "2px 8px", fontSize: "0.74rem" }}
                    onClick={() => setConfidence(confidence === val ? undefined : val)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              {q.section === "math" && (
                <div style={{ display: "flex", alignItems: "center", gap: "5px", flexWrap: "wrap" }}>
                  <span style={{ fontWeight: 650, color: "var(--text-secondary)" }}>Method:</span>
                  {(
                    [
                      ["desmos", "Desmos"],
                      ["algebra", "Hand"],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      className={`btn btn-sm ${solveMethod === val ? "btn-primary" : ""}`}
                      style={{ minBlockSize: "24px", padding: "2px 8px", fontSize: "0.74rem" }}
                      onClick={() => setSolveMethod(solveMethod === val ? undefined : val)}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Check / Navigation */}
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {isPractice && !isCompleted && q.question_type === "spr" && !q.correct_answer ? (
                !currentFeedback && (
                  <button type="button" className="btn btn-primary" onClick={() => setShowSelfGradeSolution((v) => !v)}>
                    <Eye size={15} /> {showSelfGradeSolution ? "Hide Official Solution" : "Reveal Official Solution & Self-Grade"}
                  </button>
                )
              ) : isPractice && !isCompleted ? (
                <button type="button" className="btn btn-primary" disabled={submitting || !draftAnswer.trim()} onClick={() => void persistAttempt()}>
                  <Check size={15} /> Check Answer
                </button>
              ) : !isCompleted ? (
                <button type="button" className="btn" disabled={submitting || !draftAnswer.trim()} onClick={() => void persistAttempt()}>
                  Save Answer
                </button>
              ) : null}
            </div>

            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                className="btn"
                disabled={idx === 0 || Boolean(stageQuestionIds && !isCompleted && idx > 0 && !stageQuestionIds.has(queue[idx - 1]?.id))}
                onClick={() => setIdx((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft size={15} /> Previous
              </button>
              <button type="button" className="btn btn-primary" onClick={() => void handleNextOrModule()}>
                {idx < queue.length - 1
                  ? "Next"
                  : session.mode === "adaptive_mock" && stageName !== "math_m2"
                  ? "Submit Module & Continue"
                  : isCompleted
                  ? "Back to Hub"
                  : "Finish & Score"}
                <ChevronRight size={15} />
              </button>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", fontSize: "0.74rem", color: "var(--text-muted)" }}>
            <span>
              Shortcuts: <code>A–D</code> pick • <code>Enter</code> check • <code>←/→</code> move • <code>F</code> flag • <code>D</code> Desmos • <code>R</code> Ref Sheet
            </span>
            <span style={{ opacity: 0.72, fontFamily: "JetBrains Mono, monospace" }}>
              {q.source === "college_board_qb" || q.source === "college_board_linear" ? "CB ID:" : "ID:"} {q.id}
            </span>
          </div>

          {/* Ask AI & Generate Similar Verified Variant */}
          <div style={{ paddingTop: "10px", borderTop: "1px solid var(--border-subtle)" }}>
            <GeminiActionMenu
              questionId={q.id}
              userAnswer={draftAnswer}
              onNotify={onNotify}
              onOpenByok={(mode) => {
                setAiDrawerMode(mode);
                setShowAiDrawer(true);
              }}
            />
          </div>

          {showSelfGradeSolution && !currentFeedback && q.question_type === "spr" && !q.correct_answer && (
            <div className="card" style={{ borderColor: "var(--brand-primary)", background: "var(--bg-subtle)", display: "flex", flexDirection: "column", gap: "10px" }}>
              <strong>Compare With Official College Board Solution</strong>
              {q.pdf_ref && q.pdf_ref.rationale_spans.length > 0 ? (
                <PdfCropCanvas pdfKey={q.pdf_ref.pdf_key} spans={q.pdf_ref.rationale_spans} caption="Official PDF Solution" />
              ) : (
                <MathText text={q.rationale} />
              )}
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => void persistAttempt(draftAnswer || "(self-checked)", flagged, eliminated, true)}>
                  <Check size={13} /> I Got It Right
                </button>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => void persistAttempt(draftAnswer || "(self-checked)", flagged, eliminated, false)}>
                  I Missed It
                </button>
              </div>
            </div>
          )}

          {/* Comprehensive Feedback & Full Explanation */}
          {currentFeedback && (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <ComprehensiveExplanation
                question={q}
                archetypes={archetypes}
                desmosTricks={desmosTricks}
                isCorrect={currentFeedback.is_correct}
                clearedFromWrongPool={currentFeedback.cleared_from_wrong_pool}
                timeSpentSec={session.attempts[q.id]?.time_spent_sec}
                correctAnswerOverride={currentFeedback.correct_answer}
                acceptedAnswers={currentFeedback.accepted_answers}
                rationaleOverride={currentFeedback.rationale}
                trapAnalysisOverride={currentFeedback.trap_analysis}
                desmosTipOverride={currentFeedback.desmos_tip}
                desmosExpressionsOverride={currentFeedback.desmos_expressions}
                ruleTagOverride={currentFeedback.rule_tag}
                onOpenDesmos={(exprs) => {
                  if (exprs && exprs.length > 0) setCustomDesmosExprs(exprs);
                  setShowDesmos(true);
                }}
                onAskAi={() => {
                  setAiDrawerMode("explain");
                  setShowAiDrawer(true);
                }}
                onDrillSimilar={onDrillSimilar}
                onOpenTricksGuide={onOpenTricksGuide}
              />

              {!currentFeedback.is_correct && (
                <div className="card" style={{ padding: "10px 12px", display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
                  <span style={{ fontSize: "0.8rem", fontWeight: 650 }}>Reason missed:</span>
                  {MISTAKE_REASONS.map(([code, label]) => (
                    <button key={code} type="button" className="btn btn-sm" onClick={() => void tagMistakeReason(code)}>
                      {label}
                    </button>
                  ))}
                </div>
              )}

              <div style={{ display: "flex", gap: "8px" }}>
                <input type="text" className="input" placeholder="Personal note..." value={notesDraft} onChange={(e) => setNotesDraft(e.target.value)} />
                <button type="button" className="btn btn-sm" onClick={() => void saveNotes()}>
                  Save Note
                </button>
              </div>
            </div>
          )}
        </section>
        </div>

        {isSplitDesmosActive && (
          <>
            <div
              className={`split-drag-handle ${isDraggingSplit ? "dragging" : ""}`}
              role="separator"
              aria-orientation="vertical"
              aria-label="Drag to resize Desmos split panel"
              title="Drag left or right to resize Desmos"
              onPointerDown={(e) => {
                e.preventDefault();
                setIsDraggingSplit(true);
              }}
            />
            <DesmosDrawer
              open={showDesmos}
              onClose={() => setShowDesmos(false)}
              expressions={customDesmosExprs || q.desmos_expressions}
              layout="split"
              onToggleLayout={() => setDesmosLayout("floating")}
              splitWidthPct={splitWidthPct}
              onChangeSplitWidth={setSplitWidthPct}
              isDragging={isDraggingSplit}
            />
          </>
        )}
      </div>

      {!isSplitDesmosActive && (
        <DesmosDrawer
          open={showDesmos}
          onClose={() => setShowDesmos(false)}
          expressions={customDesmosExprs || q.desmos_expressions}
          layout="floating"
          onToggleLayout={() => setDesmosLayout("split")}
        />
      )}

      <AiTutorDrawer
        open={showAiDrawer}
        question={q}
        userAnswer={draftAnswer}
        initialMode={aiDrawerMode}
        onClose={() => setShowAiDrawer(false)}
        onVariantSaved={(vq) => setQueue((prev) => [...prev, vq])}
        onNotify={onNotify}
      />

      <ModalDialog open={showRefSheet} onClose={() => setShowRefSheet(false)} title="Official SAT Math Reference Sheet" width="min(95vw, 860px)">
        <OfficialFormulaSheet compact />
      </ModalDialog>

      <ModalDialog open={showNavigator} onClose={() => setShowNavigator(false)} title="Question Navigator">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(56px, 1fr))", gap: "8px" }}>
          {queue.map((item, i) => {
            if (stageQuestionIds && !isCompleted && !stageQuestionIds.has(item.id)) return null;
            const att = session.attempts[item.id];
            const answered = Boolean(att?.user_answer);
            const flg = Boolean(att?.flagged);
            return (
              <button
                key={`${item.id}-${i}`}
                type="button"
                className={`btn btn-sm ${i === idx ? "btn-primary" : answered ? "btn-success" : ""}`}
                onClick={() => {
                  setIdx(i);
                  setShowNavigator(false);
                }}
              >
                {i + 1}
                {flg && <span style={{ color: "var(--warning)", marginLeft: "2px" }}>⚑</span>}
              </button>
            );
          })}
        </div>
      </ModalDialog>
    </div>
  );
}
