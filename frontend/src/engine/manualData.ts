/**
 * Complete Site Manual, Exam Runner Cheat-Sheet, and Searchable 42-Term SAT + Open1600 Glossary.
 */

import type { AppView } from "../types";

export interface ManualSection {
  id: string;
  badge: string;
  title: string;
  summary: string;
  steps: string[];
  actionLabel?: string;
  targetView?: AppView;
  startDrillOpts?: Record<string, unknown>;
}

export type GlossaryCategory =
  | "SAT Format & Scoring"
  | "Open1600 Features & Analytics"
  | "AI & Privacy"
  | "Core Math & R&W Concepts";

export interface GlossaryTerm {
  id: string;
  term: string;
  category: GlossaryCategory;
  shortDef: string;
  example?: string;
}

export interface ShortcutEntry {
  key: string;
  action: string;
  details: string;
}

export const MANUAL_SECTIONS: ManualSection[] = [
  {
    id: "quickstart",
    badge: "Start Here · Zero Setup",
    title: "1. Zero-Setup Quickstart (Solve Your First Question in 5 Seconds)",
    summary:
      "You do not need an account, API key, Chrome extension, or PDF upload to start practicing. Open1600 comes preloaded with 500 original SAT-calibrated built-in questions (plus 32 optional Non-Official Hard items) running right inside your browser.",
    steps: [
      "Hit 'Start Solving Now' from Overview or open 'Practice & Gauntlets' to pick a Quick Test, Full Adaptive SAT Test, Module 1 Cutoff check, or a 46-Archetype Drill.",
      "Every answer immediately shows whether you are right or wrong, explains why each distractor fails, and includes step-by-step Desmos calculator commands on Math problems.",
      "After finishing any session, missed questions automatically enter your Spaced Review queue under 'Mistakes' (2h -> 8h -> 24h -> 72h intervals) so weak patterns never slip.",
      "Everything saves automatically in your browser's local storage. Want to switch devices? Use 'Settings -> Export JSON / Restore JSON' anytime.",
    ],
    actionLabel: "Start 10-Q Mixed Drill Now",
    startDrillOpts: { mode: "rapid_drill", limit: 10, title: "Quickstart Mixed Drill" },
  },
  {
    id: "tabs_map",
    badge: "Site Map",
    title: "2. What Every Tab in the Sidebar Does",
    summary:
      "Every workspace view serves one distinct job in the study loop so you always know where to look next.",
    steps: [
      "Overview: Shows your 400-1600 projected score, 8 official domain 7-bar strips, daily streak, What-If Score Simulator, and Shareable Score Card.",
      "Analytics: Separates Accuracy vs. Speed across all 46 question archetypes, spots 'Accurate-but-Slow' bottlenecks and Confidence Blind Spots, and writes your Missing-to-1600 prescription.",
      "Study Plan: Organizes daily concrete study tasks across your chosen 7-, 14-, 21-, or 30-day timeline (default 7-day intensive sprint).",
      "Practice & Gauntlets: Launches Full Adaptive tests, isolated Module 1/2 checks, Hard-only Gauntlets (with optional 3-Lives Survival), Clock Speed Multipliers (1.0x down to 0.60x), and custom filtered sets.",
      "Mistakes: Spaced-repetition deck where every missed question returns at short accelerated intervals until you tag the trap and solve it cleanly.",
      "Study Guides, Desmos Guide & Rules/46 Types: Focused lessons, Top 12 SAT Traps, a Desmos vs. Algebra decision tree, interactive Desmos syntax quizzes, and all 46 specific question types.",
      "Question Bank: Browse, search, bookmark, launch filtered drills from all 500+ ready-to-solve questions, toggle the 32 Non-Official Hard items, or optionally drop your own College Board PDFs.",
      "AI Coach & Skills: Download free Gemini / Claude / ChatGPT skill kits, build custom chat quiz prompts, sync chat results via SAT1600_SYNC, or optionally lock your own API key in the encrypted BYOK Vault.",
    ],
    actionLabel: "Open Analytics",
    targetView: "analytics",
  },
  {
    id: "runner_guide",
    badge: "Exam Runner & Grid-Ins",
    title: "3. Using the Exam Runner & Student-Produced Response (SPR) Rules",
    summary:
      "Inside any session, you get the exact toolkit needed to mirror Bluebook pacing while diagnosing how you solve.",
    steps: [
      "Right-click (or toggle) choice bubbles to strike through eliminated answers, highlight Reading passages (press R or click Highlight Selection), and press F to flag slow items.",
      "Before or while checking an answer, tap Confidence ('Sure', '50/50', or 'Guess') and Method ('Desmos', 'Algebra/Hand', or 'Reading'). Analytics uses this to catch overconfident traps and slow hand math.",
      "Press D or click 'Desmos' to open the live Desmos Graphing Calculator drawer right beside the prompt without leaving the screen, and use Scratchpad to jot algebra steps.",
      "Grid-In (SPR) formatting matches official SAT grading: fractions ('3/2'), decimals ('1.5'), and leading-zero equivalents ('.667' or '2/3') are accepted automatically — enter plain numbers without '$' or '%' symbols.",
    ],
    actionLabel: "Open Desmos Guide",
    targetView: "desmos",
  },
  {
    id: "score_jump",
    badge: "Strategy",
    title: "4. How to Climb From Your Starting Score to 1580–1600",
    summary:
      "Breaking into the upper 1500s requires three stages in strict order — skipping straight to full tests without fixing foundational leaks wastes hours.",
    steps: [
      "Stage 1 (Eliminate Easy/Medium Leaks & Learn Desmos): Raise 2/7 or 3/7 domains by checking every single linear equation, system, vertex, and table regression in Desmos first. Aim for zero silly misses in Module 1 so you always clear the Hard Module 2 cutoff (~67%+).",
      "Stage 2 (Grammar Mechanics + R&W Speed): Lock down E1–E5 punctuation/agreement rules and X1–X2 transitions first. On R&W modules, tackle Standard English Conventions & Expression of Ideas (~questions 15–27) first to finish mechanics fast, leaving generous time for dense passages.",
      "Stage 3 (Hard Module 2 Rung & Time Compression): Turn on Analytics -> Deep Analytics, drill any archetype averaging slower than 71s (R&W) or 95s (Math), and practice Hard Gauntlets at 0.85x or 0.75x clock speed so official Module 2 timing feels calm.",
    ],
    actionLabel: "Open Study Guides",
    targetView: "guides",
  },
  {
    id: "ai_and_privacy",
    badge: "100% Free AI + BYOK",
    title: "5. Free Web AI Skills vs. Optional Zero-Trust BYOK Vault",
    summary:
      "Open1600 gives you two ways to pair AI tutoring — completely free via web chats you already have, or directly inside the app with your own API key.",
    steps: [
      "Free Web AI Skills (No API Key Needed): Under AI Coach & Skills, click Gemini Web Skill, Claude Project, or ChatGPT Kit to download a ZIP containing SKILL.md plus your live scores, slowest archetypes, Desmos handbook, and active bank. Upload to gemini.google.com (Customize -> Skills), Claude Projects, or a Custom GPT.",
      "Two-Way Progress Sync: Type 'sync' at the end of a Gemini/Claude/ChatGPT chat to generate a SAT1600_SYNC JSON block, then paste it back into Open1600 to update your mastery bars, timing, and mistakes.",
      "Optional BYOK Vault: If you paste your own Gemini, OpenAI, or Anthropic API key to generate isomorphic verified variants or chat inside Open1600, keep it session-only (wiped on tab close) or lock it in your browser with PBKDF2-HMAC-SHA256 (250k rounds) + AES-GCM-256. Keys never touch any server disk or log.",
    ],
    actionLabel: "Open AI Coach & Skills",
    targetView: "gemini",
  },
  {
    id: "optional_imports",
    badge: "Optional Extras",
    title: "6. Optional College Board PDF Importing & Local Mode",
    summary:
      "Once you exhaust the built-in 500 starter questions, you can expand locally with unlimited official College Board PDFs without sharing files with any server.",
    steps: [
      "Visit satsuitequestionbank.collegeboard.org, choose SAT + each domain, check 'Exclude Active Questions' so Bluebook Practice Tests stay unspoiled, export with Answers & Rationales, and drop PDFs into Question Bank.",
      "On Vercel / web builds, pdfjs-dist parses those PDFs strictly inside browser memory. If you want high-DPI raster crops of geometric diagrams too, run Open1600 locally via ./start.sh (Python FastAPI + PyMuPDF).",
      "Toggle 'Non-Official Extra Hard' cleanly ON/OFF anytime — it stays OFF by default (500 active) and only adds the 32 original Hard Module 2 items (532 total) when explicitly enabled.",
    ],
    actionLabel: "Browse Question Bank",
    targetView: "library",
  },
];

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  // SAT Format & Scoring
  {
    id: "module_1",
    term: "Module 1 Cutoff (Routing Threshold)",
    category: "SAT Format & Scoring",
    shortDef: "Each SAT section starts with a mixed-difficulty Module 1 (27 R&W Qs in 32 min; 22 Math Qs in 35 min). Scoring roughly 65–70%+ unlocks the upper Hard Module 2; scoring lower routes to Standard Module 2 and caps your maximum section score around 650.",
    example: "To reach 750–800 on Math, protecting easy/medium Module 1 accuracy to clear the Hard Module 2 cutoff is mandatory.",
  },
  {
    id: "hard_module_2",
    term: "Hard Module 2",
    category: "SAT Format & Scoring",
    shortDef: "The adaptive upper-tier second module unlocked by strong Module 1 performance. Especially in the final 6–8 questions, it packs multi-step algebra, discriminant bounds, geometry scaling, and nuanced cross-text passages.",
  },
  {
    id: "std_module_2",
    term: "Standard Module 2",
    category: "SAT Format & Scoring",
    shortDef: "The lower adaptive second module assigned when Module 1 accuracy misses the cutoff. Questions stay mostly Easy/Medium, limiting the maximum scaled section score below 660 regardless of Module 2 perfection.",
  },
  {
    id: "seven_bars",
    term: "7-Bar Domain Scale (1/7 to 7/7)",
    category: "SAT Format & Scoring",
    shortDef: "College Board's Bluebook score report displays performance across 8 content domains using 7 filled bars: 1–2 = Easy / Foundations, 3–5 = Medium, 6–7 = Hard / 720–800 ceiling.",
  },
  {
    id: "eight_domains",
    term: "The 8 Official Digital SAT Domains",
    category: "SAT Format & Scoring",
    shortDef: "4 R&W domains (Information & Ideas, Craft & Structure, Expression of Ideas, Standard English Conventions) and 4 Math domains (Algebra, Advanced Math, Problem-Solving & Data Analysis, Geometry & Trigonometry).",
  },
  {
    id: "spr",
    term: "SPR (Student-Produced Response / Grid-In)",
    category: "SAT Format & Scoring",
    shortDef: "Free-response Math questions with no A–D choices (~25% of Math items). Answers accept reduced improper fractions ('7/4'), exact decimals ('1.75'), or negative numbers—never mixed numbers or symbols.",
  },
  {
    id: "time_budgets",
    term: "Official Timing Budgets (71s R&W · 95s Math)",
    category: "SAT Format & Scoring",
    shortDef: "Average seconds per question on the Digital SAT: 32 min / 27 Qs = 71s per R&W question; 35 min / 22 Qs = 95s per Math question. Open1600 compares your actual stopwatch speed against these exact benchmarks.",
  },
  {
    id: "exclude_active",
    term: "Exclude Active Questions (Hide Bluebook Active)",
    category: "SAT Format & Scoring",
    shortDef: "A filter checkbox on College Board's Question Bank and inside Open1600 that hides items duplicated in official Bluebook Practice Tests so your full-length practice scores stay uninflated.",
  },

  // Open1600 Features & Analytics
  {
    id: "archetypes_46",
    term: "46 Question Archetypes (A1–C3)",
    category: "Open1600 Features & Analytics",
    shortDef: "Specific, repeatable Digital SAT question patterns inside the 8 broad domains—for instance 'A2: Constant k for No/Infinite Solutions', 'M5: Discriminant', 'G7: Completing the Square Circles', or 'E5: Dangling Modifiers'.",
    example: "Instead of only seeing 'weak in Advanced Math', Open1600 shows you miss M5 Discriminant bounds specifically.",
  },
  {
    id: "speed_trap",
    term: "Accurate-but-Slow Bottleneck (Speed Trap)",
    category: "Open1600 Features & Analytics",
    shortDef: "An archetype where your accuracy is high (>=85%) yet your average time exceeds the SAT budget (>71s R&W or >95s Math). These hidden bottlenecks drain the clock on a real 1550+ attempt, leaving hard final questions rushed.",
  },
  {
    id: "conf_blindspot",
    term: "Confidence Blind Spot (Overconfident Misses)",
    category: "Open1600 Features & Analytics",
    shortDef: "Any question you marked 'Sure' before submitting that turned out wrong. Blind spots uncover tricky College Board traps you fell for confidently—highest priority to fix before test day.",
  },
  {
    id: "desmos_delta",
    term: "Desmos vs. Algebraic Speed Delta",
    category: "Open1600 Features & Analytics",
    shortDef: "Analytics comparison measuring your average solve speed and accuracy when using Desmos graphing vs doing hand algebra. Highlights topics where typing into Desmos saves 30–60 seconds.",
  },
  {
    id: "missing_to_1600",
    term: "Missing-to-1600 Prescriptions",
    category: "Open1600 Features & Analytics",
    shortDef: "Prioritized, clickable study actions computed from your accuracy gaps, slow-but-accurate speed traps, overconfident traps, and overdue mistake reviews—ordering what closes points to 1600 fastest.",
  },
  {
    id: "what_if_sim",
    term: "What-If Score Simulator",
    category: "Open1600 Features & Analytics",
    shortDef: "Interactive sliders on Overview showing in real time how raising specific domain bars (e.g., Algebra 2/7 -> 6/7) shifts your estimated R&W, Math, and 400–1600 total score.",
  },
  {
    id: "gauntlet_mode",
    term: "1600 Hard Gauntlet & 3-Lives Survival",
    category: "Open1600 Features & Analytics",
    shortDef: "A pure Hard-difficulty drill mode mimicking the toughest upper Module 2 items. Turn on '3-Lives Survival' inside Practice & Gauntlets to test accuracy streaks where 3 wrong answers end the run.",
  },
  {
    id: "speed_multiplier",
    term: "Clock Speed Multiplier (0.85x · 0.75x · 0.60x)",
    category: "Open1600 Features & Analytics",
    shortDef: "Reduces allotted module or drill timer duration proportionally (e.g., 0.75x gives 75% of official time) to force fast triage and build timing margin before exam morning.",
  },
  {
    id: "sm2_srs",
    term: "SM-2 Compressed Spaced Review (2h -> 8h -> 24h -> 72h)",
    category: "Open1600 Features & Analytics",
    shortDef: "Memory scheduling algorithm compressed for intensive 7–30 day SAT prep. Missed questions return sooner than mastered ones so fragile traps get reinforced before test day.",
  },
  {
    id: "non_official_gate",
    term: "Non-Official Extra Hard Opt-In Gate",
    category: "Open1600 Features & Analytics",
    shortDef: "Safety switch keeping the 32 supplemental extra-hard questions strictly hidden (`OFF`) by default across drills, Question Bank, and AI skill exports until you turn them ON yourself.",
  },

  // AI & Privacy
  {
    id: "skill_zip",
    term: "Multi-AI Skill Package (SKILL.md ZIP)",
    category: "AI & Privacy",
    shortDef: "A portable bundle tailored for Gemini Web, Claude Projects, or ChatGPT Custom GPTs containing SKILL.md rules, your current score profile, 46 archetypes, Desmos/Grammar handbooks, and question bank—zero API fees.",
  },
  {
    id: "sat1600_sync",
    term: "Two-Way Sync Block (SAT1600_SYNC)",
    category: "AI & Privacy",
    shortDef: "A compact JSON summary block generated when you ask Gemini, Claude, or ChatGPT to 'sync'. Pasting it back into Open1600 imports your chat attempts and missed questions into local analytics & spaced review.",
  },
  {
    id: "byok_vault",
    term: "Zero-Trust BYOK (Bring Your Own Key) Vault",
    category: "AI & Privacy",
    shortDef: "Optional browser locker for Gemini, OpenAI, or Anthropic API keys. Session-only mode keeps keys in `sessionStorage` until tab close; persistent mode encrypts keys locally with PBKDF2-HMAC-SHA256 (250k rounds) + AES-GCM-256.",
  },
  {
    id: "ai_proxy",
    term: "Stateless Proxy (/api/ai-proxy)",
    category: "AI & Privacy",
    shortDef: "Lightweight endpoint forwarding your encrypted-in-browser BYOK request headers purely in memory to Gemini/OpenAI/Anthropic—never logging, saving, or caching keys, with same-site & 64 KB body protections.",
  },
  {
    id: "isomorphic_variant",
    term: "Verified Isomorphic Variant",
    category: "AI & Privacy",
    shortDef: "A freshly re-skinned practice problem keeping the exact SAT archetype, difficulty, and trap logic while changing numbers, entities, and scenarios—checked structurally for balanced LaTeX, 4 unique choices, and single valid answer.",
  },

  // Core Math & R&W Concepts
  {
    id: "system_inf_no",
    term: "No Solution vs. Infinitely Many Solutions",
    category: "Core Math & R&W Concepts",
    shortDef: "For two lines `A1x + B1y = C1` and `A2x + B2y = C2`: No Solution (parallel) means `A1/A2 = B1/B2 != C1/C2`; Infinite Solutions (identical line) means `A1/A2 = B1/B2 = C1/C2`.",
  },
  {
    id: "discriminant",
    term: "Discriminant (b^2 - 4ac)",
    category: "Core Math & R&W Concepts",
    shortDef: "The quantity under the quadratic formula radical deciding real solution count: `> 0` gives 2 distinct real roots, `= 0` gives exactly 1 real root (tangency), `< 0` gives 0 real solutions.",
  },
  {
    id: "vietas",
    term: "Vieta's Formulas (Sum & Product of Roots)",
    category: "Core Math & R&W Concepts",
    shortDef: "For any quadratic `ax^2 + bx + c = 0`, the sum of solutions is always `-b/a` and the product of solutions is `c/a`—letting you answer root sums without factoring or quadratic formula.",
  },
  {
    id: "extraneous_root",
    term: "Extraneous Solution",
    category: "Core Math & R&W Concepts",
    shortDef: "A candidate number produced by squaring both sides (or clearing fractions) that fails when plugged back into the original equation—such as making `\\sqrt{expr}` equal a negative right side or making a denominator zero.",
  },
  {
    id: "regression_tilde",
    term: "Desmos Regression (~)",
    category: "Core Math & R&W Concepts",
    shortDef: "Using tilde (`~`) instead of equals (`=`) in Desmos with lists or table columns (e.g., `y_1 ~ m x_1 + b` or `y_1 ~ a x_1^2 + b x_1 + c`) to fit exact lines, quadratics, or exponential curves instantly.",
  },
  {
    id: "circle_std",
    term: "Circle Standard Form & Completing the Square",
    category: "Core Math & R&W Concepts",
    shortDef: "`(x - h)^2 + (y - k)^2 = r^2` has center `(h, k)` (flip the signs!) and radius `r = \\sqrt{RHS}`. On expanded `x^2 + dx + y^2 + ey = c`, halve and square `d/2` and `e/2` and add both squares to `c`.",
  },
  {
    id: "complementary_trig",
    term: "Complementary Angle Trig (sin x = cos(90 - x))",
    category: "Core Math & R&W Concepts",
    shortDef: "In any right triangle, the two acute angles `A` and `B` satisfy `A + B = 90°`, so `sin(A) = cos(B)` and `cos(A) = sin(B)`. When `sin(f(x)) = cos(g(x))` for acute angles, set `f(x) + g(x) = 90`.",
  },
  {
    id: "scaling_k",
    term: "Similar Shape Scaling (k, k^2, k^3)",
    category: "Core Math & R&W Concepts",
    shortDef: "When linear lengths (sides, perimeter, radius) multiply by scale factor `k`, surface/planar areas multiply by `k^2` and 3D volumes or same-density weights multiply by `k^3`.",
  },
  {
    id: "residual",
    term: "Line of Best Fit & Residual",
    category: "Core Math & R&W Concepts",
    shortDef: "A residual measures vertical prediction error: `Residual = y_observed - y_predicted`. Positive residuals sit ABOVE the line; negative residuals sit BELOW the line.",
  },
  {
    id: "margin_error",
    term: "Margin of Error & Plausible Interval",
    category: "Core Math & R&W Concepts",
    shortDef: "True population estimates sit inside `[estimate - ME, estimate + ME]`. Increasing random sample size `n` by factor 4 cuts margin of error by `\\sqrt{4} = 2` (it never proves individual certainty).",
  },
  {
    id: "sampling_vs_assign",
    term: "Random Sampling vs. Random Assignment",
    category: "Core Math & R&W Concepts",
    shortDef: "Random sampling from a population lets results GENERALIZE to that group. Random assignment into treatment/control groups lets studies claim CAUSE-AND-EFFECT (neither replaces the other!).",
  },
  {
    id: "ic_dc_boundaries",
    term: "Sentence Boundaries (IC vs. DC)",
    category: "Core Math & R&W Concepts",
    shortDef: "An Independent Clause (IC) can stand alone as a sentence; a Dependent Clause (DC) starts with a subordinator ('although', 'because', 'when'). Join `IC + IC` with period, semicolon, colon (explanatory), or comma + FANBOYS—never a bare comma alone (comma splice).",
  },
  {
    id: "appositive_punct",
    term: "Essential vs. Nonessential Modifiers",
    category: "Core Math & R&W Concepts",
    shortDef: "Phrases renaming a specific noun or pausing flow can be lifted out without breaking grammar if enclosed in matching marks (2 commas OR 2 em-dashes—never mix one comma with one dash). Essential identifiers with no determiner ('physicist Marie Curie') take zero commas.",
  },
  {
    id: "dangling_modifier",
    term: "Dangling / Misplaced Opening Modifier",
    category: "Core Math & R&W Concepts",
    shortDef: "Whenever a sentence opens with a descriptive phrase + comma ('Built in 1890, ____'), the noun immediately after the comma MUST be the exact person or object doing/receiving that opening description.",
  },
  {
    id: "one_inch_rule",
    term: "The 1-Inch Reading Rule (No Outside Assumptions)",
    category: "Core Math & R&W Concepts",
    shortDef: "Every correct SAT Reading answer stays strictly within what is printed in the short passage—never pick an option simply because it sounds plausible or morally agreeable in real life.",
  },
  {
    id: "rhetorical_synth",
    term: "Rhetorical Synthesis (Goal-First Strategy)",
    category: "Core Math & R&W Concepts",
    shortDef: "Read the question's specific goal statement FIRST before touching bullet notes. Eliminate factually true choices drawn from the notes that ignore the exact requested relationship (e.g., comparison vs. limitation).",
  },
];

export const RUNNER_SHORTCUTS: ShortcutEntry[] = [
  { key: "A / B / C / D", action: "Select MCQ choice", details: "Instant single-key option selection during multiple-choice questions." },
  { key: "Enter", action: "Check Answer / Advance", details: "Submits your selected MCQ or typed SPR answer; press again to go next." },
  { key: "← / → Arrows", action: "Previous / Next Question", details: "Navigate cleanly between questions inside an active module or drill." },
  { key: "F", action: "Flag for Review", details: "Marks tricky or >75s questions to revisit on Pass 2." },
  { key: "D", action: "Toggle Desmos Drawer", details: "Opens or closes the live Desmos Graphing Calculator beside your prompt." },
  { key: "R", action: "Highlight Selected R&W Text", details: "Highlights any selected passage sentence during Reading & Writing questions." },
  { key: "Cmd+K / Ctrl+K", action: "Quick Jump Command Palette", details: "Instant search across all 46 archetypes, study guides, Desmos tricks, and views." },
];
