import type { ResourceItem, StudyGuideLesson, TrapGuide } from "../types";

export const STUDY_GUIDES: StudyGuideLesson[] = [
  {
    id: "guide_boundaries",
    section: "reading_writing",
    domain_id: "standard_english",
    domain_name: "Standard English Conventions",
    title: "Clause Boundaries & Punctuation in 10 Seconds",
    target_time: "25s / Q",
    core_idea:
      "Replace choices visually with a period or test independent clauses (IC) before touching semicolons, colons, or commas.",
    steps: [
      "Split the sentence at the blank: test Left side (IC or DC?) and Right side (IC or DC?).",
      "Only 4 ways join IC + IC: `.`, `;`, `, FANBOYS`, or `:` (when right clarifies left).",
      "Cross out `; however,` traps — conjunctive adverbs (`however`, `therefore`, `moreover`) need `;` or `.` before them when joining ICs.",
      "Before a `:`, EVERYTHING must form a complete standalone sentence.",
    ],
    worked_example:
      "`The probe reached orbit in June; however, data collection began in August.` (Two complete clauses require `; however,`, not `, however,`).",
    quick_trap:
      "Put a period where a semicolon sits. If either side fails as a standalone sentence, eliminate the semicolon option immediately.",
    drill_archetypes: ["E1", "E2"],
  },
  {
    id: "guide_verbs_modifiers",
    section: "reading_writing",
    domain_id: "standard_english",
    domain_name: "Standard English Conventions",
    title: "Subject-Verb, Modifiers & Verb Finity",
    target_time: "25s / Q",
    core_idea:
      "Cross out all prepositional phrases and commas around the noun to uncover the true subject, or check the first noun after an opening comma.",
    steps: [
      "Strike `of ...`, `in ...`, `along with ...`, and `, nonessential ,` between noun and verb.",
      "Check 3-vs-1 singular/plural option pattern among answer verbs.",
      "Every independent sentence needs at least one conjugated main verb (`studied`), never just a participle (`studying` / `to study`).",
      "Opening phrase trap: `Having calibrated the mirror, the team [NOT the telescope] recorded...`",
    ],
    worked_example:
      "`Beneath the basalt layers of the canyon lies an untouched aquifer.` (Inverted subject is singular `aquifer` -> `lies`).",
    quick_trap:
      "Never pick `-ing` when the clause lacks a finite helping verb.",
    drill_archetypes: ["E3", "E4", "E5"],
  },
  {
    id: "guide_transitions_synthesis",
    section: "reading_writing",
    domain_id: "expression_ideas",
    domain_name: "Expression of Ideas",
    title: "Transitions (4-Bucket) & Rhetorical Synthesis",
    target_time: "30s / Q",
    core_idea:
      "Predict the relationship between Sentence 1 and Sentence 2 first; for synthesis, read the question goal BEFORE reading bullets.",
    steps: [
      "Read Sentence 1 -> Sentence 2 cleanly ignoring options and label: Add (`+`), Contrast (`vs`), Cause-Effect (`->`), or Example (`ex`).",
      "Eliminate synonymous twins (`consequently` vs `as a result`) simultaneously.",
      "For notes synthesis, underline the EXACT goal constraint (e.g. `contrast the duration`, `introduce the method to unfamiliar readers`) and eliminate any choice missing that constraint even if factually true.",
    ],
    worked_example:
      "If both Sentence 1 and Sentence 2 give evidence for the same claim without opposition -> pick Continuer (`moreover`/`furthermore`), not `however`.",
    quick_trap:
      "Never reject a synthesis option because it sounds brief — only judge whether it strictly satisfies every phrase of the prompt.",
    drill_archetypes: ["X1", "X2"],
  },
  {
    id: "guide_rw_hard_logic",
    section: "reading_writing",
    domain_id: "info_ideas",
    domain_name: "Information and Ideas",
    title: "Words in Context & Hard Module 2 Inferences",
    target_time: "55s / Q",
    core_idea:
      "Read for structural contrast/restatement cues and stick strictly within the '1-inch boundary' of what the passage proves.",
    steps: [
      "Circle colons (`:`), `although`, `whereas`, or `rather than` to lock the exact charge (`+`/`-`) before peeking at vocabulary choices.",
      "Learn secondary academic meanings (`check` = restrain, `qualify` = limit, `credit` = attribute, `pedestrian` = ordinary).",
      "For data/graph questions, check axes/units first (`%` vs count) and discard true numbers that don't support the cited researcher's claim.",
    ],
    worked_example:
      "`Rather than offering a sweeping condemnation, her essay ____ only two minor assumptions.` -> predicts `checks`/`moderates`/`qualifies`.",
    quick_trap:
      "Avoid extreme absolutes (`proves`, `always`, `entirely`, `sole reason`) unless explicitly stated in the passage.",
    drill_archetypes: ["I1", "I2", "I3", "I4", "C1", "C2", "C3"],
  },
  {
    id: "guide_linear_systems",
    section: "math",
    domain_id: "algebra",
    domain_name: "Algebra",
    title: "Linear Equations, Systems & Infinite/No Solutions",
    target_time: "50s / Q",
    core_idea:
      "Match slopes & y-intercepts directly, or graph both lines in Desmos (`~` for regression, sliders for constants) in under 20 seconds.",
    steps: [
      "No solution = same slope (`a1/a2 = b1/b2`), DIFFERENT constant ratio (`!= c1/c2`).",
      "Infinitely many solutions = EVERY ratio identical (`a1/a2 = b1/b2 = c1/c2`).",
      "Perpendicular line = negative reciprocal slope (`m2 = -1/m1`).",
      "Word problems: check if the question asks for `x + y`, `2x`, or slope `m` instead of just `x`.",
    ],
    worked_example:
      "`3x + ky = 12` and `6x - 8y = 24`: no solution requires `3/6 = k/(-8)` -> `k = -4`, AND check `12/24 = 1/2` (Wait: same ratio gives infinite solutions, so pick a different constant).",
    quick_trap:
      "When infinitely many solutions makes two equations proportional, check the constant ratio too — matching constants gives infinite, mismatched gives zero.",
    drill_archetypes: ["A1", "A2", "A3", "A4", "A5"],
  },
  {
    id: "guide_quadratics_exp",
    section: "math",
    domain_id: "advanced_math",
    domain_name: "Advanced Math",
    title: "Quadratics, Discriminant & Exponential Growth",
    target_time: "65s / Q",
    core_idea:
      "Know Vieta's sum/product shortcuts and discriminant `b^2 - 4ac`, and always separate factor (`1.08`) from rate (`+8%`) in exponentials.",
    steps: [
      "Sum of solutions of `ax^2 + bx + c = 0` is `-b/a`; product is `c/a`; vertex x is `-b/(2a)`.",
      "`b^2 - 4ac > 0` (2 real), `= 0` (1 tangent/repeated real), `< 0` (0 real).",
      "For `a(1 + r)^(t/k)`: every `k` units of time multiplies by `(1 + r)` — read `t/k` denominator carefully!",
      "In Desmos, graph the left and right sides as `y = ...` or regress `y_1 ~ a x_1^2 + b x_1 + c` to recover `a, b, c` instantly.",
    ],
    worked_example:
      "`V(t) = 1200(1.15)^(t/4)` grows by **15% every 4 years** (not 15% per year!).",
    quick_trap:
      "Negative growth `r = -12%` means factor `(1 - 0.12) = 0.88`, NOT `0.12`.",
    drill_archetypes: ["M1", "M2", "M3", "M4", "M5", "M6", "M7", "M8"],
  },
  {
    id: "guide_psda_percent",
    section: "math",
    domain_id: "problem_solving",
    domain_name: "Problem-Solving and Data Analysis",
    title: "Percents, Two-Way Tables, Stats & Study Validity",
    target_time: "55s / Q",
    core_idea:
      "Lock the exact denominator (`more than B` divides by `B`) and isolate random sampling (generalizes) vs random assignment (causation).",
    steps: [
      "Sequential changes: `+20%` then `-20%` = `1.20 * 0.80 = 0.96` (`-4%`, never `0%`).",
      "Conditional table probability: read `Given that...` / `Of those who...` first -> restrict denominator to THAT row/column only.",
      "Outlier removal: removing one extreme high value shifts Mean down strongly, often leaves Median unchanged, and reduces Standard Deviation.",
      "Generalizable to population ONLY if randomly sampled from that population; Causation ONLY if randomly assigned to treatment vs control.",
    ],
    worked_example:
      "`mean([12, 14, 15, 19, 25])` and `stdev([12, 14, 15, 19, 25])` run directly inside Desmos.",
    quick_trap:
      "Voluntary survey of 5,000 subscribers proves neither population prevalence nor cause-and-effect.",
    drill_archetypes: ["S1", "S2", "S3", "S4", "S5", "S6", "S7"],
  },
  {
    id: "guide_geo_trig",
    section: "math",
    domain_id: "geometry_trig",
    domain_name: "Geometry and Trigonometry",
    title: "Circles, Trig Cofunctions & k^2 / k^3 Scaling",
    target_time: "70s / Q",
    core_idea:
      "Complete the square on circles, use `sin(A) = cos(90 - A)` in right triangles, and square/cube linear scale ratios.",
    steps: [
      "Circle `x^2 + dx + y^2 + ey = f`: add `(d/2)^2 + (e/2)^2` to `f` to get `r^2` (NOT `r`!).",
      "Always verify if an equation starts with `2x^2 + 2y^2...` — divide everything by `2` BEFORE completing the square.",
      "Right triangles: complementary acute angles `A + B = 90°` imply `sin(A) = cos(B)` and `tan(A) = 1 / tan(B)`.",
      "Scaling: linear scale factor `k` -> Area scales `k^2`, Volume scales `k^3`.",
    ],
    worked_example:
      "Two similar cylinders have heights `3` and `9` (`k = 3`). If smaller volume is `10\\pi`, larger volume is `10\\pi * 3^3 = 270\\pi`.",
    quick_trap:
      "Forgetting to take the square root of `r^2` (or forgetting to divide out leading coefficient `c` before completing the square).",
    drill_archetypes: ["G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8"],
  },
];

