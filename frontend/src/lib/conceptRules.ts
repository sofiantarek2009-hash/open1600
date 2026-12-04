/**
 * Deep Transferable Concept Rules, Reusable Solving Blueprints, and Desmos Read Guides
 * for all 46 Digital SAT Archetypes.
 *
 * Ensures that whenever a student checks or misses ANY question (Built-In or Official CB),
 * they receive not only that problem's answer, but also the exact rules, conditions, and
 * Desmos output-reading habits needed to solve every future question of that type.
 */

export interface ConceptRuleCard {
  ruleTitle: string;
  whenAndHow: string;
  solveBlueprint: string[];
  desmosReadGuide?: string;
}

export const CONCEPT_RULES_BY_CODE: Record<string, ConceptRuleCard> = {
  A1: {
    ruleTitle: "Linear Equations & Target Expression Shortcuts",
    whenAndHow:
      "Use whenever a single-variable linear equation asks for x OR directly asks for an expression like 3x - 2 or 5(x + 1). Spot whether the question asks for a grouped expression before isolating x — dividing or scaling the whole equation often solves it in 1 step.",
    solveBlueprint: [
      "Re-read the final question phrase first: check if it asks for x or a target expression (e.g., 2x + 7).",
      "Clear fractions immediately by multiplying EVERY term on both sides by the common denominator.",
      "Isolate the variable or grouped binomial; if you have fractions/decimals, plug directly back in to check.",
    ],
    desmosReadGuide:
      "Graph y = (left side) and y = (right side). Click the intersection point — say (24, 23): the FIRST number (x = 24) is your solution for the variable; the second number (23) is just the matching y-value of both sides. Never enter 23!",
  },
  A2: {
    ruleTitle: "No Solution vs. Infinitely Many Solutions in Systems",
    whenAndHow:
      "Use whenever two linear equations include an unknown constant (a, b, c, k) and say 'no solution' (parallel lines: equal x/y ratios, DIFFERENT constant ratio) or 'infinitely many solutions' (identical lines: ALL x, y, and constant ratios equal).",
    solveBlueprint: [
      "Line up both equations in identical order: Ax + By = C and Dx + Ey = F.",
      "Match the variable ratios first: A/D = B/E (cross-multiply to solve the unknown slope coefficient).",
      "For 'no solution', ensure C/F != A/D; for 'infinitely many solutions', force C/F = A/D as well.",
    ],
    desmosReadGuide:
      "Type both equations in Desmos and add a slider for the constant k. Slide k until the two lines become parallel (never cross -> no solution) or overlap completely into one line (infinitely many). Use x/y ratio matching first so Desmos is your instant visual double-check.",
  },
  A3: {
    ruleTitle: "Absolute Value Equations & Two-Branch Solving",
    whenAndHow:
      "Apply whenever |expression| = k appears. An absolute value equals a distance, so |A| = k has 2 solutions if k > 0 (A = k and A = -k), 1 solution if k = 0, and ZERO real solutions if k < 0.",
    solveBlueprint: [
      "Isolate the |expression| bars completely by themselves on one side before splitting cases.",
      "Check the right side: if negative, stop — zero solutions!",
      "Split into two linear equations (inside = +right and inside = -right) and add/combine roots as asked.",
    ],
    desmosReadGuide:
      "Type y = abs(...) on line 1 and y = right side on line 2. Click BOTH intersection dots on the V-shape: the x-coordinates (first numbers of each ordered pair) are the solutions.",
  },
  A4: {
    ruleTitle: "Interpreting Linear Slope & y-Intercept in Context",
    whenAndHow:
      "Use when a linear equation y = mx + b models a real-world situation and asks what a coefficient or constant means. Rate words ('per hour', 'each week', 'every mile') always describe slope m; initial/base/starting/fixed values at input 0 describe intercept b.",
    solveBlueprint: [
      "Substitute x = 0 to identify the starting/fixed quantity (b) and its exact units.",
      "Check what changes when x increases by 1 unit — that exact change (including sign!) is the slope m.",
      "Eliminate choices that swap x-units vs y-units or swap slope ('rate') with y-intercept ('fixed amount').",
    ],
    desmosReadGuide:
      "If given an equation like y = 4x + 12, look at the y-intercept (0, 12) for the starting value and test (1, 16) minus (0, 12) = +4 per 1-unit increase in x.",
  },
  A5: {
    ruleTitle: "Building Linear Functions From Two Points or Tables",
    whenAndHow:
      "Use when given two ordered pairs, f(a) = b statements, or a data table and asked for the linear equation or another output f(c). Slope m = (y2 - y1) / (x2 - x1) stays constant between ANY two rows.",
    solveBlueprint: [
      "Write two exact (x, y) pairs (watch if table labels use months since 2010 or similar offset!).",
      "Compute slope m = (y2 - y1) / (x2 - x1), checking sign carefully.",
      "Substitute m and one point into y = mx + b to solve b, or plug choices directly into both points.",
    ],
    desmosReadGuide:
      "Enter a table (+ -> Table) with just two rows in x_1, y_1, then type y_1 ~ m x_1 + b. Desmos prints exact m and b under PARAMETERS. Define f(x) = m x + b and evaluate f(target) directly!",
  },
  A6: {
    ruleTitle: "Standard Form, Parallel & Perpendicular Slopes",
    whenAndHow:
      "Use whenever a line is given in standard form Ax + By = C or when questions say 'parallel' (identical slopes m1 = m2) or 'perpendicular' (negative reciprocal slopes m2 = -1/m1).",
    solveBlueprint: [
      "Solve Ax + By = C for y, OR use the direct shortcut: slope m = -A/B.",
      "Parallel -> keep slope m unchanged. Perpendicular -> flip fraction AND flip +/- sign (-1/m).",
      "Be careful not to forget the negative flip on perpendicular lines (e.g., slope -17/3 flips to +3/17).",
    ],
    desmosReadGuide:
      "Type the given equation in Desmos and turn on the equation options or trace two clean points to read its slope. Graph your candidate line to confirm visually that it is parallel or meets at a 90° angle.",
  },
  A7: {
    ruleTitle: "Two-Variable Word Systems & Combination Elimination",
    whenAndHow:
      "Use whenever two totals (e.g., total items AND total dollars/weight) involve two unknowns. Look for whether multiplying or adding/subtracting the two equations directly reveals the asked variable or sum/difference (e.g., x + y or a - b).",
    solveBlueprint: [
      "Assign clear letters (e.g., c = coffee, t = tea) and write a count equation and a value equation.",
      "Check if adding or subtracting the equations gives the asked expression cleanly without finding both variables.",
      "Verify which variable was asked in the final question so you don't submit the wrong one.",
    ],
    desmosReadGuide:
      "Rewrite both equations using x and y (note carefully: write down what x stands for and what y stands for!). Click the single intersection point (24, 23): x = 24 is the FIRST variable you assigned, y = 23 is the SECOND. Answer the exact variable asked!",
  },
  A8: {
    ruleTitle: "Linear Inequalities & System Bounds",
    whenAndHow:
      "Use with <, <=, >, >= constraints (words like 'at least' -> >=, 'at most / no more than' -> <=, 'more than' -> >, 'fewer than' -> <). Multiplying or dividing by a NEGATIVE flips the inequality sign!",
    solveBlueprint: [
      "Translate constraint words strictly ('at least $500' means >= 500; 'cannot exceed' means <=).",
      "If solving for a maximum integer count, solve the boundary equality and round DOWN if <=, or UP if strictly >.",
      "Flip inequality symbol ONLY when multiplying or dividing both sides by a negative number.",
    ],
    desmosReadGuide:
      "Type both inequalities into Desmos exactly as given — the double-shaded overlap is the valid solution region. Test an ordered pair (a, b) by plotting it as a point and checking whether it sits inside the double-shaded region (dashed line excludes boundary; solid includes).",
  },
  M1: {
    ruleTitle: "Equivalent Polynomial & Rational Expressions",
    whenAndHow:
      "Use when asked 'Which expression is equivalent to...' across sums, products, factoring, or rational fractions. Always watch excluded values where a denominator equals zero.",
    solveBlueprint: [
      "Look for GCF, difference of squares a^2 - b^2 = (a-b)(a+b), or common denominator first.",
      "Expand or factor systematically, watching minus signs distributed across parentheses.",
      "Quick sanity check: plug a simple safe test value (like x = 2, avoiding denominators = 0) into prompt & choices.",
    ],
    desmosReadGuide:
      "Define f(x) = [original expression] and type each choice as y = [choice]. The ONLY graph that overlaps f(x) identically everywhere is the right answer! Wait: for multi-variable choices, add sliders (a = 1.7, b = 2.3) or check equivalence.",
  },
  M2: {
    ruleTitle: "Exponents, Radicals & Fractional Power Rules",
    whenAndHow:
      "Use when simplifying bases with powers or roots: x^(a/b) = b-th root of x^a. Match bases first (e.g., 8 = 2^3, 9 = 3^2) whenever exponents involve different numbers like 2^x and 8^y.",
    solveBlueprint: [
      "Convert radicals directly into fractional exponents: root(n, x^m) = x^(m/n).",
      "Rewrite composite constants (4, 8, 9, 16, 27) as powers of a shared prime base (2, 3, 5).",
      "Multiply matching bases -> ADD exponents; power of a power -> MULTIPLY exponents; divide -> SUBTRACT.",
    ],
    desmosReadGuide:
      "Set test values for variables (or define x_1 = [1.3, 2.7, 4.1]) and compare numeric outputs between the given radical/exponent expression and each choice to verify identity cleanly.",
  },
  M3: {
    ruleTitle: "Quadratic Roots, Factoring & Vieta's Sum/Product Shortcut",
    whenAndHow:
      "For ax^2 + bx + c = 0, use Vieta's formulas immediately whenever a question asks for the SUM of solutions (-b/a) or PRODUCT of solutions (c/a) — no quadratic formula needed!",
    solveBlueprint: [
      "Move every term to one side so standard form ax^2 + bx + c = 0 equals 0.",
      "If sum of roots is asked -> compute -b/a; if product of roots is asked -> compute c/a.",
      "Notice if the prompt says 'sum of DISTINCT roots' — if factored, check for repeated double roots before summing!",
    ],
    desmosReadGuide:
      "Graph y = [quadratic expression] (set = 0). The x-intercepts (dots on the horizontal x-axis, where the second number is 0, e.g. (-3, 0) and (5, 0)) are your roots: take the x-coordinates (-3 and 5)!",
  },
  M4: {
    ruleTitle: "Extraneous Roots in Radical & Rational Equations",
    whenAndHow:
      "MANDATORY rule whenever an equation contains sqrt(expression) = linear or 1/(x - k): squaring both sides can invent a FAKE root, or rational clearing can produce a root that makes a denominator = 0.",
    solveBlueprint: [
      "Isolate the radical before squaring both sides (or multiply through by LCD for fractions).",
      "Solve the resulting linear or quadratic equation for candidate x values.",
      "ALWAYS plug EVERY candidate back into the ORIGINAL un-squared equation — reject any root where denominator = 0 or a principal square root equals a negative number!",
    ],
    desmosReadGuide:
      "Graph y = (original left side, keeping sqrt intact!) and y = (original right side). Desmos ONLY graphs real principal roots — so Desmos automatically shows ONLY valid non-extraneous intersection(s) at their x-coordinate!",
  },
  M5: {
    ruleTitle: "Discriminant (Number of Real Solutions & Tangency)",
    whenAndHow:
      "Apply whenever ax^2 + bx + c = 0 asks 'no real solutions' (b^2 - 4ac < 0), 'exactly one real solution / tangent' (b^2 - 4ac = 0), or 'two distinct real solutions' (b^2 - 4ac > 0). For a line + parabola system, substitute the line into the parabola FIRST to make one quadratic = 0.",
    solveBlueprint: [
      "Combine equations into a single standard quadratic Ax^2 + Bx + C = 0.",
      "Write Delta = B^2 - 4AC clearly, keeping negative signs in parentheses: (-k)^2 = +k^2.",
      "Set Delta > 0 (2 solutions), Delta = 0 (1 solution), or Delta < 0 (0 real solutions).",
    ],
    desmosReadGuide:
      "Graph both equations and put a slider on the unknown constant (k or c). Slide until the graphs touch at just 1 point (tangent) or barely stop touching (0 intersections).",
  },
  M6: {
    ruleTitle: "Polynomial Identities ('True for All Values of x')",
    whenAndHow:
      "When two expressions are equal for ALL x (an identity), corresponding coefficients of x^2, x, and constants MUST match identically on both sides once expanded into standard form.",
    solveBlueprint: [
      "Expand both sides fully into Ax^2 + Bx + C form (or clear shared denominators first).",
      "Match coefficients degree-by-degree: x^2 term = x^2 term, x term = x term, constant = constant.",
      "Solve the simpler constant/coefficient equation for the asked parameter.",
    ],
    desmosReadGuide:
      "Type x_1 = [1.3, 2.7, 4.1, 5.9] on line 1, then type LHS(x_1) ~ RHS(x_1) on line 2 (using ~ regression with unknown constants a, b, c). Desmos solves all unknown constants simultaneously in the PARAMETERS box!",
  },
  M7: {
    ruleTitle: "Nonlinear Systems (Parabola + Line / Circle)",
    whenAndHow:
      "Use when one equation is quadratic/circle and the other is linear or quadratic. Isolate the linear variable first and substitute, OR graph both directly in Desmos.",
    solveBlueprint: [
      "Isolate y (or x) in the simpler linear equation.",
      "Substitute into the nonlinear equation to reduce to 1 variable and solve.",
      "Find BOTH coordinates for each intersection if multiple solutions exist, and answer the exact quantity asked.",
    ],
    desmosReadGuide:
      "Type both equations directly into Desmos (even implicit circles work cleanly!). Click every gray intersection dot (x, y). Verify whether the prompt asks for x, y, the number of intersections, or a specific quadrant.",
  },
  M8: {
    ruleTitle: "Quadratics: Vertex Form, Symmetry & Max/Min Interpretation",
    whenAndHow:
      "Match form to goal: Vertex form a(x - h)^2 + k shows vertex (h, k) immediately (watch the MINUS sign on h!); Factored form a(x - r)(x - s) shows x-intercepts r and s (axis of symmetry x = (r + s)/2); Standard form ax^2 + bx + c shows y-intercept c and vertex x = -b/(2a).",
    solveBlueprint: [
      "Need maximum or minimum -> use vertex (h, k) via -b/(2a) or completing the square.",
      "Remember: h (x-value) is WHEN/WHERE the max or min occurs; k (y-value) is WHAT the actual maximum/minimum value is.",
      "Need zeros/x-intercepts -> use factored form; symmetry midpoint is always (r + s) / 2.",
    ],
    desmosReadGuide:
      "Graph y = f(x) and click the gray vertex dot (h, k). The FIRST number h is the input value at the peak/valley; the SECOND number k is the minimum or maximum output value itself!",
  },
  M9: {
    ruleTitle: "Exponential Growth, Decay & Compound Time Cycles",
    whenAndHow:
      "Use y = a * b^(t / k) + c: a = initial non-shifted amount (at t = 0 if c = 0), b = multiplier per full cycle of k time units (+r for growth: b = 1 + r; -r for decay: b = 1 - r), and c = horizontal asymptote baseline.",
    solveBlueprint: [
      "Identify whether growth (+r) or decay (-r): e.g., 12% decrease means multiplier b = 0.88 (NOT 0.12!).",
      "Check the exponent denominator k: if it triples every 5 years, exponent is t/5; if monthly for t years, exponent is 12t.",
      "Verify at t = 0: initial value equals a + c.",
    ],
    desmosReadGuide:
      "For fitting exponential tables (x_1, y_1): type y_1 ~ a * b^(x_1) and check the 'Log Mode' box inside Desmos so it matches SAT / TI-84 exact regression!",
  },
  S1: {
    ruleTitle: "Rates, Proportions & Squared/Cubed Unit Conversions",
    whenAndHow:
      "Whenever converting squared units (ft^2 -> yd^2, cm^2 -> m^2) or cubed units (cm^3 -> m^3), you MUST square or cube the linear conversion factor too!",
    solveBlueprint: [
      "Multiply fractions step-by-step so unwanted units cancel diagonally (numerator vs denominator).",
      "For Area: multiply linear factor SQUARED ((1 yd / 3 ft)^2 = 1/9). For Volume: CUBE the linear factor.",
      "Check magnitude reasonableness: smaller unit (feet vs miles) should yield a larger numeric count.",
    ],
  },
  S2: {
    ruleTitle: "Successive Percents & Reverse Percent Change",
    whenAndHow:
      "NEVER add or subtract consecutive percent changes directly! Always multiply step-by-step using decimal multipliers (1 + p/100 for increase, 1 - p/100 for decrease). For 'x is p% more than y', write x = (1 + p/100) * y — do NOT subtract p% from x!",
    solveBlueprint: [
      "Translate 'percent of' as multiply; 'is' as =; 'percent greater than y' as (1 + r) * y.",
      "Apply sequential changes multiplicatively: e.g., +20% then -20% -> 1.20 * 0.80 = 0.96 (-4% net).",
      "To recover the ORIGINAL price before discount/tax, DIVIDE the final price by the multiplier (Final / (1 ± r)).",
    ],
  },
  S3: {
    ruleTitle: "Mean, Median, Range & Standard Deviation Shifts",
    whenAndHow:
      "Mean = sum / count (so ALWAYS compute Total Sum = Mean × Count first when adding/removing items!). Median = middle number (when sorted!). Standard Deviation measures SPREAD from the mean: adding a constant +c to every point changes SD by 0; clustering values closer to the mean reduces SD.",
    solveBlueprint: [
      "For weighted or combined means: compute Sum_old = Mean_old * Count_old BEFORE merging.",
      "For median in frequency tables/dot plots: find total count N, locate middle rank (N + 1)/2.",
      "Adding/subtracting the same constant to EVERY value shifts mean/median by that constant, leaving Range and Standard Deviation UNCHANGED.",
    ],
    desmosReadGuide:
      "Type a list directly in Desmos: L = [12, 15, 15, 19, 24], then use mean(L), median(L), or stdev(L). For frequency tables, repeat items or use weighted sum directly!",
  },
  S4: {
    ruleTitle: "Scatterplots, Line of Best Fit & Residuals",
    whenAndHow:
      "Line of best fit predicts y-values from trend; actual data points are the dots. Residual = ACTUAL minus PREDICTED (positive residual = dot sits ABOVE line; negative = dot BELOW line).",
    solveBlueprint: [
      "Read axis scales & units carefully (especially broken axes starting at non-zero values!).",
      "Estimate best-fit slope from two points directly ON THE LINE (not arbitrary outlier dots!).",
      "Predicted = plug x into line equation; Actual = dot's y-value; Residual = Actual - Predicted.",
    ],
    desmosReadGuide:
      "Enter plotted points into a Desmos table (x_1, y_1) and run y_1 ~ m x_1 + b (or quadratic y_1 ~ a x_1^2 + b x_1 + c) to get exact best-fit equation parameters.",
  },
  S5: {
    ruleTitle: "Two-Way Tables & Conditional Probability ('Given That...')",
    whenAndHow:
      "90% of probability misses come from picking the wrong denominator! Watch words like 'given that', 'of the students who...', 'among those who...' — whatever group follows restricts your DENOMINATOR to ONLY that row or column!",
    solveBlueprint: [
      "Underline the exact conditional phrase ('selected at random from [SUBGROUP]') — that subgroup total is your denominator.",
      "Find the intersection cell belonging to both the numerator condition AND that denominator subgroup.",
      "Simplify fraction carefully or convert to decimal.",
    ],
  },
  S6: {
    ruleTitle: "Inference From Sample Statistics & Margin of Error",
    whenAndHow:
      "Sample proportion × Total population = projected count. Margin of error builds a plausible interval [estimate - ME, estimate + ME]; bigger RANDOM sample size shrinks margin of error, NEVER guarantees an exact number, and only generalizes to the sampled population.",
    solveBlueprint: [
      "Multiply sample proportion by target population size.",
      "Build interval: estimate ± margin of error (any value inside is plausible; outside is not).",
      "Check population match: a survey of 'high school seniors at School A' CANNOT generalize to all teens nationwide!",
    ],
  },
  S7: {
    ruleTitle: "Random Sampling (Generalize) vs. Random Assignment (Cause)",
    whenAndHow:
      "Lock in this binary SAT rule: (1) Random SELECTION / sampling -> allows generalizing findings to the wider POPULATION; (2) Random ASSIGNMENT to treatment vs control -> allows concluding CAUSE-AND-EFFECT (only for subjects similar to the sample!). Non-random volunteers NEVER prove causation.",
    solveBlueprint: [
      "Check HOW participants entered the study: random sample from population? Or volunteers?",
      "Check WHETHER participants were randomly assigned to treatment vs control groups.",
      "Match strictly: no random assignment -> eliminate any choice claiming 'causes', 'produces', or 'leads to'!",
    ],
  },
  G1: {
    ruleTitle: "Area, Surface Area & Volume of 3D Solids",
    whenAndHow:
      "Look up the base volume formula on the Reference Sheet (Prism, Cylinder, Sphere, Cone, Pyramid), but notice SURFACE AREA is NOT on the sheet — add each exposed face area explicitly (e.g., cube surface area = 6s^2; right cylinder = 2*pi*r^2 + 2*pi*r*h).",
    solveBlueprint: [
      "Draw/label height h, radius r (NOT diameter d — divide diameter by 2 IMMEDIATELY!), or side length s.",
      "Check whether units match across dimensions (inches vs feet!).",
      "For Prism/Pyramid surface area, count all bottom, top, and lateral triangular/rectangular faces carefully.",
    ],
    desmosReadGuide:
      "Type the Reference Sheet formula cleanly in Desmos (e.g. (1/3)*pi*r^2*h) to solve exact ratios or evaluate numeric heights cleanly without arithmetic slips.",
  },
  G2: {
    ruleTitle: "2D/3D Scaling Factors (k, k^2, k^3)",
    whenAndHow:
      "When every linear dimension of similar figures/solids scales by factor k: lengths/perimeters scale by k^1, ALL areas/surface areas scale by k^2, and ALL volumes/masses of uniform solids scale by k^3!",
    solveBlueprint: [
      "Find the linear scale factor k (new dimension / original dimension).",
      "Need Area / Surface Area -> multiply by k^2. Need Volume -> multiply by k^3.",
      "Going backwards from Area ratio -> take sqrt(Area ratio) to recover k first; from Volume ratio -> take cube root!",
    ],
  },
  G3: {
    ruleTitle: "Parallel Lines, Transversals, Triangle Sum & Exterior Angles",
    whenAndHow:
      "Parallel lines crossed by a transversal create ONLY two supplementary angle sizes: acute = acute, obtuse = obtuse, and acute + obtuse = 180°. Also: sum of triangle interior angles = 180° (polygon = (n-2)*180°), and an Exterior Angle of a triangle = sum of the TWO opposite interior angles!",
    solveBlueprint: [
      "Trace Z-angles (alternate interior = equal) and vertical angles (= equal) before writing equations.",
      "Check whether two marked angles are equal (same acute/obtuse look) or supplementary (sum = 180°).",
      "For multi-triangle figures, use linear pairs (180°) and triangle sum (180°) step by step.",
    ],
  },
  G4: {
    ruleTitle: "Similar Triangles & Vertex Correspondence",
    whenAndHow:
      "Two triangles are similar (AA rule) whenever TWO angles match (watch for shared angles and vertical angles!). Corresponding sides sit OPPOSITE equal angles and share an exact ratio.",
    solveBlueprint: [
      "Write vertex order explicitly matching equal angles: e.g., △ABC ~ △DEC so side AB pairs with DE.",
      "Write out proportional side ratios carefully (be careful on nested triangles: full long side vs short piece!).",
      "Cross-multiply corresponding side ratios to solve unknown length.",
    ],
  },
  G5: {
    ruleTitle: "Right Triangles, Pythagorean Triples & Special 30-60-90 / 45-45-90",
    whenAndHow:
      "Check FIRST for 3-4-5, 5-12-13, 8-15-17, or 7-24-25 triples (and multiples like 6-8-10, 10-24-26), or special 30°-60°-90° (sides x, x√3, 2x — across from 30°, 60°, 90°) and 45°-45°-90° (s, s, s√2) BEFORE grinding a^2 + b^2 = c^2!",
    solveBlueprint: [
      "Verify which side is opposite the 90° angle (the hypotenuse c is ALWAYS longest).",
      "30-60-90 rule: short leg opposite 30° = x, hypotenuse = 2x, long leg opposite 60° = x√3 (divide by √3 to go from long leg to short leg!).",
      "45-45-90 rule: legs equal s, hypotenuse = s√2 (diagonal of a square with side s!).",
    ],
  },
  G6: {
    ruleTitle: "SOH-CAH-TOA & Complementary Angle Identity (sin x = cos(90° - x))",
    whenAndHow:
      "Use SOH-CAH-TOA relative to the TARGET acute angle: sin(θ) = Opposite/Hypotenuse, cos(θ) = Adjacent/Hypotenuse, tan(θ) = Opposite/Adjacent. CRITICAL SAT IDENTITY: In ANY right triangle (where A + B = 90°), sin(A) = cos(B) and cos(A) = sin(B) ALWAYS!",
    solveBlueprint: [
      "Identify which acute angle is referenced — Opposite and Adjacent SWAP when switching angles!",
      "If given sin(A) = k and asked for cos(90° - A) or cos(B) in right △ABC -> answer is IMMEDIATELY k (no calculator needed!).",
      "If given tan(A) = 3/4 (or similar ratio) and asked for sin(A) -> draw a right triangle with Opposite=3, Adjacent=4, solve Hypotenuse=5 by Pythagoras, then read sin(A) = 3/5! Remember similar right triangles have identical trig ratios.",
    ],
    desmosReadGuide:
      "ALWAYS check the Desmos Wrench icon (top right) FIRST and switch to DEGREES (unless the problem uses radians like pi/6)! You can verify exact equivalence between two trig forms or compute inverse/trig decimals cleanly.",
  },
  G7: {
    ruleTitle: "Circle Equations (Standard Form & Completing the Square)",
    whenAndHow:
      "Standard circle form is (x - h)^2 + (y - k)^2 = r^2: center = (h, k) (OPPOSITE signs from parentheses!), radius = r (take sqrt of right side!). Whenever expanded as x^2 + ax + y^2 + by = c, COMPLETE THE SQUARE for x and y separately!",
    solveBlueprint: [
      "Group x terms and y terms cleanly on the left; move constants to the right (divide first if leading coefficient != 1!).",
      "For both x and y: take HALF the middle coefficient, square it ((a/2)^2 and (b/2)^2), and ADD BOTH squares to the RIGHT side too!",
      "Read center (h, k) with flipped signs, and take r = sqrt(RHS) (diameter = 2r).",
    ],
    desmosReadGuide:
      "Type the circle equation directly into Desmos (even unsimplified expanded form!). Desmos draws the circle — click its top-most & bottom-most points: half the vertical distance between them is r, and their midpoint is center (h, k)!",
  },
  G8: {
    ruleTitle: "Arc Length, Radians & Sector Area Proportions",
    whenAndHow:
      "Every circle arc and sector uses ONE simple fraction rule: (central angle / 360°) or (radians / 2π) = (arc length / 2πr) = (sector area / πr^2). Also know arc length s = rθ directly when θ is in RADIANS! Degrees -> Radians = multiply by π/180°.",
    solveBlueprint: [
      "Check whether angle is in Degrees (out of 360°) or Radians (out of 2π).",
      "Arc length = (θ / total circle) * 2πr; Sector area = (θ / total circle) * πr^2.",
      "Quick shortcut: in radians, Arc = r * θ and Sector Area = (1/2) * r^2 * θ.",
    ],
  },
  E1: {
    ruleTitle: "Sentence Boundaries (Independent Clauses, Semicolons & Comma Splices)",
    whenAndHow:
      "A comma ALONE can NEVER join two Independent Clauses (complete sentences) — that's a Comma Splice! To join two ICs, you MUST use: (1) Period, (2) Semicolon ;, (3) Colon :, or (4) Comma + FANBOYS (for, and, nor, but, or, yet, so).",
    solveBlueprint: [
      "Read BEFORE the blank/punctuation: is it a complete sentence (IC) or fragment/dependent clause (DC)?",
      "Read AFTER the blank: is it a complete sentence (IC) or fragment/list/modifier (DC)?",
      "IC + IC needs `.`, `;`, `:`, or `, FANBOYS`. If one side is DC (cannot stand alone), semicolons and periods are IMMEDIATELY WRONG!",
    ],
  },
  E2: {
    ruleTitle: "Colons, Paired Dashes, Commas & Essential Modifiers",
    whenAndHow:
      "Paired punctuation rule: a nonessential appositive/aside MUST open AND close with matching marks (comma...comma OR dash...dash — never mix a comma with a dash!). A colon `:` MUST have a complete standalone sentence BEFORE it. Essential names/titles have ZERO commas around them.",
    solveBlueprint: [
      "Match pairs visually: if the sentence opens an aside with a comma (or dash) later, you MUST close with the same mark.",
      "Test colons strictly: cut everything at the colon — does the left side stand alone as a full sentence? If no, reject the colon.",
      "Do NOT put commas between a job title/category and a specific name ('physicist Marie Curie' takes NO commas!).",
    ],
  },
  E3: {
    ruleTitle: "Subject-Verb Agreement (Stripping Prepositional & Inverted Modifiers)",
    whenAndHow:
      "SAT hides the true subject behind long 'of/in/with/for' prepositional phrases, appositives between commas, OR inverted order ('Among the ruins WERE/WAS...'). Strip every modifier to expose the exact core subject -> singular subjects take '-s' verbs (is/was/has/runs); plural take base verbs (are/were/have/run).",
    solveBlueprint: [
      "Cross out every phrase between commas and every prepositional phrase ('of...', 'with...', 'in...') before the verb.",
      "Ignore the noun right next to the blank! Connect your true subject directly to the verb choice.",
      "Tricky SAT singulars: each, every, neither, anyone, 'the number of', gerunds ('Studying... IS'). Tricky plural: 'a number of... ARE'.",
    ],
  },
  E4: {
    ruleTitle: "Verb Tense, Pronouns, Parallelism & Apostrophes",
    whenAndHow:
      "Lock verb tense to nearby time clues & other verbs in the sentence. Match plural/singular pronouns cleanly ('they/their/themselves' vs 'it/its'). Apostrophes: `its` = possessive, `it's` = it is; plural possessive = `students'` (after s), singular = `student's`.",
    solveBlueprint: [
      "Check nearby verbs and date cues for tense consistency (past vs present vs future perfect).",
      "For apostrophe questions: replace `it's`/`they're` with `it is`/`they are` to test if contraction fits, and check whether the noun is singular or plural BEFORE adding `'s` vs `s'`.",
      "In lists/comparisons, verify parallel structure and logical comparison ('heights of pines' vs 'heights of oaks', NOT 'oaks'!).",
    ],
  },
  E5: {
    ruleTitle: "Dangling & Misplaced Opening Modifiers",
    whenAndHow:
      "CRITICAL 100% SAT RULE: Whenever a sentence starts with an introductory descriptive phrase ending in a comma ('Built in 1924, ...' or 'Known for her novels, ...'), the VERY FIRST NOUN/SUBJECT immediately AFTER that comma MUST be the exact person or thing described by the opening phrase!",
    solveBlueprint: [
      "Read the introductory phrase up to the first comma and ask: 'WHO or WHAT is doing/being this?'",
      "Look IMMEDIATELY at the first noun after the comma (ignore possessive modifiers like 'the author's...' — 'the author's book' starts with 'book', NOT 'author'!).",
      "Pick the ONLY choice starting directly with that true doer/subject.",
    ],
  },
  X1: {
    ruleTitle: "Transitions (Logic First Before Looking at Choices)",
    whenAndHow:
      "Read the sentence BEFORE and AFTER the blank first and name the relationship in your head: (1) Same-direction add (`Moreover`, `In addition`, `Furthermore`), (2) Cause -> Effect (`Therefore`, `Thus`, `Consequently`), (3) Contrast/Opposite (`However`, `Nevertheless`, `Conversely`), (4) Specific example (`For instance`, `Specifically`).",
    solveBlueprint: [
      "Cover the choices, read Sentence 1 and Sentence 2, and mentally fill the gap with one plain word (AND / BUT / SO / FOR EXAMPLE).",
      "Eliminate ANY two choices that mean the same thing (if 'However' and 'Nevertheless' both appear, BOTH are usually wrong unless one subtly shifts!).",
      "Verify `Indeed` (intensifying confirmation) vs `Specifically` (narrowing) vs `Conversely` (opposite reversal).",
    ],
  },
  X2: {
    ruleTitle: "Rhetorical Synthesis (Goal-First Bullet Selection)",
    whenAndHow:
      "Ignore the bullet notes first! Read the PROMPT GOAL first ('The student wants to highlight a similarity / emphasize a difference / introduce X to an unfamiliar audience...'). Every wrong answer is usually factually true from the notes but misses PART of the exact goal!",
    solveBlueprint: [
      "Underline EVERY requirement inside the 'wants to...' sentence (usually 2 requirements: e.g., BOTH mention date AND contrast two studies).",
      "Check all 4 choices strictly against the GOAL first — eliminate any choice missing one half of the prompt's requirement.",
      "Verify final choice stays 100% faithful to the bullet notes.",
    ],
  },
  I1: {
    ruleTitle: "Central Ideas & Direct Passage Details",
    whenAndHow:
      "Answer MUST cover the main focus of the ENTIRE paragraph without adding outside assumptions, extremes ('always', 'never', 'only'), or focusing exclusively on one tiny supporting example.",
    solveBlueprint: [
      "Summarize the passage's topic + main claim in 1 simple sentence before checking choices.",
      "Eliminate choices with extreme words not stated in text or statements contradicting any line.",
      "Verify every phrase in the winning choice maps back directly to the passage.",
    ],
  },
  I2: {
    ruleTitle: "Logical Inferences ('1-Inch Rule')",
    whenAndHow:
      "For 'Which choice most logically completes the text?', do NOT leap creatively beyond the text! SAT inferences take ONE tight, airtight step connecting the final contrast ('since...', 'therefore...', 'however...') to its direct consequence.",
    solveBlueprint: [
      "Trace the exact logic chain sentence by sentence — especially the transition/contrast right before the blank (`Yet`, `However`, `Suggesting that...`).",
      "Predict what the blank MUST say to stay logically consistent with the premise.",
      "Reject choices bringing in new unmentioned causes, reversing correlation/causation, or over-generalizing beyond the named group.",
    ],
  },
  I3: {
    ruleTitle: "Command of Evidence: Textual (Support or Weaken Claim)",
    whenAndHow:
      "Translate the specific hypothesis/claim into a crisp 'YES criterion' (support) or 'NO criterion' (weaken) BEFORE looking at choices or quotations. The right choice directly proves or disproves that exact mechanism/claim — not merely a related background topic!",
    solveBlueprint: [
      "Identify the EXACT claim being tested (watch qualifiers like 'unlike X', 'exclusively because of Y').",
      "State cleanly what evidence you would need to see to prove (or undermine) that exact claim.",
      "Reject choices that merely discuss the same topic without testing the claim's causal or comparative link.",
    ],
  },
  I4: {
    ruleTitle: "Command of Evidence: Quantitative (Tables & Charts)",
    whenAndHow:
      "Check TWO tests sequentially: (1) Is the choice FACTUALLY TRUE in the table/graph (check row/column labels and units carefully!)? (2) Does it ACTUALLY SUPPORT the student's claim in the text? SAT loves true statements from the chart that don't actually prove the argument!",
    solveBlueprint: [
      "Read title, axis labels, units (%, thousands, mg), and legend BEFORE checking choices.",
      "Eliminate any choice whose numbers contradict or misread the table/graph.",
      "Verify the remaining choice directly backs the specific comparison or conclusion stated in the passage.",
    ],
  },
  C1: {
    ruleTitle: "Words in Context (Predict First From Clues)",
    whenAndHow:
      "Never plug choices blindly first! Read the sentence around the blank, find the exact clue word or punctuation (colon/dash/contrast trigger like `although`, `whereas`), predict your OWN simple word/meaning, then pick the choice matching that precise sense and tone.",
    solveBlueprint: [
      "Cover choices and fill the blank with your own plain word + check positive/negative charge.",
      "Look for parallel clues or contrast words in the sentence before or after the blank.",
      "Watch secondary meanings (e.g., `check` = restrain, `harbor` = hold internally, `yield` = produce/give way).",
    ],
  },
  C2: {
    ruleTitle: "Text Structure & Sentence Function",
    whenAndHow:
      "Read what EACH part of the text DOES chronologically (`Introduces a common belief -> presents counterevidence -> proposes an alternative`). When asked the function of an underlined sentence, look directly at how it connects the sentence BEFORE it to the sentence AFTER it.",
    solveBlueprint: [
      "Track structural verbs accurately (`challenges`, `qualifies`, `illustrates`, `contextualizes`).",
      "Reject choices that get the tone/stance backwards (e.g., saying 'defends' when the text 'questions').",
      "Match the flow from start of passage to end in exact order.",
    ],
  },
  C3: {
    ruleTitle: "Cross-Text Connections (Text 1 vs Text 2)",
    whenAndHow:
      "Read Text 1 cleanly and tag its core claim; read Text 2 and tag HOW Text 2 responds to Text 1 (completely agrees, partially agrees on premise but disagrees on cause/scope, or directly refutes).",
    solveBlueprint: [
      "Summarize Text 1's argument in 5–8 words in your head.",
      "Summarize Text 2's stance and note the EXACT point of agreement or friction with Text 1.",
      "Watch the perspective asked: 'How would the author of Text 2 respond to the underlined claim in Text 1?'",
    ],
  },
};

export function getConceptRule(archetypeCode?: string): ConceptRuleCard | null {
  if (!archetypeCode) return null;
  return CONCEPT_RULES_BY_CODE[archetypeCode.toUpperCase()] || null;
}
