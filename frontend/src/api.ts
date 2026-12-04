/**
 * Unified Open1600 Data Gateway
 *
 * Detects cleanly whether the optional local Python FastAPI server (/api/health JSON) is running.
 * - On Vercel or static browser hosting: 100% of drills, scoring, analytics, SM-2 mistakes,
 *   browser PDF parsing (pdfjs-dist), and Multi-AI Skill ZIP downloads run natively in TypeScript.
 * - On local ./start.sh: leverages FastAPI SQLite + PyMuPDF image crops AND merges local client
 *   analytics/BYOK enhancements seamlessly.
 */

import type {
  ActiveSession,
  AiSkillPlatform,
  ArchetypeDef,
  CurriculumData,
  DashboardData,
  DeepAnalyticsData,
  MistakeCard,
  PlanDay,
  Question,
  StudyTimeframe,
  VocabCard,
} from "./types";
import { parsePdfFileInBrowser, type PdfParseProgress } from "./engine/browserPdfParser";
import { isJsonlFile, parseJsonlFileInBrowser } from "./engine/browserJsonlParser";
import {
  addCustomQuestionLocal,
  addCustomQuestionsBatchLocal,
  addCustomVocabLocal,
  advanceModuleLocal,
  buildCustomQuizPromptLocal,
  buildMasterCoachPromptLocal,
  buildQuestionPromptLocal,
  clearImportedBankLocal,
  completeSessionLocal,
  computeDashboard,
  computeDeepAnalytics,
  createSessionLocal,
  exportStateBackup,
  getAllQuestions,
  getArchetypesLocal,
  getCurriculumLocal,
  getMistakesLocal,
  getPlanDays,
  getSessionLocal,
  hydrateImportedBankLocal,
  importStateBackup,
  loadState,
  queryQuestionsLocal,
  resetAllState,
  saveState,
  simulateWhatIfScores,
  submitAnswerLocal,
  syncGeminiSessionLocal,
} from "./engine/localEngine";
import { buildMultiAiSkillZip } from "./engine/multiAiSkills";
import { extractFirstJsonObject } from "./lib/variantEngine";

let backendAvailable: boolean | null = null;
let probePromise: Promise<boolean> | null = null;