export const TOP_12_SAT_TRAPS: TrapGuide[] = [
  {
    id: "trap_comma_splice",
    section: "reading_writing",
    name: "The ', however,' Comma Splice",
    how_it_tricks_you: "`IC, however, IC` sounds right when spoken aloud.",
    how_to_beat_it: "Conjunctive adverbs (`however`, `therefore`, `nevertheless`) are NOT FANBOYS — use `; however,` or `. However,`.",
  },
  {
    id: "trap_dangling_mod",
    section: "reading_writing",
    name: "Possessive Subject after Opening Modifier",
    how_it_tricks_you: "`Known for sweeping landscapes, Ansel Adams's photographs...` puts Adams inside a possessive.",
    how_to_beat_it: "Wait for the exact noun right after the comma — `Ansel Adams` himself must follow the comma.",
  },
  {
    id: "trap_no_finite_verb",
    section: "reading_writing",
    name: "Fragment Wrapped in '-ing' Participle",
    how_it_tricks_you: "Long sentences disguise missing main verbs (`Scientists studying glaciers melting faster.`).",
    how_to_beat_it: "Confirm at least one conjugated main verb (`studied`, `demonstrate`) exists outside relative/participial clauses.",
  },
  {
    id: "trap_rw_true_not_goal",
    section: "reading_writing",
    name: "Factually True Bullet Ignoring Prompt Goal",
    how_it_tricks_you: "Three Rhetorical Synthesis choices use real facts from the notes.",
    how_to_beat_it: "Score ONLY against the question sentence (`emphasize a similarity`, `explain how X differs from Y`).",
  },
  {
    id: "trap_quant_mismatch",
    section: "reading_writing",
    name: "Graph Number Doesn't Match Claim",
    how_it_tricks_you: "Choice cites real numbers from the table that contradict the claim's direction.",
    how_to_beat_it: "Check axis units (`thousands`, `%`) and compare BEFORE choosing.",
  },
  {
    id: "trap_secondary_vocab",
    section: "reading_writing",
    name: "Common Word in Secondary Academic Meaning",
    how_it_tricks_you: "Uses everyday words like `check`, `coin`, `credit`, `qualify`, or `pedestrian` formally.",
    how_to_beat_it: "Ignore the everyday noun meaning and test whether `restrain`, `invent`, `attribute`, or `limit` fits tone.",
  },
  {
    id: "trap_target_expr",
    section: "math",
    name: "Solving for x When Asked for 2x - 5",
    how_it_tricks_you: "Choice B equals `x`, waiting to catch rushed test takers.",
    how_to_beat_it: "Underline the final target phrase (`What is 3x + 1?`) BEFORE computing.",
  },
  {
    id: "trap_percent_base",
    section: "math",
    name: "Wrong Denominator in 'Percent Greater Than'",
    how_it_tricks_you: "Dividing `(B - A)` by the wrong number (`B` instead of `A`).",
    how_to_beat_it: "'Percent greater than A' ALWAYS puts `A` in the denominator: `(B - A) / A`.",
  },
  {
    id: "trap_circle_r2",
    section: "math",
    name: "Answering r^2 Instead of r (or Diameter)",
    how_it_tricks_you: "Right-hand side of circle equation gives `r^2`, and an option lists `r^2` directly.",
    how_to_beat_it: "Complete the square cleanly, divide out any leading coefficient, take sqrt for `r`, and check if diameter `2r` is asked.",
  },
  {
    id: "trap_extrapolated_root",
    section: "math",
    name: "Extraneous Radical / Rational Solution",
    how_it_tricks_you: "Squaring both sides introduces a negative solution that fails `sqrt(x + 6) = x`.",
    how_to_beat_it: "Graph Left Side `y = ...` and Right Side `y = ...` in Desmos — intersections NEVER include extraneous roots.",
  },
  {
    id: "trap_unit_scaling",
    section: "math",
    name: "Linear Scale k Applied to Area or Volume",
    how_it_tricks_you: "Doubling edge length doubles area `x2` in wrong options instead of `x4` / `x8`.",
    how_to_beat_it: "Lengths = `k`, Areas = `k^2`, Volumes = `k^3`.",
  },
  {
    id: "trap_desmos_radians",
    section: "math",
    name: "Radians vs Degrees Mode Slip",
    how_it_tricks_you: "`sin(30)` in Radians returns `-0.988` instead of `0.5`.",
    how_to_beat_it: "Open Desmos Wrench -> check whether problem uses degrees `°` or radians `pi`.",
  },
];

