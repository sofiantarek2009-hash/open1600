export type SectionId = "reading_writing" | "math";
export type AiProvider = "gemini" | "openai" | "anthropic";
export type AiSkillPlatform = "gemini" | "claude" | "chatgpt";
export type StudyTimeframe = 1 | 7 | 14 | 21 | 30;
export type ConfidenceRating = "sure" | "fifty" | "guess";
export type SolveMethod = "desmos" | "algebra" | "reading";

export interface PdfPageSpan {
  page: number;
  y0: number;
  y1: number;
}

export interface PdfQuestionRef {
  pdf_key: string;
  stem_spans: PdfPageSpan[];
  rationale_spans: PdfPageSpan[];
  has_vector_math?: boolean;
}

export interface Choice {
  label: string;
  text: string;
}

export interface Question {
  id: string;
  source: string;
  assessment: string;
  section: SectionId;
  domain_id: string;
  domain_name: string;
  skill: string;
  archetype_code: string;
  archetype_name: string;
  module_tier: string;
  is_non_official: boolean;
  difficulty: "Easy" | "Medium" | "Hard";
  question_type: "mcq" | "spr";
  passage: string;
  prompt: string;
  choices: Choice[];
  correct_answer: string;
  accepted_answers: string[];
  rationale: string;
  trap_analysis: Record<string, string>;
  desmos_tip: string;
  desmos_expressions: string[];
  rule_tag: string;
  has_visual: boolean;
  image_path: string;
  rationale_image_path: string;
  source_pdf: string;
  is_bluebook_active: boolean;
  bookmarked: boolean;
  user_notes: string;
  gemini_notes: string;
  variant_verified?: boolean;
  pdf_ref?: PdfQuestionRef;
}

export interface DomainArchetypeSummary {
  code: string;
  name: string;
  question_count: number;
  attempts_count: number;
}

export interface ArchetypeStat {
  code: string;
  domain_id: string;
  domain_name: string;
  section: SectionId;
  skill: string;
  name: string;
  question_count: number;
  attempts_count: number;
  correct_count: number;
  accuracy_pct: number | null;
  avg_time_sec: number | null;
}

export interface ArchetypeDef extends ArchetypeStat {
  how_to_spot: string;
  method: string;
  desmos_shortcut: string;
  main_trap: string;
  worked_example: string;
}

export interface DomainMastery {
  id: string;
  section: SectionId;
  name: string;
  weight_pct: number;
  question_range: string;
  skills: string[];
  archetypes: DomainArchetypeSummary[];
  question_count: number;
  imported_count: number;
  bars: number;
  baseline_bars: number;
  delta_bars: number;
  difficulty_label: "Not Started" | "Easy" | "Medium" | "Hard";
  accuracy_pct: number | null;
  attempts_count: number;
  correct_count: number;
  band_score_estimate: string;
  band_midpoint: number;
  roi_priority: number;
}

export interface SessionSummary {
  id: string;
  mode: string;
  title: string;
  status: "in_progress" | "completed";
  started_at: string;
  completed_at: string | null;
  total_questions: number;
  correct_count: number;
  projected_rw: number | null;
  projected_math: number | null;
  projected_total: number | null;
}

export interface PacingSummary {
  rw_avg_sec: number | null;
  rw_target_sec: number;
  math_avg_sec: number | null;
  math_target_sec: number;
  slowest_archetypes: ArchetypeStat[];
}

export interface SkillSyncStatus {
  last_exported_at: string;
  attempts_since_export: number;
  questions_since_export: number;
}

