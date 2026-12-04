export interface DesmosChapter {
  id: string;
  badge: string;
  title: string;
  summary: string;
  whenToUse: string;
  desmosSyntax: string[];
  howToReadOutput: string;
  workedExample: {
    prompt: string;
    steps: string[];
    answer: string;
  };
  watchOut: string;
  drillParams: Record<string, unknown>;
}

export interface SatTrickCard {
  id: string;
  section: "math" | "reading_writing";
  domainId: string;
  domainName: string;
  title: string;
  whenToUse: string;
  exactRule: string;
  stepByStep: string[];
  trapToAvoid: string;
  workedExample: string;
  drillParams: Record<string, unknown>;
}

export const DESMOS_GUIDE_CHAPTERS: DesmosChapter[] = [
  {
    id: "desmos_read_xy",
    badge: "MUST KNOW FIRST",
    title: "How to Read Any Desmos Intersection — e.g. (24, 23)",
    summary:
      "Clicking a grey dot at an intersection always shows (x, y). Half of Desmos mistakes happen from typing the wrong coordinate (24 vs 23) or forgetting the question asked for something like x + y, y - x, or 3x.",
    whenToUse: "Whenever two lines, curves, or y = [target] cross on the graph and you see an ordered pair like (24, 23).",
    desmosSyntax: [
      "y = 2x - 25",
      "y = x - 1",
      "Click grey dot -> (24, 23)",
      "Check: 24 is x, 23 is y!",
    ],
    howToReadOutput:
      "The FIRST number in (24, 23) is ALWAYS the horizontal axis variable (usually x — or t if you graphed with x standing in for t). The SECOND number (23) is ALWAYS the vertical axis y (or f(x) output, cost, height, or second equation variable). Re-read the final 8 words of the question before typing your grid-in!",
    workedExample: {
      prompt:
        "A store sells notebooks x and pens y. 2x + 3y = 117 and x - y = 1. Desmos intersection of the two lines is (24, 23). What should you enter if the prompt asks for (a) notebooks x, (b) pens y, (c) total items x + y, or (d) y - x?",
      steps: [
        "1. First coordinate x = 24 (horizontal axis = notebooks).",
        "2. Second coordinate y = 23 (vertical axis = pens).",
        "3. If prompt asks 'how many notebooks were sold?' -> enter 24.",
        "4. If prompt asks 'what is the value of y?' -> enter 23.",
        "5. If prompt asks 'how many total items x + y?' -> enter 24 + 23 = 47.",
        "6. If Desmos uses f(x) = [expression] intersecting y = 23 at (24, 23): x = 24 is the INPUT that makes f(x) equal 23!",
      ],
      answer: "Read carefully: x = 24, y = 23, x + y = 47 — never assume x is automatically the answer!",
    },
    watchOut:
      "If the problem uses letters other than x and y (like a and b, or w and p), Desmos CANNOT graph lines unless you rename them x and y. Write down on paper 'a -> x, b -> y' before typing!",
    drillParams: {
      mode: "practice",
      section: "math",
      archetype_codes: ["A2", "A7"],
      limit: 10,
      title: "Desmos Intersections & Systems Drill",
    },
  },
  {
    id: "desmos_regression",
    badge: "~ REGRESSION PLAYBOOK",
    title: "Master Tilde (~) Regressions: Find Constants in 15 Seconds",
    summary:
      "Using ~ instead of = tells Desmos to fit unknown constants (m, b, a, h, k, p) to a table of points OR across a test list X = [1, 2, 3, 4, 5].",
    whenToUse:
      "Any table of (x, y) values, 'equivalent expression for all x' (with constants a, b, c), vertex/factored quadratic with 3 points, or exponential growth data.",
    desmosSyntax: [
      "y1 ~ m*x1 + b",
      "y1 ~ a*(x1 - h)^2 + k",
      "y1 ~ a * b^x1",
      "X = [1, 2, 3, 4, 5]",
      "L(X) ~ R(X)",
    ],
    howToReadOutput:
      "Check R^2 = 1 underneath the expression box — that proves an exact match. Look at the PARAMETERS list (e.g., a = 3, b = -5) directly inside the same expression box. Caution: NEVER use x or y as parameter names! Use x1, y1 (from a table) or capitals like X1.",
    workedExample: {
      prompt:
        "If (2x + 3)(ax - 4) = 10x^2 + bx - 12 is true for all values of x, find a + b.",
      steps: [
        "Line 1: Type X = [1, 2, 3, 4, 5] (creates a 5-point list so Desmos solves an identity across all x).",
        "Line 2: Type (2X + 3)(a*X - 4) ~ 10X^2 + b*X - 12.",
        "Desmos instantly outputs parameters: a = 5, b = 7 with R^2 = 1.",
        "Line 3: Type a + b -> Desmos outputs 12.",
      ],
      answer: "a = 5, b = 7, so a + b = 12 (zero factoring needed).",
    },
    watchOut:
      "Never name a constant e (Euler's number), i, x, or y inside ~ regressions — Desmos reserves those. Use p, q, k, a, b, c, m instead!",
    drillParams: {
      mode: "practice",
      section: "math",
      archetype_codes: ["M2", "M3", "M5"],
      limit: 10,
      title: "Desmos ~ Regressions Practice",
    },
  },
  {
    id: "desmos_log_mode",
    badge: "EXPONENTIAL RULE",
    title: "Exponential Regressions & SAT 'Log Mode' Checkbox",
    summary:
      "Whenever you run y1 ~ a * b^x1 on real exponential tables or two points (x1, y1), Desmos defaults differently unless you know how it fits parameters.",
    whenToUse: "Fitting y = a(b)^x or f(x) = a(1 + r)^t to a 2-point table or 3+ data points.",
    desmosSyntax: [
      "+ Add Table (x1, y1)",
      "y1 ~ a * b^x1",
      "Check 'Log Mode' for noisy fit; exact for 2 points gives R^2 = 1",
    ],
    howToReadOutput:
      "Read a as the initial value at x = 0 (y-intercept), and b as the multiplier per 1-unit increase in x. Percent growth rate r = b - 1 (or decay r = 1 - b).",
    workedExample: {
      prompt: "An exponential function passes through (1, 12) and (3, 108). Find f(0).",
      steps: [
        "Add a Table with x1 = [1, 3] and y1 = [12, 108].",
        "Type y1 ~ a * b^x1 in line 2.",
        "Wait: b can look negative if domain restricts — force positive base or note SAT exponentials always have b > 0, or add condition a * b^x1 with Log Mode checked!",
        "Desmos gives a = 4, b = 3. Since a is the initial value at x = 0, f(0) = 4.",
      ],
      answer: "f(0) = 4 (and b = 3).",
    },
    watchOut:
      "If exponent is x/4 instead of x, either write y1 ~ a * b^(x1/4) or carefully convert base b_4 = b^(1/4). Match the prompt's exponent exactly inside your ~ model!",
    drillParams: {
      mode: "practice",
      section: "math",
      archetype_codes: ["M7"],
      limit: 10,
      title: "Exponential Models & Desmos Fit",
    },
  },
  {
    id: "desmos_sliders_parameters",
    badge: "SLIDER TRICK",
    title: "Instant Answers for 'No Solution', 'Infinite Solutions', & 'Tangent'",
    summary:
      "Turn mystery constants (k, c, m) into Desmos Sliders so you can visually match parallel lines (no solution), identical lines (infinite), or a line touching a parabola once (discriminant = 0).",
    whenToUse: "Any equation with parameter k asking 'for what value of k does the system have no solution / 1 solution?'",
    desmosSyntax: [
      "y = k*x + 5",
      "3x - 2y = 8",
      "Drag slider k until lines never cross (parallel)",
      "Or for quadratic tangent: drag k until line touches vertex/edge at 1 dot",
    ],
    howToReadOutput:
      "Look at the slider value k = ... when the two curves achieve the geometric condition (parallel = same slope, different y-intercept -> 0 intersections; tangent = 1 intersection dot).",
    workedExample: {
      prompt: "y = x^2 - 6x + 11 and y = 2x + k intersect at exactly ONE point. Find k.",
      steps: [
        "Line 1: y = x^2 - 6x + 11",
        "Line 2: y = 2x + k -> click 'add slider k'",
        "Adjust slider k until the straight line kisses the parabola at exactly one point (-5 gives 1 intersection at (4, 3)).",
      ],
      answer: "k = -5 (intersection at (4, 3)). Algebra check: x^2 - 8x + (11 - k) = 0 -> (-8)^2 - 4(1)(11 - k) = 0 -> 64 = 44 - 4k -> k = -5.",
    },
    watchOut:
      "Always zoom out after moving a slider if 'no intersection' looks true on screen — make sure they don't cross far off-screen! For exact fraction sliders, combine with regression or set Step: 0.25.",
    drillParams: {
      mode: "practice",
      section: "math",
      archetype_codes: ["A8", "M4"],
      limit: 10,
      title: "No-Solution & Tangent Systems",
    },
  },
  {
    id: "desmos_circles",
    badge: "CIRCLE HACKS",
    title: "Circles Without Completing the Square",
    summary:
      "Graph unfactored circles like x^2 + 6x + y^2 - 10y = 2 directly in Desmos! Click the extreme top/bottom/left/right dots to read center and radius visually.",
    whenToUse: "Any circle in expanded x^2 + ax + y^2 + by = c form asking for center (h, k), radius r, or tangent points.",
    desmosSyntax: [
      "x^2 + 6x + y^2 - 10y = 2",
      "Plot candidate center: (-3, 5)",
      "Check radius = (top_y - bottom_y) / 2",
    ],
    howToReadOutput:
      "If top point is (-3, 11) and bottom is (-3, -1): center x is -3, center y = (11 + (-1))/2 = 5, radius = (11 - (-1))/2 = 6!",
    workedExample: {
      prompt: "What is the radius of x^2 - 8x + y^2 + 4y = 5?",
      steps: [
        "Type x^2 - 8x + y^2 + 4y = 5 into Desmos.",
        "Check vertical extrema (dots with x = 4): top is (4, 3), bottom is (4, -7).",
        "Diameter = 3 - (-7) = 10 -> Radius r = 10 / 2 = 5.",
      ],
      answer: "Center (4, -2), Radius = 5.",
    },
    watchOut:
      "Watch signs on (x - h)^2 + (y - k)^2 = r^2! A plotted center at (4, -2) becomes (x - 4)^2 + (y + 2)^2 = 25.",
    drillParams: {
      mode: "practice",
      section: "math",
      domain_ids: ["geometry_trig"],
      archetype_codes: ["G6"],
      limit: 8,
      title: "Circles & Desmos Geometry",
    },
  },
  {
    id: "desmos_stats_trig",
    badge: "BUILT-IN STATS & TRIG",
    title: "mean(), median(), stdev(), & Degrees vs. Radians",
    summary:
      "Desmos computes mean, median, and standard deviation of any data list in 3 seconds AND has a wrench toggle for Degrees vs. Radians.",
    whenToUse: "Lists/dotplots/histograms asking for mean/median/spread comparison, or any sin/cos/tan calculation.",
    desmosSyntax: [
      "A = [10, 12, 12, 15, 20]",
      "mean(A)",
      "median(A)",
      "stdev(A)",
      "stdevp(A)",
    ],
    howToReadOutput:
      "In Data Analysis, compare two lists directly using mean(A), median(A), stdev(A) — you don't even need sample vs population distinction because shifting/scaling compares identically! For trig: click Wrench -> check Degrees for triangles, Radians for π/3 or unit circle angles.",
    workedExample: {
      prompt: "Data set X = [4, 6, 8, 8, 14]. If 20 is added to every value, how do mean and stdev change?",
      steps: [
        "Type X = [4, 6, 8, 8, 14], then mean(X) = 8 and stdev(X) ≈ 3.74.",
        "Type Y = X + 20, then mean(Y) = 28 (increases by 20) and stdev(Y) ≈ 3.74 (UNCHANGED!).",
      ],
      answer: "Adding a constant shifts Mean/Median by +20, leaves Range/IQR/Standard Deviation unchanged.",
    },
    watchOut:
      "Wrong Wrench mode (Radians instead of Degrees or vice-versa) silently ruins trig values! Always check top-right Wrench before computing sin(30) or cos(π/6).",
    drillParams: {
      mode: "practice",
      section: "math",
      archetype_codes: ["S3", "G5"],
      limit: 10,
      title: "Stats & Trigonometry in Desmos",
    },
  },
];