export const DESMOS_DECISION_TREE = [
  {
    trigger: "Linear system / intersection / inequalities",
    useDesmos: true,
    why: "Graph both equations -> click intersection or shaded feasible region in <10s.",
  },
  {
    trigger: "Table of points, exponential curve, or unknown constant a, b, c",
    useDesmos: true,
    why: "Enter table (x_1, y_1) and regress `y_1 ~ a x_1^2 + b x_1 + c` -> exact parameters immediately.",
  },
  {
    trigger: "Equivalent algebraic expression with A–D choices",
    useDesmos: true,
    why: "Set `x_1 = [1.3, 2.7, 4.1]` and verify which choice yields `[0, 0, 0]` difference.",
  },
  {
    trigger: "Radical or rational equation with possible extraneous root",
    useDesmos: true,
    why: "Graph LHS and RHS separately — Desmos only intersects at true valid solutions.",
  },
  {
    trigger: "Simple 1-step arithmetic or conceptual percent / geometry theorem",
    useDesmos: false,
    why: "Faster mentally (`sin(A) = cos(90 - A)` or `% * base`) — don't type unnecessarily.",
  },
];

export const TEST_DAY_CHECKLIST = [
  "Leave active Bluebook Practice Tests unspoiled until ready to benchmark under real test timing.",
  "Use 2-Pass Pacing: cap R&W Pass 1 at 65s/question and Math Pass 1 at 85s/question; flag hard slowdowns and return cleanly.",
  "Check Desmos Wrench icon for Degrees vs Radians BEFORE entering any trig calculation.",
  "On R&W questions, answer Standard English Conventions + Transitions fast (Q15–27 first or reverse order), bank time for long inferences.",
  "Before selecting any final math answer, verify what the prompt actually asks (`x` vs `2x`, radius vs diameter, increase vs final total).",
  "Avoid late cramming the night before — light rule review + 8+ hours sleep protects focus in Hard Module 2.",
];