export interface DashboardData {
  scores: {
    rw_score: number;
    math_score: number;
    total_score: number;
  };
  baseline: {
    score: number;
    correct: number;
    total: number;
    practice_test_name: string;
  };
  target_score: number;
  test_date: string;
  timeframe_days: StudyTimeframe;
  onboarded: boolean;
  exclude_bluebook: boolean;
  include_non_official: boolean;
  streak_days: number;
  daily_goal_target: number;
  daily_completed_today: number;
  domains: DomainMastery[];
  archetype_stats: ArchetypeStat[];
  pacing_summary: PacingSummary;
  plan_summary: {
    current_day: number;
    completed_tasks: number;
    total_tasks: number;
  };
  mistakes_summary: {
    due_now: number;
    total_unresolved: number;
  };
  bank_summary: {
    total_questions: number;
    total_active_questions: number;
    imported_questions: number;
    official_cb_imported: number;
    builtin_questions: number;
    community_hard_questions: number;
    gemini_generated_questions: number;
  };
  skill_sync_status: SkillSyncStatus;
  live_stats: {
    total_attempts: number;
    correct_attempts: number;
    incorrect_attempts: number;
  };
  top_roi: Array<{
    domain_id: string;
    domain_name: string;
    bars: number;
    weight_pct: number;
    reason: string;
  }>;
  recent_sessions: SessionSummary[];
  honest_projection?: {
    ready: boolean;
    confidence: "insufficient" | "early" | "moderate" | "high";
    sample_size: number;
    score_low: number;
    score_mid: number;
    score_high: number;
    rw_est: number;
    math_est: number;
    rw_sem?: number;
    math_sem?: number;
    rw_hard_m2_prob?: number;
    math_hard_m2_prob?: number;
    rw_tested?: boolean;
    math_tested?: boolean;
    last_delta_pts?: number;
    model_version?: string;
    difficulty_breakdown?: Record<"Easy" | "Medium" | "Hard", { correct: number; total: number }>;
    domain_breakdown?: Array<{
      domain_id: string;
      name: string;
      section: SectionId;
      weight_pct: number;
      est_score: number;
      attempts: number;
      accuracy_pct: number | null;
    }>;
    rw_routing: "Hard Module 2" | "Borderline" | "Standard Module 2 (Cap ~600)" | "Untested";
    math_routing: "Hard Module 2" | "Borderline" | "Standard Module 2 (Cap ~600)" | "Untested";
    pacing_drag_pts: number;
    verdict: string;
  };
}

export interface SessionAttempt {
  id: number;
  session_id: string;
  question_id: string;
  user_answer: string;
  is_correct: boolean;
  time_spent_sec: number;
  eliminated: string[];
  flagged: boolean;
  mistake_reason: string;
  confidence?: ConfidenceRating;
  solve_method?: SolveMethod;
}

export interface ActiveSession {
  id: string;
  mode: string;
  title: string;
  status: "in_progress" | "completed";
  total_questions: number;
  correct_count: number;
  projected_rw: number | null;
  projected_math: number | null;
  projected_total: number | null;
  config: {
    stage: string;
    adaptive_scope?: "full" | "rw" | "math";
    section?: SectionId;
    mock_scale?: string;
    stages?: Record<string, string[]>;
    question_ids: string[];
    rw_m2_hard?: boolean | null;
    math_m2_hard?: boolean | null;
    time_limit_sec?: number | null;
    time_pressure?: number;
    survival_lives?: number | null;
    sources?: string[];
    official_cb_only?: boolean;
    practice_form?: number | null;
    blueprint_summary?: {
      domain_counts: Record<string, number>;
      difficulty_counts: Record<string, number>;
      spr_count: number;
      official_cb_count: number;
      total: number;
    };
    wrong_pool_retry_ids?: string[];
    repeated_meta?: Record<string, { seen_count: number; last_correct: boolean; last_answer: string }>;
    filter_snapshot?: {
      section?: SectionId;
      domain_ids?: string[];
      skills?: string[];
      archetype_codes?: string[];
      difficulties?: string[];
      official_cb_only?: boolean;
      only_missed?: boolean;
      only_unseen?: boolean;
      mode?: string;
    };
  };
  questions: Question[];
  attempts: Record<string, SessionAttempt>;
  routing_message?: string;
  dashboard?: DashboardData;
}

export interface PlanTask {
  id: string;
  title: string;
  duration_min: number;
  description: string;
  why_roi: string;
  action_type: "drill" | "playbook" | "desmos" | "mock" | "gemini_review" | "mistakes" | "guide";
  action_label: string;
  action_params: Record<string, unknown>;
  completed: boolean;
  completed_at: string | null;
  notes: string;
}

export interface PlanDay {
  day: number;
  title: string;
  subtitle: string;
  target_hours: number;
  projected_score_end_of_day: number;
  roi_focus: string;
  tasks: PlanTask[];
  completed_count: number;
  total_count: number;
}

export interface DesmosTrick {
  id: string;
  title: string;
  category: string;
  trigger_pattern: string;
  time_saved: string;
  expressions: string[];
  worked_example: {
    problem: string;
    desmos_steps: string[];
    answer: string;
  };
  pitfall_warning: string;
  related_domains: string[];
  related_skills: string[];
  syntax_quiz: {
    prompt: string;
    options: string[];
    correct_index: number;
    explanation: string;
  };
}