export async function isPythonBackendAvailable(): Promise<boolean> {
  if (backendAvailable !== null) return backendAvailable;
  if (probePromise) return probePromise;

  probePromise = (async () => {
    const { hostname, protocol, port } = window.location;
    const isHostedStatic =
      hostname.endsWith(".vercel.app") ||
      (protocol === "https:" && hostname !== "localhost" && hostname !== "127.0.0.1") ||
      port === "4173";
    if (isHostedStatic) {
      backendAvailable = false;
      return false;
    }
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 350);
      const resp = await fetch("/api/health", { signal: ctrl.signal });
      clearTimeout(t);
      const ct = resp.headers.get("content-type") || "";
      if (resp.ok && ct.includes("application/json")) {
        const data = (await resp.json()) as { status?: string; question_count?: number };
        backendAvailable = data.status === "ok" && typeof data.question_count === "number";
        return backendAvailable;
      }
    } catch {
      // Static / Vercel mode
    }
    backendAvailable = false;
    return false;
  })();

  return probePromise;
}

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  const resp = await fetch(url, init);
  if (!resp.ok) {
    let msg = `Request failed (${resp.status})`;
    try {
      const err = (await resp.json()) as { detail?: string; error?: string };
      msg = err.detail || err.error || msg;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  return resp.json() as Promise<T>;
}

function hydrateDashboardWithClientFields(d: DashboardData): DashboardData {
  const state = loadState();
  const localDash = computeDashboard(state);
  return {
    ...d,
    timeframe_days: state.settings.timeframe_days || d.timeframe_days || 7,
    onboarded: state.settings.onboarded ?? true,
    streak_days: Math.max(d.streak_days || 0, localDash.streak_days),
    daily_goal_target: state.settings.daily_goal_target || 5,
    daily_completed_today: Math.max(d.daily_completed_today || 0, localDash.daily_completed_today),
    honest_projection: d.honest_projection || localDash.honest_projection,
  };
}

export const api = {
  initStorage: hydrateImportedBankLocal,
  isLocalPythonMode: isPythonBackendAvailable,

  getDashboard: async (): Promise<DashboardData> => {
    if (await isPythonBackendAvailable()) {
      const d = await req<DashboardData>("/api/dashboard");
      return hydrateDashboardWithClientFields(d);
    }
    return computeDashboard();
  },

  getAnalytics: async (): Promise<DeepAnalyticsData> => {
    const state = loadState();
    // Always compute rich client-side analytics (synced cleanly with client attempts/sessions)
    return computeDeepAnalytics(state);
  },

  simulateWhatIf: simulateWhatIfScores,

  getArchetypes: async (): Promise<{ archetypes: ArchetypeDef[] }> => {
    if (await isPythonBackendAvailable()) {
      return req<{ archetypes: ArchetypeDef[] }>("/api/archetypes");
    }
    return { archetypes: getArchetypesLocal() };
  },

  updateDiagnostic: async (payload: Record<string, unknown>): Promise<DashboardData> => {
    const state = loadState();
    if (typeof payload.baseline_score === "number") state.settings.baseline_score = payload.baseline_score;
    if (typeof payload.baseline_correct === "number") state.settings.baseline_correct = payload.baseline_correct;
    if (typeof payload.baseline_total === "number") state.settings.baseline_total = payload.baseline_total;
    if (typeof payload.target_score === "number") state.settings.target_score = payload.target_score;
    if (typeof payload.timeframe_days === "number") state.settings.timeframe_days = payload.timeframe_days as StudyTimeframe;
    if (typeof payload.onboarded === "boolean") state.settings.onboarded = payload.onboarded;
    if (typeof payload.exclude_bluebook === "boolean") state.settings.exclude_bluebook = payload.exclude_bluebook;
    if (typeof payload.include_non_official === "boolean") state.settings.include_non_official = payload.include_non_official;
    if (typeof payload.practice_test_name === "string") state.settings.practice_test_name = payload.practice_test_name;
    if (payload.domains && typeof payload.domains === "object") {
      state.domain_bars = { ...state.domain_bars, ...(payload.domains as Record<string, number>) };
    }
    saveState(state);

    if (await isPythonBackendAvailable()) {
      const d = await req<DashboardData>("/api/diagnostic", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return hydrateDashboardWithClientFields(d);
    }
    return computeDashboard(state);
  },

  getQuestions: async (params: Record<string, string | number | boolean | undefined>) => {
    if (await isPythonBackendAvailable()) {
      const qs = new URLSearchParams();
      for (const [k, v] of Object.entries(params)) {
        if ((k === "exclude_bluebook" || k === "include_non_official") && typeof v === "boolean") {
          qs.set(k, String(v));
        } else if (v !== undefined && v !== "" && v !== false) {
          qs.set(k, String(v));
        }
      }
      return req<{ total: number; items: Question[] }>(`/api/questions?${qs.toString()}`);
    }
    return queryQuestionsLocal(params);
  },

  patchQuestion: async (id: string, payload: Record<string, unknown>): Promise<Question> => {
    const state = loadState();
    state.question_overrides[id] = {
      ...(state.question_overrides[id] || {}),
      ...(payload as Record<string, unknown>),
    };
    saveState(state);

    if (await isPythonBackendAvailable()) {
      return req<Question>(`/api/questions/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
    const q = getAllQuestions(state).find((x) => x.id === id);
    if (!q) throw new Error("Question not found");
    return q;
  },

  saveGeneratedVariant: async (q: Question): Promise<Question> => {
    addCustomQuestionLocal(q);
    if (await isPythonBackendAvailable()) {
      await req("/api/import/structured", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          raw_text: JSON.stringify([q]),
          file_type: "json",
          filename: "ai_verified_variant.json",
          source: "gemini_generated",
        }),
      });
    }
    return q;
  },

  createSession: async (payload: Record<string, unknown>): Promise<ActiveSession> => {
    if (await isPythonBackendAvailable() && payload.mode !== "gauntlet" && !payload.time_pressure) {
      return req<ActiveSession>("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
    return createSessionLocal(payload);
  },

  getSession: async (id: string): Promise<ActiveSession> => {
    if (await isPythonBackendAvailable() && !id.startsWith("sess_sync_") && !id.startsWith("sess_")) {
      return req<ActiveSession>(`/api/sessions/${encodeURIComponent(id)}`);
    }
    try {
      return getSessionLocal(id);
    } catch {
      if (await isPythonBackendAvailable()) {
        return req<ActiveSession>(`/api/sessions/${encodeURIComponent(id)}`);
      }
      throw new Error("Session not found");
    }
  },

  submitAnswer: async (sessionId: string, payload: Record<string, unknown>) => {
    if (await isPythonBackendAvailable()) {
      try {
        submitAnswerLocal(sessionId, payload);
      } catch {
        // ignore if python-created session id
      }
      try {
        return await req<{
          saved: boolean;
          is_correct?: boolean;
          cleared_from_wrong_pool?: boolean;
          correct_answer?: string;
          accepted_answers?: string[];
          rationale?: string;
          trap_analysis?: Record<string, string>;
          desmos_tip?: string;
          desmos_expressions?: string[];
          rule_tag?: string;
        }>(`/api/sessions/${encodeURIComponent(sessionId)}/answer`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } catch {
        // Fall through to client session result for gauntlet / client sessions
      }
    }
    return submitAnswerLocal(sessionId, payload);
  },

  advanceModule: async (sessionId: string): Promise<ActiveSession> => {
    if (await isPythonBackendAvailable()) {
      try {
        return await req<ActiveSession>(`/api/sessions/${encodeURIComponent(sessionId)}/advance-module`, {
          method: "POST",
        });
      } catch {
        // Client session fallback
      }
    }
    return advanceModuleLocal(sessionId);
  },

  completeSession: async (sessionId: string, timeSpentSec: number): Promise<ActiveSession> => {
    if (await isPythonBackendAvailable()) {
      try {
        const res = await req<ActiveSession>(
          `/api/sessions/${encodeURIComponent(sessionId)}/complete?time_spent_sec=${timeSpentSec}`,
          { method: "POST" }
        );
        if (res.dashboard) res.dashboard = hydrateDashboardWithClientFields(res.dashboard);
        return res;
      } catch {
        // Client session fallback
      }
    }
    return completeSessionLocal(sessionId);
  },

  getMistakes: async () => {
    if (await isPythonBackendAvailable()) {
      return req<{
        due_now: number;
        total_unresolved: number;
        reason_breakdown: Record<string, number>;
        cards: MistakeCard[];
      }>("/api/mistakes");
    }
    return getMistakesLocal();
  },

  reviewMistake: async (
    questionId: string,
    payload: { quality?: number; mistake_reason?: string; resolved?: boolean }
  ) => {
    const state = loadState();
    const prev = state.srs_cards[questionId];
    if (prev) {
      if (payload.mistake_reason !== undefined) prev.last_reason = payload.mistake_reason;
      if (payload.resolved !== undefined) prev.resolved = payload.resolved;
      saveState(state);
    }
    if (await isPythonBackendAvailable()) {
      return req<Record<string, unknown>>(`/api/mistakes/${encodeURIComponent(questionId)}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
    return { resolved: prev?.resolved ? 1 : 0 };
  },

  getPlan: async (): Promise<{ days: PlanDay[] }> => {
    if (await isPythonBackendAvailable()) {
      return req<{ days: PlanDay[] }>("/api/plan");
    }
    return { days: getPlanDays() };
  },

  patchPlanTask: async (taskId: string, payload: { completed?: boolean; notes?: string }) => {
    const state = loadState();
    const prev = state.plan_progress[taskId] || { completed: false, completed_at: null, notes: "" };
    const next = {
      completed: payload.completed ?? prev.completed,
      completed_at: payload.completed ? new Date().toISOString() : prev.completed_at,
      notes: payload.notes ?? prev.notes,
    };
    state.plan_progress[taskId] = next;
    saveState(state);

    if (await isPythonBackendAvailable()) {
      return req<{ task_id: string; completed: boolean; notes: string }>(
        `/api/plan/${encodeURIComponent(taskId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
    }
    return { task_id: taskId, completed: next.completed, notes: next.notes };
  },

  getCurriculum: async (): Promise<CurriculumData> => {
    const localCurr = getCurriculumLocal();
    if (await isPythonBackendAvailable()) {
      const pyCurr = await req<CurriculumData>("/api/curriculum");
      const state = loadState();
      return {
        ...pyCurr,
        vocab: [...pyCurr.vocab, ...state.custom_vocab],
      };
    }
    return localCurr;
  },

  reviewVocab: async (word: string, rating: "again" | "hard" | "good" | "easy") => {
    const state = loadState();
    const prev = state.vocab_progress[word] || { mastery_level: 0, next_review_at: null, times_seen: 0, times_correct: 0 };
    const delta = rating === "again" ? -prev.mastery_level : rating === "hard" ? 1 : rating === "good" ? 1 : 2;
    const next = {
      mastery_level: Math.max(0, Math.min(5, prev.mastery_level + delta)),
      next_review_at: new Date().toISOString(),
      times_seen: prev.times_seen + 1,
      times_correct: prev.times_correct + (rating === "again" ? 0 : 1),
    };
    state.vocab_progress[word] = next;
    saveState(state);

    if (await isPythonBackendAvailable()) {
      try {
        return await req<Record<string, unknown>>(`/api/vocab/${encodeURIComponent(word)}/review`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rating }),
        });
      } catch {
        // Custom word stored client-side
      }
    }
    return next;
  },

  addCustomVocab: async (card: VocabCard): Promise<VocabCard> => {
    return addCustomVocabLocal(card);
  },

  uploadPdfs: async (
    files: FileList | File[],
    onProgress?: (info: PdfParseProgress) => void
  ) => {
    const fileArr = Array.from(files);
    const hasJsonl = fileArr.some((f) => isJsonlFile(f.name));
    if (!hasJsonl && (await isPythonBackendAvailable())) {
      const fd = new FormData();
      for (const f of fileArr) fd.append("files", f);
      return req<{
        files_processed: number;
        total_added: number;
        total_updated: number;
        total_skipped: number;
        reports: Array<Record<string, unknown>>;
      }>("/api/import/pdf", { method: "POST", body: fd });
    }

    const archetypes = getArchetypesLocal();
    let totalAdded = 0;
    let totalUpdated = 0;
    const reports: Array<Record<string, unknown>> = [];
    for (const f of fileArr) {
      const { questions, warnings } = isJsonlFile(f.name)
        ? await parseJsonlFileInBrowser(f, archetypes)
        : await parsePdfFileInBrowser(f, archetypes, onProgress);

      const batchRes = await addCustomQuestionsBatchLocal(questions);
      totalAdded += batchRes.added;
      totalUpdated += batchRes.updated;
      reports.push({
        filename: f.name,
        added: batchRes.added,
        updated: batchRes.updated,
        total_parsed: questions.length,
        warnings,
      });

      if (hasJsonl && questions.length > 0 && (await isPythonBackendAvailable())) {
        // Mirror parsed JSONL batches into local Python SQLite when running ./start.sh
        for (let i = 0; i < questions.length; i += 200) {
          await req("/api/import/structured", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              raw_text: JSON.stringify(questions.slice(i, i + 200)),
              file_type: "json",
              filename: f.name,
              source: "college_board_qb",
            }),
          });
        }
      }
    }
    return {
      files_processed: fileArr.length,
      total_added: totalAdded,
      total_updated: totalUpdated,
      total_skipped: 0,
      reports,
    };
  },

  clearImportedCbBank: async () => {
    await clearImportedBankLocal(true);
    return computeDashboard();
  },

  scanRawFolder: async () => {
    if (await isPythonBackendAvailable()) {
      return req<{
        files_processed: number;
        total_added: number;
        total_updated: number;
        reports: Array<Record<string, unknown>>;
      }>("/api/import/scan-folder", { method: "POST" });
    }
    throw new Error("Scanning local raw_pdfs/ requires running locally via ./start.sh. On Vercel, drop PDFs directly above.");
  },

  importStructured: async (payload: {
    raw_text: string;
    file_type: string;
    filename?: string;
    source?: string;
  }) => {
    if (await isPythonBackendAvailable()) {
      return req<{
        added: number;
        updated: number;
        skipped: number;
        warnings: string[];
        question_ids: string[];
      }>("/api/import/structured", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }

    let list: unknown[] = [];
    if (payload.file_type === "csv") {
      const lines = payload.raw_text.replace(/\r/g, "").split("\n").filter((l) => l.trim());
      if (lines.length >= 2) {
        const splitCsv = (row: string) => {
          const out: string[] = [];
          let cur = "";
          let inQ = false;
          for (let i = 0; i < row.length; i++) {
            const ch = row[i];
            if (ch === '"') {
              if (inQ && row[i + 1] === '"') { cur += '"'; i++; }
              else inQ = !inQ;
            } else if (ch === "," && !inQ) {
              out.push(cur.trim());
              cur = "";
            } else {
              cur += ch;
            }
          }
          out.push(cur.trim());
          return out;
        };
        const headers = splitCsv(lines[0]).map((h) => h.toLowerCase());
        list = lines.slice(1).map((line) => {
          const vals = splitCsv(line);
          const obj: Record<string, unknown> = {};
          headers.forEach((h, idx) => { obj[h] = vals[idx] || ""; });
          if (obj.choice_a || obj.choice_b) {
            obj.choices = ["A", "B", "C", "D"]
              .map((l) => ({ label: l, text: String(obj[`choice_${l.toLowerCase()}`] || "") }))
              .filter((c) => c.text);
          }
          return obj;
        });
      }
    } else {
      const fenced = /```json\s*([\s\S]*?)\s*```/i.exec(payload.raw_text);
      const candidate = fenced ? fenced[1] : payload.raw_text;
      const arrMatch = /\[[\s\S]*\]/.exec(candidate);
      const obj = arrMatch ? (JSON.parse(arrMatch[0]) as unknown) : extractFirstJsonObject(candidate);
      list = Array.isArray(obj) ? obj : obj ? [obj] : [];
    }
    const batch: Question[] = [];
    for (const rawItem of list) {
      if (!rawItem || typeof rawItem !== "object") continue;
      const item = rawItem as Partial<Question>;
      if (!item.prompt) continue;
      const qid = item.id || `imp_${Date.now().toString(36)}_${batch.length}`;
      batch.push({
        id: qid,
        source: payload.source || "gemini_generated",
        assessment: "SAT",
        section: item.section === "reading_writing" ? "reading_writing" : "math",
        domain_id: item.domain_id || "algebra",
        domain_name: item.domain_name || "Algebra",
        skill: item.skill || "Linear functions",
        archetype_code: item.archetype_code || "A1",
        archetype_name: item.archetype_name || "Linear Equations",
        module_tier: item.module_tier || "both",
        is_non_official: payload.source !== "college_board_qb" && payload.source !== "college_board_linear",
        difficulty: item.difficulty || "Hard",
        question_type: item.question_type || "mcq",
        passage: item.passage || "",
        prompt: item.prompt,
        choices: item.choices || [],
        correct_answer: item.correct_answer || "A",
        accepted_answers: item.accepted_answers || [item.correct_answer || "A"],
        rationale: item.rationale || "",
        trap_analysis: item.trap_analysis || {},
        desmos_tip: item.desmos_tip || "",
        desmos_expressions: item.desmos_expressions || [],
        rule_tag: item.rule_tag || "",
        has_visual: false,
        image_path: "",
        rationale_image_path: "",
        source_pdf: payload.filename || "import",
        is_bluebook_active: false,
        bookmarked: false,
        user_notes: "",
        gemini_notes: "",
      });
    }
    const res = await addCustomQuestionsBatchLocal(batch);
    return { added: res.added, updated: res.updated, skipped: 0, warnings: [], question_ids: batch.map((q) => q.id) };
  },

  generateGeminiPrompt: async (payload: {
    kind: string;
    question_id?: string;
    mode?: string;
    user_answer?: string;
    session_id?: string;
    task_id?: string;
  }) => {
    if (await isPythonBackendAvailable()) {
      return req<{ prompt: string; kind: string; mode?: string }>("/api/gemini/prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
    if (payload.kind === "question" && payload.question_id) {
      const q = getAllQuestions().find((x) => x.id === payload.question_id);
      if (q) {
        return {
          prompt: buildQuestionPromptLocal(q, payload.mode || "explain", payload.user_answer),
          kind: "question",
          mode: payload.mode,
        };
      }
    }
    return { prompt: buildMasterCoachPromptLocal(), kind: payload.kind, mode: payload.mode };
  },

  generateQuizPrompt: async (payload: {
    archetype_codes?: string[];
    section?: string;
    module_mode?: string;
    difficulties?: string[];
    goal?: string;
    count?: number;
  }) => {
    if (await isPythonBackendAvailable()) {
      return req<{ prompt: string }>("/api/gemini/quiz-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
    return { prompt: buildCustomQuizPromptLocal(payload) };
  },

  syncGeminiSession: async (payload: {
    raw_text?: string;
    title?: string;
    results?: Array<Record<string, unknown>>;
  }) => {
    if (await isPythonBackendAvailable()) {
      const res = await req<{
        type: string;
        session_id: string;
        total_results: number;
        synced_attempts: number;
        mistakes_added: number;
        dashboard: DashboardData;
      }>("/api/gemini/sync-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      res.dashboard = hydrateDashboardWithClientFields(res.dashboard);
      return res;
    }
    return syncGeminiSessionLocal(payload.raw_text || JSON.stringify(payload), payload.title);
  },

  importGeminiNote: async (payload: {
    question_id?: string | null;
    content: string;
    import_questions_if_json?: boolean;
  }) => {
    if (await isPythonBackendAvailable()) {
      const res = await req<Record<string, unknown>>("/api/gemini/import-note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.dashboard) res.dashboard = hydrateDashboardWithClientFields(res.dashboard as DashboardData);
      return res;
    }

    if (payload.content.includes("SAT1600_SYNC") || payload.content.includes('"results"')) {
      return syncGeminiSessionLocal(payload.content);
    }
    if (payload.import_questions_if_json && payload.content.includes('"prompt"')) {
      const res = await api.importStructured({
        raw_text: payload.content,
        file_type: "markdown",
        source: "gemini_generated",
      });
      return { type: "imported_questions", ...res };
    }
    const state = loadState();
    state.settings.gemini_scratch_notes = `${payload.content.trim()}\n\n${state.settings.gemini_scratch_notes}`.slice(0, 12000);
    saveState(state);
    return { type: "scratch_note_saved" };
  },

  downloadSkillZip: async (platform: AiSkillPlatform, timeframeDays: number) => {
    const state = loadState();
    state.settings.last_skill_export_at = new Date().toISOString();
    saveState(state);

    if (await isPythonBackendAvailable() && platform === "gemini") {
      // Also works identically in browser via jszip with full client analytics!
    }

    const [dashboard, analytics, archRes, curriculum, qRes, mRes] = await Promise.all([
      api.getDashboard(),
      api.getAnalytics(),
      api.getArchetypes(),
      api.getCurriculum(),
      api.getQuestions({ exclude_bluebook: state.settings.exclude_bluebook, include_non_official: state.settings.include_non_official, limit: 200 }),
      api.getMistakes(),
    ]);
    dashboard.timeframe_days = timeframeDays as StudyTimeframe;
    const { blob, filename } = await buildMultiAiSkillZip({
      platform,
      dashboard,
      analytics,
      archetypes: archRes.archetypes,
      curriculum,
      questions: qRes.items,
      mistakes: mRes.cards,
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  downloadDrillPack: async (payload: Record<string, unknown>) => {
    if (await isPythonBackendAvailable()) {
      const resp = await fetch("/api/gemini/export/drill-pack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) throw new Error("Failed to export drill PDF");
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "open1600-drill-pack.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      return;
    }

    // In browser-only Vercel mode, export a crisp printable Markdown study pack
    const qs = queryQuestionsLocal({
      domain_id: (payload.domain_ids as string[] | undefined)?.[0],
      archetype_code: (payload.archetype_codes as string[] | undefined)?.[0],
      difficulty: (payload.difficulties as string[] | undefined)?.[0],
      only_missed: Boolean(payload.only_missed),
      limit: Number(payload.limit || 20),
    }).items;
    const md = `# ${String(payload.title || "Open1600 Study Pack")}\n\n${qs
      .map(
        (q, i) =>
          `## Q${i + 1} (${q.id} · ${q.archetype_code} · ${q.difficulty})\n${q.passage ? `${q.passage}\n\n` : ""}${q.prompt}\n${q.choices
            .map((c) => `- ${c.label}. ${c.text}`)
            .join("\n")}\n\n**Answer:** ${q.correct_answer}\n**Explanation:** ${q.rationale}\n`
      )
      .join("\n---\n\n")}`;
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "open1600-study-pack.md";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  saveGeneratedQuestionsBatch: async (questions: Question[]) => {
    await addCustomQuestionsBatchLocal(questions);
    if (await isPythonBackendAvailable()) {
      await req("/api/import/structured", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          raw_text: JSON.stringify(questions),
          file_type: "json",
          filename: "instant_similar_drill.json",
          source: "gemini_generated",
        }),
      });
    }
  },

  exportBackupJson: exportStateBackup,
  importBackupJson: importStateBackup,
  resetLocalProgress: () => computeDashboard(resetAllState()),
};