export const FREE_SAT_RESOURCES: ResourceItem[] = [
  {
    category: "Official",
    title: "College Board Bluebook™ Practice App",
    url: "https://bluebook.collegeboard.org/",
    cost: "Free",
    why_useful: "Official computer-adaptive full-length Digital SAT practice tests with the exact test-day interface.",
  },
  {
    category: "Official",
    title: "Official SAT Suite Educator Question Bank",
    url: "https://satsuitequestionbank.collegeboard.org/",
    cost: "Free",
    why_useful: "Thousands of official College Board questions exportable by domain and difficulty (remember to check 'Exclude Active Questions' and drop PDFs into Open1600 Question Bank).",
  },
  {
    category: "Official",
    title: "Khan Academy Official Digital SAT Prep",
    url: "https://www.khanacademy.org/test-prep/digital-sat",
    cost: "Free",
    why_useful: "Free topic lessons across all Reading & Writing and Math skills partnered with College Board.",
  },
  {
    category: "Desmos & Math",
    title: "Desmos College Board Test-Mode Graphing Calculator",
    url: "https://www.desmos.com/testing/cb-digital-sat/graphing",
    cost: "Free",
    why_useful: "Exact version of the Desmos graphing calculator embedded inside Bluebook on test day.",
  },
  {
    category: "Desmos & Math",
    title: "Tutorllini Test Prep — Digital SAT Desmos Playlist",
    url: "https://www.youtube.com/results?search_query=tutorllini+digital+sat+desmos+course",
    cost: "Free",
    why_useful: "Clear walkthroughs of regression, sliders, and list tricks used to save 10+ minutes on Math Module 2.",
  },
  {
    category: "Desmos & Math",
    title: "John Jung Math — Hard Module 2 & Desmos Strategies",
    url: "https://www.youtube.com/results?search_query=john+jung+digital+sat+desmos",
    cost: "Free",
    why_useful: "High-difficulty Module 2 math techniques and pacing breakdowns.",
  },
  {
    category: "Reading & Writing",
    title: "The Critical Reader — Digital SAT Grammar & Punctuation Rules",
    url: "https://thecriticalreader.com/complete-sat-grammar-rules/",
    cost: "Free",
    why_useful: "Concise reference sheet covering clause boundaries, modifiers, and verb agreement rules.",
  },
  {
    category: "Strategy & Community",
    title: "r/Sat Community & Megathreads",
    url: "https://www.reddit.com/r/Sat/",
    cost: "Free",
    why_useful: "Student score-jump breakdowns, Hard Module 2 discussions, and peer study advice.",
  },
  {
    category: "Strategy & Community",
    title: "1600.io Tools & Strategy Resources",
    url: "https://1600.io/",
    cost: "Freemium",
    why_useful: "In-depth conceptual SAT math analysis and answer-trap breakdowns (free introductory tools available).",
  },
];