export interface VocabCard {
  word: string;
  part_of_speech: string;
  definition: string;
  sat_context_sentence: string;
  synonyms: string[];
  antonyms: string[];
  common_trap: string;
  mastery_level: number;
  times_seen: number;
  times_correct: number;
}

export interface CurriculumData {
  desmos_tricks: DesmosTrick[];
  playbooks: {
    sec_grammar: {
      title: string;
      subtitle: string;
      modules: Array<{ name: string; rules: string[] }>;
    };
    expression_of_ideas: {
      title: string;
      subtitle: string;
      modules: Array<{ name: string; rules: string[] }>;
    };
    hard_rw_800: {
      title: string;
      subtitle: string;
      modules: Array<{ name: string; rules: string[] }>;
    };
    math_formula_vault: {
      title: string;
      subtitle: string;
      given_on_reference_sheet: string[];
      formulas: Array<{ domain: string; name: string; latex: string; trap: string }>;
    };
  };
  vocab: VocabCard[];
  domains: Array<{
    id: string;
    section: SectionId;
    name: string;
    weight_pct: number;
    question_range: string;
    skills: string[];
  }>;
}

export interface MistakeCard {
  question: Question;
  ease: number;
  interval_hours: number;
  repetitions: number;
  next_review_at: string;
  last_quality: number;
  times_missed: number;
  resolved: boolean;
  is_due: boolean;
  last_reason: string;
  last_user_answer: string;
}

export interface QuadrantArchetypePoint {
  code: string;
  name: string;
  domain_id: string;
  domain_name: string;
  section: SectionId;
  attempts_count: number;
  correct_count: number;
  accuracy_pct: number | null;
  avg_time_sec: number | null;
  target_sec: number;
  quadrant: "mastered" | "accurate_slow" | "fast_careless" | "content_gap" | "untested";
}

export interface PrescriptionAction {
  id: string;
  priority: "high" | "medium" | "polish";
  title: string;
  reason: string;
  estimated_gain: string;
  action_type: "drill" | "gauntlet" | "mistakes" | "bluebook" | "guide";
  action_label: string;
  action_params?: Record<string, unknown>;
}

export interface DeepAnalyticsData {
  score_trajectory: Array<{
    label: string;
    total: number;
    rw: number;
    math: number;
    date: string;
  }>;
  quadrant_points: QuadrantArchetypePoint[];
  confidence_stats: {
    sure: { total: number; correct: number; overconfident_traps: number };
    fifty: { total: number; correct: number };
    guess: { total: number; correct: number; lucky_guesses: number };
  };
  solve_method_stats: {
    desmos: { count: number; accuracy_pct: number | null; avg_sec: number | null };
    algebra: { count: number; accuracy_pct: number | null; avg_sec: number | null };
    reading: { count: number; accuracy_pct: number | null; avg_sec: number | null };
  };
  mistake_causes: Record<string, number>;
  gap_to_1600: {
    points_remaining: number;
    rw_gap: number;
    math_gap: number;
    weakest_domain: string;
    slow_but_accurate_count: number;
    untested_archetypes_count: number;
  };
  prescriptions: PrescriptionAction[];
  activity_by_day: Record<string, number>;
}

export interface StudyGuideLesson {
  id: string;
  section: SectionId;
  domain_id: string;
  domain_name: string;
  title: string;
  target_time: string;
  core_idea: string;
  steps: string[];
  worked_example: string;
  quick_trap: string;
  drill_archetypes: string[];
}

export interface TrapGuide {
  id: string;
  section: SectionId;
  name: string;
  how_it_tricks_you: string;
  how_to_beat_it: string;
}

export interface ResourceItem {
  category: "Official" | "Desmos & Math" | "Reading & Writing" | "Strategy & Community";
  title: string;
  url: string;
  cost: "Free" | "Freemium";
  why_useful: string;
}

export type AppView =
  | "dashboard"
  | "analytics"
  | "plan"
  | "one_day"
  | "test_hub"
  | "runner"
  | "guides"
  | "desmos"
  | "formula_sheet"
  | "playbooks"
  | "library"
  | "mistakes"
  | "manual"
  | "resources"
  | "gemini";