export const SAT_TRICKS_SHEET: SatTrickCard[] = [
  // ---- MATH: ALGEBRA ----
  {
    id: "trick_algebra_sys_combo",
    section: "math",
    domainId: "algebra",
    domainName: "Algebra",
    title: "Linear Combination Shortcut (Find x + y, 3x - y without solving x & y)",
    whenToUse: "A system of 2 linear equations asks for a combo like 5x + 5y, x - y, or 4a + 2b.",
    exactRule: "Check if adding or subtracting the two equations directly produces the requested expression (or a multiple of it).",
    stepByStep: [
      "Line up x, y, and constants vertically.",
      "Add both equations first; then test subtracting.",
      "Divide by any common factor to match the exact target expression.",
      "Fallback: graph in Desmos, click (x, y) dot, compute target in line 3.",
    ],
    trapToAvoid: "Spending 90s finding x and y individually when Equation 1 + Equation 2 gives 3x + 3y = 27 -> x + y = 9 immediately.",
    workedExample: "3x + y = 19 and x + 3y = 9 -> add both -> 4x + 4y = 28 -> divide by 4 -> x + y = 7.",
    drillParams: { mode: "practice", section: "math", archetype_codes: ["A2", "A7"], limit: 10, title: "Algebra Systems Shortcuts" },
  },
  {
    id: "trick_algebra_no_infinite",
    section: "math",
    domainId: "algebra",
    domainName: "Algebra",
    title: "No Solution vs. Infinitely Many Solutions (One Formula)",
    whenToUse: "System ax + by = c and dx + ey = f (or 1-variable equation mx + b = nx + d) asks for 0, 1, or ∞ solutions.",
    exactRule: "Parallel / No Solution -> SAME x-coefficient/slope, DIFFERENT constant/y-intercept (a/d = b/e != c/f). Infinite Solutions -> SAME slope AND SAME constant (a/d = b/e = c/f). One Solution -> slopes differ.",
    stepByStep: [
      "Convert both equations into y = mx + b OR standard form ax + by = c.",
      "No Solution (parallel lines): set m1 = m2 and verify b1 != b2.",
      "Infinite Solutions (identical lines): set m1 = m2 AND b1 = b2.",
    ],
    trapToAvoid: "Setting ONLY slopes equal and forgetting to verify constants are DIFFERENT for 'no solution' — sometimes k makes them identical (∞ solutions) instead of zero!",
    workedExample: "4x - 6y = 10 and kx - 9y = 15: multiply ratio y: -9/-6 = 1.5 -> k = 4(1.5) = 6 gives ∞ solutions (since 10(1.5) = 15), so k = 6 CANNOT make No Solution!",
    drillParams: { mode: "practice", section: "math", archetype_codes: ["A8"], limit: 10, title: "No / Infinite Solutions Mastery" },
  },
  {
    id: "trick_algebra_perp_slope",
    section: "math",
    domainId: "algebra",
    domainName: "Algebra",
    title: "Standard Form Slope & Perpendicular Flip",
    whenToUse: "Equation Ax + By = C asks for slope, parallel slope, or perpendicular line.",
    exactRule: "Slope of Ax + By = C is m = -A/B. Parallel keeps -A/B. Perpendicular flips AND negates: +B/A.",
    stepByStep: [
      "Read A and B directly from Ax + By = C (watch negative signs!).",
      "Original slope = -A / B.",
      "Perpendicular slope = +B / A.",
      "Plug given point (x0, y0) into y - y0 = m(x - x0) or check in Desmos!",
    ],
    trapToAvoid: "Thinking slope of 3x - 5y = 12 is 3 or -3/5 — remember -A/B = -3/(-5) = +3/5, so perpendicular slope is -5/3.",
    workedExample: "Perpendicular to 2x + 7y = 14: original m = -2/7 -> perpendicular m = +7/2.",
    drillParams: { mode: "practice", section: "math", archetype_codes: ["A3"], limit: 10, title: "Slope & Perpendicular Lines" },
  },

  // ---- MATH: ADVANCED MATH ----
  {
    id: "trick_adv_vieta_sum_prod",
    section: "math",
    domainId: "advanced_math",
    domainName: "Advanced Math",
    title: "Vieta's Formulas (Sum & Product of Solutions in 5 Seconds)",
    whenToUse: "ax^2 + bx + c = 0 asks for 'sum of all solutions', 'product of roots', or a constant using them — even if factoring is ugly.",
    exactRule: "Sum of solutions = -b/a. Product of solutions = c/a. Vertex x-coordinate = -b/(2a) (midpoint of the two roots!).",
    stepByStep: [
      "First move ALL terms to one side so RHS = 0: ax^2 + bx + c = 0.",
      "Read a, b, c (with signs).",
      "Sum = -b/a; Product = c/a; Vertex x = -b/(2a).",
      "Wait: check if discriminant b^2 - 4ac >= 0 (real solutions exist) before taking sum/product!",
    ],
    trapToAvoid: "Forgetting that a != 1! For 3x^2 - 12x + 5 = 0, sum of roots is -(-12)/3 = +4, NOT +12. Also ensure equation = 0 first.",
    workedExample: "2x^2 + kx - 10 = 0 has root sum 7 -> -k/2 = 7 -> k = -14.",
    drillParams: { mode: "practice", section: "math", archetype_codes: ["M2", "M4", "M9"], limit: 10, title: "Quadratics & Vieta's Drills" },
  },
  {
    id: "trick_adv_discriminant",
    section: "math",
    domainId: "advanced_math",
    domainName: "Advanced Math",
    title: "Discriminant Rule (2, 1, or 0 Real Solutions)",
    whenToUse: "Quadratic ax^2 + bx + c = 0 with mystery k asks how many real solutions exist (or 'no real solution' / 'exactly one real solution').",
    exactRule: "D = b^2 - 4ac. D > 0 -> 2 distinct real roots. D = 0 -> 1 repeated real root (touches x-axis / tangent). D < 0 -> 0 real solutions.",
    stepByStep: [
      "Set equation to 0 (if system with line y = mx + k, substitute y first, then collect into ax^2 + bx + c = 0).",
      "Plug into b^2 - 4ac.",
      "Compare to > 0 (two), = 0 (one), or < 0 (zero).",
    ],
    trapToAvoid: "Forgetting to combine linear/constant terms from BOTH sides before computing a, b, c — only compute D once RHS = 0.",
    workedExample: "x^2 + bx + 9 = 0 has exactly 1 real solution (b > 0): b^2 - 4(1)(9) = 0 -> b^2 = 36 -> b = 6.",
    drillParams: { mode: "practice", section: "math", archetype_codes: ["M4"], limit: 10, title: "Discriminant & Tangent Drills" },
  },

  // ---- MATH: PROBLEM-SOLVING & DATA ----
  {
    id: "trick_psd_percent",
    section: "math",
    domainId: "problem_solving_data",
    domainName: "Problem-Solving & Data Analysis",
    title: "Percent Multipliers & 'Percent More Than' vs. 'Percent Of'",
    whenToUse: "Any percent increase/decrease, consecutive discounts, 'x is p% greater than y', or reverse-percentage problem.",
    exactRule: "Increase by p% -> multiply by (1 + p/100). Decrease by p% -> multiply by (1 - p/100). Never subtract reverse percentages! 'A is 25% more than B' means A = 1.25 * B -> B = A / 1.25 (NOT 0.75 * A).",
    stepByStep: [
      "Translate English word-for-word: 'is' -> '=', 'of' -> '*', 'more than B' -> (1 + p/100)*B.",
      "For chained percents (+20% then -20%): multiply 1.20 * 0.80 = 0.96 -> net 4% decrease!",
      "For units: set up fraction rails so old units cancel diagonally.",
    ],
    trapToAvoid: "Treating +20% followed by -20% as 0% change, or confusing '120% greater than x' (= 2.20x) with '120% of x' (= 1.20x)!",
    workedExample: "Price after 30% discount is $56 -> 0.70 * P = 56 -> P = 56 / 0.70 = $80.",
    drillParams: { mode: "practice", section: "math", archetype_codes: ["S1", "S2", "S5"], limit: 10, title: "Percent Multipliers & Ratios" },
  },
  {
    id: "trick_psd_margin_bias",
    section: "math",
    domainId: "problem_solving_data",
    domainName: "Problem-Solving & Data Analysis",
    title: "Margin of Error & Random Sample Generalization",
    whenToUse: "Questions about surveys, polls, causal claims, confidence intervals, and sample-to-population generalizations.",
    exactRule: "Larger random sample = SMALLER margin of error. You can ONLY generalize to the EXACT group randomly sampled, and you can ONLY claim cause-and-effect from a RANDOMIZED experiment (not a survey).",
    stepByStep: [
      "Check who was sampled (e.g., 'all 11th graders at School A' cannot generalize to 'all US teens').",
      "For Margin of Error ±m: True population value is PLAUSIBLE anywhere from [estimate - m, estimate + m].",
      "Check if answer choice illegally claims causation from an observational survey — eliminate it!",
    ],
    trapToAvoid: "Picking 'It is certain that the true proportion is between 42% and 48%' — margin of error says PLAUSIBLE, never 100% certain!",
    workedExample: "Survey of 500 library visitors shows 68% ± 4% like ebooks -> plausible value for library visitors is 64% to 72%, NOT all city residents.",
    drillParams: { mode: "practice", section: "math", archetype_codes: ["S4", "S6", "S7"], limit: 10, title: "Study Design & Margin of Error" },
  },

  // ---- MATH: GEOMETRY & TRIGONOMETRY ----
  {
    id: "trick_geom_trig_rules",
    section: "math",
    domainId: "geometry_trig",
    domainName: "Geometry and Trigonometry",
    title: "All SAT Trig Rules: SOH-CAH-TOA, Cofunction sin(A) = cos(B), Similar Triangles",
    whenToUse: "Right triangles with sin/cos/tan, complimentary angles (A + B = 90°), missing triangle sides given sin(x) = a/b, or scaled similar triangles.",
    exactRule:
      "1) SOH-CAH-TOA: sin = Opp/Hyp, cos = Adj/Hyp, tan = Opp/Adj = sin/cos. 2) COFUNCTION RULE: If A + B = 90° (or π/2 rad), then sin(A) = cos(B) and cos(A) = sin(B)! 3) SIMILAR TRIANGLES keep ALL angles and ALL trig ratios IDENTICAL — you don't even need the scale factor to find sin(D) when triangle ABC ~ triangle DEF! 4) PYTHAGOREAN TRIPLES: 3-4-5 (6-8-10, 9-12-15), 5-12-13, 8-15-17, 7-24-25; 30-60-90 is x : x√3 : 2x; 45-45-90 is x : x : x√2.",
    stepByStep: [
      "Step 1: Draw a clean right triangle. Label angle θ, Opposite, Adjacent, Hypotenuse.",
      "Step 2: If problem gives two acute angles of a right triangle (A and B, or mentions A + B = 90°): immediately apply sin(A) = cos(90° - A) = cos(B).",
      "Step 3: If given sin(θ) = 5/13 and asked for cos(θ): label Opp = 5, Hyp = 13 -> Pythagoras gives Adj = 12 (5-12-13 triple!) -> cos(θ) = 12/13.",
      "Step 4: If triangles are SIMILAR (same angles): match corresponding vertices cleanly (ABC ~ DEF means A=D, B=E, C=F -> sin(D) = sin(A)).",
    ],
    trapToAvoid: "Thinking doubling every side of a triangle doubles sin(x) — scaling changes side lengths by k, but trig ratios Opp/Hyp cancel k so sin/cos/tan stay IDENTICAL!",
    workedExample: "Right triangle XYZ has angle Y = 90° and sin(X) = 7/25. What is cos(Z)? Because X + Z = 90°, cos(Z) = sin(X) = 7/25 immediately without even solving side Y!",
    drillParams: { mode: "practice", section: "math", domain_ids: ["geometry_trig"], archetype_codes: ["G5", "G4"], limit: 10, title: "Trigonometry & Right Triangles" },
  },
  {
    id: "trick_geom_scale_area_vol",
    section: "math",
    domainId: "geometry_trig",
    domainName: "Geometry and Trigonometry",
    title: "Similar Figures Scaling: k, k^2 (Area), k^3 (Volume) + Arcs in Radians",
    whenToUse: "Comparing areas/volumes of similar shapes, OR circle sector/arc length with radians or degrees.",
    exactRule: "Length/Perimeter scales by k -> Surface Area scales by k^2 -> Volume scales by k^3. Circle Arc/Sector fraction = θ/360° (degrees) = θ/(2π) (radians). Rad <-> Deg: Multiply deg by π/180.",
    stepByStep: [
      "Find linear scale factor k = side_new / side_old (watch: diameter ratio = radius ratio = k!).",
      "Multiply area by k^2, OR multiply volume by k^3.",
      "For arc length in radians: simply multiply radius r * θ (when θ is in radians!).",
    ],
    trapToAvoid: "Doubling the radius of a cone doubles HEIGHT? Check if 'similar' or 'height unchanged': cylinder V = πr^2h -> doubling r multiplies volume by 2^2 = 4 (ONLY if similar scaling ALL dimensions does V multiply by 2^3 = 8!).",
    workedExample: "Two similar prisms have surface area ratio 4 : 9 -> k = √(4/9) = 2/3 -> Volume ratio = (2/3)^3 = 8 : 27.",
    drillParams: { mode: "practice", section: "math", domain_ids: ["geometry_trig"], archetype_codes: ["G2", "G3", "G7"], limit: 10, title: "Area, Volume & Circle Geometry" },
  },

  // ---- READING & WRITING: STANDARD ENGLISH CONVENTIONS ----
  {
    id: "trick_rw_boundaries",
    section: "reading_writing",
    domainId: "standard_english",
    domainName: "Standard English Conventions",
    title: "Punctuation Boundaries: Complete vs. Incomplete Clauses (Zero Vibes)",
    whenToUse: "Answer choices test period (.), semicolon (;), colon (:), comma + FANBOYS, comma alone, or em-dash (—).",
    exactRule:
      "Period (.) = Semicolon (;) = Comma + FANBOYS (, and/but/so): ALL join TWO Independent Clauses (IC . IC | IC ; IC | IC , and IC). Therefore, if TWO choices differ ONLY by '.' vs ';' vs ', and', BOTH are WRONG! Colon (:) needs an Independent Clause BEFORE it and introduces an explanation/list after. Comma alone NEVER joins two ICs (Comma Splice).",
    stepByStep: [
      "Step 1: Cover the answer choices and split the sentence AT the blank into LEFT side and RIGHT side.",
      "Step 2: Classify LEFT as IC (complete sentence) or DC/Phrase (incomplete).",
      "Step 3: Classify RIGHT as IC or DC/Phrase.",
      "IC + IC -> MUST use '.', ';', ', FANBOYS', or ':' (not comma alone!). IC + DC -> NO semicolon/period! Use comma (if non-essential/intro) or nothing.",
    ],
    trapToAvoid: "Falling for ', however,' between two complete sentences! 'However, therefore, moreover, nevertheless' are NOT FANBOYS — joining two sentences with ', however,' is a comma splice! Use '; however,' or '. However,'.",
    workedExample: "'The comet orbited slowly _____ it passed Earth in 2024.' Both sides are Independent Clauses -> use '; however,' or '. However,' or ', yet', NEVER ','.",
    drillParams: { mode: "practice", section: "reading_writing", archetype_codes: ["E1", "E2", "E3"], limit: 10, title: "Sentence Boundaries & Punctuation" },
  },
  {
    id: "trick_rw_modifiers_sva",
    section: "reading_writing",
    domainId: "standard_english",
    domainName: "Standard English Conventions",
    title: "Dangling Modifiers & Prepositional Trap Subject-Verb Agreement",
    whenToUse: "Sentence opens with an '-ing / -ed / After / Known for' phrase followed by a comma, OR verbs like has/have, is/are appear after 'of / in / with' phrases.",
    exactRule:
      "DANGLING MODIFIER: Whatever noun comes IMMEDIATELY after the intro comma MUST be the person/thing performing that intro phrase! SUBJECT-VERB AGREEMENT: Cross out every prepositional phrase ('of the researchers', 'along with the samples', 'in the mountains') before matching Singular vs. Plural verb. Hint: Look at choices (3 singular + 1 plural -> 90% the odd one out matches!).",
    stepByStep: [
      "For Modifiers: Read the intro up to the comma ('Covering 40% of the island, ...') -> Ask 'Who covers 40%?' -> FIRST words after comma MUST be 'the forest', NOT 'scientists discovered'!",
      "For Verb Tense/Number: Strip commas & 'of/with/between' phrases to find TRUE subject + verb.",
      "Always match tense to context clues ('In 1998' -> past; general scientific fact -> simple present).",
    ],
    trapToAvoid: "Matching a verb to the closest noun right before the blank instead of the real subject! E.g. 'The collection [of rare paintings] WAS (not WERE) donated.'",
    workedExample: "'Painted in 1665, [Vermeer's Girl with a Pearl Earring] attracts millions...' (Correct because the painting was painted in 1665, NOT Vermeer!).",
    drillParams: { mode: "practice", section: "reading_writing", archetype_codes: ["E4", "E5"], limit: 10, title: "Verbs, Modifiers & Agreement" },
  },

  // ---- READING & WRITING: EXPRESSION OF IDEAS & CRAFT ----
  {
    id: "trick_rw_transitions",
    section: "reading_writing",
    domainId: "expression_ideas",
    domainName: "Expression of Ideas",
    title: "Transitions: Ignore the Options, Name the Relationship First",
    whenToUse: "'Which choice completes the text with the most logical transition?'",
    exactRule:
      "Read Sentence BEFORE and Sentence AFTER the blank WITHOUT reading options first. Label the relationship: Continue/Same Direction (Moreover, Furthermore, In addition), Contrast/Opposite (However, Nevertheless, Conversely, By contrast), Cause-Effect (Therefore, Consequently, Thus), Example/Specific (For instance, Specifically). Duplicate synonyms in options (e.g., Additionally vs. Moreover) eliminate BOTH!",
    stepByStep: [
      "Summarize Left Idea (+/- or Claim) and Right Idea.",
      "Predict your own word ('but', 'so', 'for example', 'also') BEFORE peeking at A-D.",
      "Eliminate any two options that perform the exact same logical job.",
    ],
    trapToAvoid: "Skimming only the final 4 words before the transition instead of checking the whole claim of both sentences.",
    workedExample: "Sentence 1: 'Bats rely primarily on echolocation.' Sentence 2: 'Fruit bats use keen eyesight instead.' -> Contrast -> 'By contrast,' (NOT 'Moreover,').",
    drillParams: { mode: "practice", section: "reading_writing", archetype_codes: ["X1"], limit: 10, title: "Logical Transitions Drill" },
  },
  {
    id: "trick_rw_synthesis",
    section: "reading_writing",
    domainId: "expression_ideas",
    domainName: "Expression of Ideas",
    title: "Rhetorical Synthesis (Notes Questions): Read the Goal Question FIRST",
    whenToUse: "Bullet list of research notes ending with 'The student wants to emphasize / compare / introduce...'",
    exactRule: "Skip reading all the bullets slowly — go straight to the FINAL QUESTION ('The student wants to [EXACT GOAL]'). Underline the 2 specific criteria required by the prompt. Any choice missing ONE criterion is instantly wrong — even if it is 100% factually true from the notes!",
    stepByStep: [
      "Read the prompt instruction ONLY ('wants to emphasize a difference between X and Y' or 'present the study's method to unfamiliar readers').",
      "Break prompt into Checklist Item #1 and Checklist Item #2.",
      "Eliminate true choices that fail Item #1 OR Item #2.",
      "Verify factual accuracy of remaining choice against the bullet notes (watch flipped numbers/claims!).",
    ],
    trapToAvoid: "Picking an accurate summary sentence that ignores what the student specifically WANTED to emphasize (e.g. asks for similarity, choice gives contrast).",
    workedExample: "Prompt asks to emphasize a DIFFERENCE in habitat -> choice must name BOTH subjects AND explicitly contrast their habitats.",
    drillParams: { mode: "practice", section: "reading_writing", archetype_codes: ["X2"], limit: 10, title: "Rhetorical Synthesis Drill" },
  },
  {
    id: "trick_rw_inference_evidence",
    section: "reading_writing",
    domainId: "info_ideas",
    domainName: "Information and Ideas",
    title: "Inferences, Command of Evidence & Eliminating 'Too Extreme' Traps",
    whenToUse: "Data table/graph support, Literary/Scientific claims support, Inferences ('most logically completes the text'), Cross-Text Connections.",
    exactRule:
      "The correct SAT R&W answer is ALWAYS boringly precise and stays strictly inside the passage's scope. Instantly suspect words like: 'always, never, proves, exclusively, only, all, eliminates, impossible' unless the passage states them explicitly! For Graphs/Tables: FIRST read what the prompt specifically needs to support — half of graphs have a trap choice that reads the table accurately, yet supports the OPPOSITE claim.",
    stepByStep: [
      "Spot the core Claim (in Evidence Qs) or Logical Chain (A -> B -> C in Inference Qs).",
      "Eliminate: (1) Extreme/absolute exaggerations, (2) Out-of-scope comparisons ('better than', 'more likely than' when only one group was measured), (3) Half-right/half-wrong swaps.",
      "Verify every single word in your final choice maps cleanly back to the text or data row.",
    ],
    trapToAvoid: "Picking a true data statement from the graph without checking whether it proves WHY the researcher's hypothesis holds!",
    workedExample: "Hypothesis: 'Salt slows root growth more than drought does.' Correct table choice must compare Salt-only vs Drought-only (not Salt vs Control!).",
    drillParams: { mode: "practice", section: "reading_writing", archetype_codes: ["I1", "I2", "I3", "I4"], limit: 10, title: "Inferences & Evidence Mastery" },
  },
];
