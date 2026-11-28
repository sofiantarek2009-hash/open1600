"""46 Digital SAT Question Archetypes across all 8 domains + deterministic classifier."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class ArchetypeDef:
    code: str
    domain_id: str
    section: str
    skill: str
    name: str
    how_to_spot: str
    method: str
    desmos_shortcut: str
    main_trap: str
    worked_example: str


ARCHETYPES: tuple[ArchetypeDef, ...] = (
    # ==================== ALGEBRA (A1 - A8) ====================
    ArchetypeDef(
        code="A1",
        domain_id="algebra",
        section="math",
        skill="Linear equations in one variable",
        name="Linear Equations & Target Expressions",
        how_to_spot="Single-variable linear equation where the final question asks for `3x - 2`, `2x + 5`, or `x/4` instead of `x`.",
        method="Solve cleanly for `x`, then circle and evaluate the exact expression asked in the last sentence.",
        desmos_shortcut="Type the equation using `x` only to draw a vertical line at the solution, then compute the target expression on line 2.",
        main_trap="Picking the value of `x` itself—College Board almost always puts `x` as Choice A.",
        worked_example="If `4x - 7 = 2x + 11`, find `3x - 2`: `x = 9`, so `3(9) - 2 = 25`.",
    ),
    ArchetypeDef(
        code="A2",
        domain_id="algebra",
        section="math",
        skill="Systems of two linear equations in two variables",
        name="Constant k for No Solution / Infinite Solutions",
        how_to_spot="A linear equation or 2-equation system with constant `k`, `a`, or `p` asking for 'no solution' or 'infinitely many solutions'.",
        method="Align both equations in `Ax + By = C` form. No solution: `A1/A2 = B1/B2 != C1/C2`. Infinite solutions: all three ratios equal.",
        desmos_shortcut="Graph both equations with slider `k`. Slide `k` until lines are strictly parallel (no solution) or overlap completely (infinite).",
        main_trap="Mixing up parallel vs coincident conditions or failing to align `x` and `y` on the same side before comparing ratios.",
        worked_example="`kx - 6y = 12` and `4x - 3y = 5` have no solution when `k/4 = -6/-3 = 2`, so `k = 8`.",
    ),
    ArchetypeDef(
        code="A3",
        domain_id="algebra",
        section="math",
        skill="Linear equations in one variable",
        name="Absolute Value Equations & Sum of Roots",
        how_to_spot="Bars `|ax + b| = c` or `|ax + b| = cx + d` asking for solutions or the sum/product of all solutions.",
        method="Isolate `|u|` first. If right side is negative, 0 solutions. Otherwise split into `u = +rhs` and `u = -rhs`, and verify `rhs >= 0`.",
        desmos_shortcut="Graph `y = |LHS|` and `y = RHS` (or type `LHS = RHS` directly) and click every intersection point.",
        main_trap="Forgetting to check negative right-hand expressions (extraneous root) or only reporting the positive branch.",
        worked_example="`|3x - 6| - 5 = 10 -> |3x - 6| = 15`, roots `7` and `-3`, sum `= 4`.",
    ),
    ArchetypeDef(
        code="A4",
        domain_id="algebra",
        section="math",
        skill="Linear functions",
        name="Slope & Intercept Interpretation in Context",
        how_to_spot="Word problem defining `C(n) = mx + b` or `W(t) = 480 - 16t` and asking what a number means physically.",
        method="Slope `m` = rate of change per 1 unit of input. `y`-intercept `b` = starting value at `x = 0`. `x`-intercept = input when output hits 0.",
        desmos_shortcut="Graph `y = 480 - 16x` and click both `(0, 480)` and `(30, 0)` to confirm which axis represents minutes vs gallons.",
        main_trap="Swapping input and output units or confusing total change with rate per unit.",
        worked_example="In `W(t) = 480 - 16t`, `W(30) = 0` means it takes 30 minutes for the tank to drain completely.",
    ),
    ArchetypeDef(
        code="A5",
        domain_id="algebra",
        section="math",
        skill="Linear functions",
        name="Linear Function from Two Points or Table",
        how_to_spot="Given `f(2) = 11`, `f(6) = 23` or an `(x, y)` table asking for `f(-1)` or the equation.",
        method="Compute `m = (y2 - y1)/(x2 - x1)`, plug one point into `y = mx + b` for `b`, then evaluate.",
        desmos_shortcut="Enter `x_1 = [2, 6]` and `y_1 = [11, 23]`, run `y_1 ~ m x_1 + b`, then compute `m(-1) + b`.",
        main_trap="Computing `run / rise` instead of `rise / run` or stopping after finding `b`.",
        worked_example="Points `(2, 11), (6, 23) -> m = 3, b = 5 -> f(-1) = 2`.",
    ),
    ArchetypeDef(
        code="A6",
        domain_id="algebra",
        section="math",
        skill="Linear equations in two variables",
        name="Standard Form, Parallel & Perpendicular Lines",
        how_to_spot="Line in `Ax + By = C` form, asking for a parallel or perpendicular line through a given point.",
        method="Slope of `Ax + By = C` is `-A/B`. Parallel uses same slope `m`; perpendicular uses negative reciprocal `-1/m`.",
        desmos_shortcut="Graph the original line and point-slope candidate `y - y1 = m(x - x1)` to verify right angles and exact intercepts visually.",
        main_trap="Taking reciprocal `B/A` without flipping the sign (`-1/m`).",
        worked_example="`4x + 6y = 15` has `m = -2/3`; perpendicular through `(2, 7)` has `m = 3/2` and `y`-int `(0, 4)`.",
    ),
    ArchetypeDef(
        code="A7",
        domain_id="algebra",
        section="math",
        skill="Systems of two linear equations in two variables",
        name="Two-Variable Word Systems & Linear Combinations",
        how_to_spot="Two totals (items + revenue, small + large boxes) OR two equations asking for `ax + by` directly.",
        method="Check first if adding or subtracting the equations directly yields the asked expression; otherwise solve via elimination.",
        desmos_shortcut="Replace non-x/y variables with `x` and `y`, type both equations as given, and click the intersection.",
        main_trap="Answering for the wrong variable (e.g., giving adult tickets instead of student tickets).",
        worked_example="`5x + 3y = 29` and `2x + 6y = 26` added directly give `7x + 9y = 55`.",
    ),
    ArchetypeDef(
        code="A8",
        domain_id="algebra",
        section="math",
        skill="Linear inequalities in one or two variables",
        name="Systems of Inequalities & Feasible Region Bounds",
        how_to_spot="Two inequalities asking which point `(x, y)` works, quadrant exclusions, or max/min parameter `k`.",
        method="Test boundary lines directly (`< / >` dashed excludes points on line; `<= / >=` solid includes them). Solve boundary intersections.",
        desmos_shortcut="Graph both inequalities and plot candidate points `(a, b)` or add slider `k` to watch where the overlap region moves.",
        main_trap="Accepting a point lying directly on a strict dashed `<` or `>` boundary.",
        worked_example="For `y >= 3x + 6` and `y <= -x + k` to have no `x >= 0` solutions, `k < 6`, so max integer `k = 5`.",
    ),

    # ==================== ADVANCED MATH (M1 - M9) ====================
    ArchetypeDef(
        code="M1",
        domain_id="advanced_math",
        section="math",
        skill="Equivalent expressions",
        name="Polynomial & Rational Equivalent Expressions",
        how_to_spot="'Which expression is equivalent to...' involving subtraction, rational sums, or factoring.",
        method="Distribute minus signs across every term; combine rational fractions over the LCD.",
        desmos_shortcut="Graph `y = original` and `y = choice` (for 2 variables, set the 2nd variable to `2.7`). The exact match overlaps completely.",
        main_trap="Dropping the negative sign on the 2nd or 3rd term inside subtracted parentheses.",
        worked_example="`4/(x-3) + x/(x+3) = (x^2 + x + 12)/(x^2 - 9)`.",
    ),
    ArchetypeDef(
        code="M2",
        domain_id="advanced_math",
        section="math",
        skill="Equivalent expressions",
        name="Fractional Exponents & Radicals",
        how_to_spot="Cube/nth roots with exponents `(27 x^6 y^4)^{1/3}` or matching exponential bases `8^{2x} = 4^{x+3}`.",
        method="Rewrite radicals as `x^{power/root}`. Split integer leftovers so `y^{4/3} = y^1 * y^{1/3}`.",
        desmos_shortcut="Pin any secondary variables to prime decimals like `y = 2.7` and compare `f(x)` graphs for `x > 0`.",
        main_trap="Dividing the coefficient (like `27 / 3 = 9`) instead of taking the cube root (`27^{1/3} = 3`).",
        worked_example="`(27 x^6 y^4)^{1/3} = 3 x^2 y * cbrt(y)`.",
    ),
    ArchetypeDef(
        code="M3",
        domain_id="advanced_math",
        section="math",
        skill="Nonlinear equations in one variable",
        name="Quadratic Factoring, Roots & Vieta's Formulas",
        how_to_spot="Quadratic equation asking for roots, sum of solutions, or product of solutions.",
        method="Move everything to `= 0` first. Sum of roots `r1 + r2 = -b/a`, product `r1 * r2 = c/a`.",
        desmos_shortcut="Graph `y = ax^2 + bx + c` and click x-intercepts, then add/multiply directly.",
        main_trap="Computing `-b/a` before moving all terms onto one side (`= 0`).",
        worked_example="`2x^2 - 11x - 21 = 0` has roots `7` and `-3/2`; sum `= 11/2`.",
    ),
    ArchetypeDef(
        code="M4",
        domain_id="advanced_math",
        section="math",
        skill="Nonlinear equations in one variable",
        name="Extraneous Roots (Radical & Rational Equations)",
        how_to_spot="`sqrt(ax + b) = cx + d` or `1/(x-k)` equations where squaring/clearing denominators introduces fake roots.",
        method="Solve algebraically, then plug every candidate back into the ORIGINAL equation; reject negatives under `sqrt` or `sqrt = negative`.",
        desmos_shortcut="Graph `y = LHS` and `y = RHS`. Desmos ONLY plots true real intersections and hides extraneous roots.",
        main_trap="Including the extraneous root when asked for the sum of solutions.",
        worked_example="`sqrt(3x + 10) = x -> x = 5` works; `x = -2` gives `2 = -2` (extraneous). Only valid root is `5`.",
    ),
    ArchetypeDef(
        code="M5",
        domain_id="advanced_math",
        section="math",
        skill="Nonlinear equations in one variable",
        name="Discriminant (0, 1, or 2 Real Solutions & Tangency)",
        how_to_spot="Quadratic or parabola-line system with parameter `c` or `k` having 'exactly one solution' or 'no real solutions'.",
        method="Combine into `Ax^2 + Bx + C = 0` and apply `b^2 - 4ac`: `>0` (2 roots), `=0` (1 root), `<0` (0 roots).",
        desmos_shortcut="Graph the unshifted quadratic `y = ax^2 + bx`, click its vertex `(h, k)`, and shift by `-k` (or use slider `c` until tangent).",
        main_trap="Using `c` from only one side of the equation without subtracting the linear line `mx + k` first.",
        worked_example="`3x^2 - 18x + c = 0` has 1 solution when `(-18)^2 - 12c = 0 -> c = 27`.",
    ),
    ArchetypeDef(
        code="M6",
        domain_id="advanced_math",
        section="math",
        skill="Nonlinear equations in one variable",
        name="Polynomial & Rational Identities ('For All x')",
        how_to_spot="Equation containing unknown constants `A, B, k` stated to be 'true for all values of x'.",
        method="Clear denominators or expand both sides and equate coefficients of matching powers of `x` (`x^2`, `x`, constant).",
        desmos_shortcut="Pick 3–4 non-zero decimal test values away from asymptotes: `x_1 = [1.3, 2.7, 4.1]` and run `LHS(x_1) ~ RHS(x_1)`.",
        main_trap="Using `x = 0` or `x = 1` alone, which leaves insufficient equations for multiple unknowns.",
        worked_example="`(2x+5)/(x+2) = A + B/(x+2) -> 2 + 1/(x+2) -> A=2, B=1`.",
    ),
    ArchetypeDef(
        code="M7",
        domain_id="advanced_math",
        section="math",
        skill="Systems of equations in two variables",
        name="Nonlinear Systems (Parabola + Line / Circle)",
        how_to_spot="Two equations in `x, y` where at least one is `x^2` or `(x-h)^2 + (y-k)^2`.",
        method="Substitute the linear equation into the quadratic/circle and solve the resulting 1-variable quadratic.",
        desmos_shortcut="Graph both equations directly and click every intersection dot.",
        main_trap="Solving for `x` and stopping when the prompt asks for `y1 + y2` or `(x, y)`.",
        worked_example="`y = x^2 + 4x - 5` and `y = 2x + 3` cross at `(-4, -5)` and `(2, 7)` -> `y1 + y2 = 2`.",
    ),
    ArchetypeDef(
        code="M8",
        domain_id="advanced_math",
        section="math",
        skill="Nonlinear functions",
        name="Parabola Vertex, Symmetry & Minimum/Maximum",
        how_to_spot="Quadratic function `a(x-h)^2 + k`, factored `a(x-r1)(x-r2)`, or standard `ax^2 + bx + c` asking for min/max or vertex.",
        method="From factored form: `x_v = (r1 + r2)/2`. From standard form: `x_v = -b/(2a)`, then plug in `x_v` to get `y_v`.",
        desmos_shortcut="Graph `y = f(x)` and click the vertex dot directly.",
        main_trap="Giving `x_vertex` instead of `y_vertex` when asked for the 'minimum value' of `f(x)`.",
        worked_example="`h(x) = 3x^2 - 24x + 59` has `x_v = 4`, minimum value `h(4) = 11`.",
    ),
    ArchetypeDef(
        code="M9",
        domain_id="advanced_math",
        section="math",
        skill="Nonlinear functions",
        name="Exponential Growth, Decay, Cycles & Shifted Baselines",
        how_to_spot="`a(1 +/- r)^{t/k}` models, half-life/doubling cycles, or percent change per `k` hours/years, or `+ c` asymptote shifts.",
        method="Multiplier = `1 + r` (growth) or `1 - r` (decay). Exponent = `t / cycle_length`. For `t=0`, check initial value `a + c`.",
        desmos_shortcut="Plug `t = cycle_length` and verify the function hits the expected next value, or regress table points with `y_1 ~ a b^{x_1}`.",
        main_trap="Putting decay percentage `0.20` inside parentheses instead of `1 - 0.20 = 0.80`, or multiplying exponent `6t` instead of `t/6`.",
        worked_example="Losing 20% every 6 hours from 250g gives `M(t) = 250(0.80)^{t/6}`.",
    ),

    # ==================== PROBLEM-SOLVING & DATA ANALYSIS (S1 - S7) ====================
    ArchetypeDef(
        code="S1",
        domain_id="problem_solving_data",
        section="math",
        skill="Ratios, rates, proportional relationships, and units",
        name="Rates, Ratios & Squared/Cubed Unit Conversions",
        how_to_spot="Speed/density conversions OR converting square feet to square meters / cubic centimeters to cubic meters.",
        method="Set up fraction chain so units cancel. For area convert factor `k^2`; for volume convert factor `k^3`.",
        desmos_shortcut="Multiply directly with explicit powers like `45 * 3.28^2`.",
        main_trap="Multiplying an area or volume only once by the linear conversion factor `k` instead of `k^2` or `k^3`.",
        worked_example="`45 m^2 * (3.28 ft / 1 m)^2 = 45 * 10.7584 = 484.13 sq ft`.",
    ),
    ArchetypeDef(
        code="S2",
        domain_id="problem_solving_data",
        section="math",
        skill="Percentages",
        name="Sequential Percents & Reverse Percent Change",
        how_to_spot="Successive discounts/markups, 'p% greater than q', OR finding original price AFTER a markup/discount.",
        method="Multiply multipliers sequentially (`0.75 * 0.90`). For reverse percent, divide by `(1 +/- p)`—NEVER multiply back!",
        desmos_shortcut="Solve `1.15 * x ~ 92` directly or plug `r = 100` for percent chains.",
        main_trap="Adding successive discounts (`25% + 10% = 35%`) or subtracting 15% from the post-increase price.",
        worked_example="After +15% markup price is $92 -> original `92 / 1.15 = $80`.",
    ),
    ArchetypeDef(
        code="S3",
        domain_id="problem_solving_data",
        section="math",
        skill="One-variable data: Distributions and measures of center and spread",
        name="Mean, Median, Range & Standard Deviation Shifts",
        how_to_spot="Dot plots, bar frequency charts, adding an outlier, or multiplying/adding a constant to every data point.",
        method="`Sum = Mean * n`. Adding `+c` shifts mean/median by `+c` (SD/range unchanged). Outliers pull mean & SD strongly, median stays stable.",
        desmos_shortcut="Put the list into `A = [...]` and run `mean(A)`, `median(A)`, `stdev(A)`, or `mean([..., k]) ~ target`.",
        main_trap="Assuming an outlier changes the median or forgetting to divide total sum by the new count `n + 1`.",
        worked_example="12 students mean 78 (`sum=936`); 13th raises mean to 80 (`sum=1040`) -> 13th score = `104`.",
    ),
    ArchetypeDef(
        code="S4",
        domain_id="problem_solving_data",
        section="math",
        skill="Two-variable data: Models and scatterplots",
        name="Scatterplots, Lines of Best Fit & Residuals",
        how_to_spot="Scatterplot or best-fit equation asking for predicted vs actual difference or linear vs exponential model.",
        method="Plug `x` into model for `predicted y`. Residual = `actual - predicted`. Constant add = linear; constant ratio = exponential.",
        desmos_shortcut="Enter data into `x_1, y_1` table and compute residuals or run `y_1 ~ a b^{x_1}`.",
        main_trap="Reversing `actual - predicted` sign or misreading axis units (e.g., thousands of dollars).",
        worked_example="Model gives `15.9` ($15,900) at `x=6`; actual $18,200 is $2,300 above predicted.",
    ),
    ArchetypeDef(
        code="S5",
        domain_id="problem_solving_data",
        section="math",
        skill="Probability and conditional probability",
        name="Two-Way Tables & Conditional Probability",
        how_to_spot="Table or bag of marbles asking 'Given X, what is the probability of Y' or 'if a [subgroup] is chosen at random...'.",
        method="Conditioned group goes into the DENOMINATOR ONLY—never use the grand total unless unconditioned!",
        desmos_shortcut="Solve unknown counts like `8 / (20 + k) ~ 2 / 7` directly in Desmos.",
        main_trap="Using the grand table total in the denominator instead of the row/column total of the given condition.",
        worked_example="Out of 120 commuters taking 30+ min, 72 ride Train -> `P = 72/120 = 3/5`.",
    ),
    ArchetypeDef(
        code="S6",
        domain_id="problem_solving_data",
        section="math",
        skill="Inference from sample statistics and margin of error",
        name="Margin of Error & Population Estimates",
        how_to_spot="Survey results reporting `p%` with `margin of error +/- e%`, asking for plausible population values.",
        method="Plausible interval is `[p - e, p + e]`. Multiply bounds by population size for count estimates. Larger `n` shrinks margin of error.",
        desmos_shortcut="Compute `[ (p - e)*N, (p + e)*N ]` cleanly.",
        main_trap="Treating sample estimate as exact or saying larger samples increase margin of error.",
        worked_example="`18% +/- 2%` of 90,000 -> plausible `[16%, 20%]` -> `14,400` to `18,000`.",
    ),
    ArchetypeDef(
        code="S7",
        domain_id="problem_solving_data",
        section="math",
        skill="Evaluating statistical claims: Observational studies and experiments",
        name="Random Sampling vs. Random Assignment (Causation)",
        how_to_spot="Research study scenario asking which conclusion about causation or population generalization is valid.",
        method="Random SAMPLE -> generalizes to sampled population ONLY. Random ASSIGNMENT -> supports causation. Observational = association only.",
        desmos_shortcut="N/A — rule checklist: Sample = Who, Assignment = Cause.",
        main_trap="Picking choices that claim causation from an observational study or generalize beyond the sampled group.",
        worked_example="Random Oregon violinists observed practicing >5h -> positive association for Oregon high school violinists only.",
    ),

    # ==================== GEOMETRY & TRIGONOMETRY (G1 - G8) ====================
    ArchetypeDef(
        code="G1",
        domain_id="geometry_trig",
        section="math",
        skill="Area and volume",
        name="Area, Surface Area & Volume of Solids",
        how_to_spot="Cylinder, cone, sphere, prism, or open-top box asking for volume, height, or total surface area.",
        method="Look up volume formula in Reference Sheet (`V = pi r^2 h`, etc.); build surface area by summing every exposed face.",
        desmos_shortcut="Plug dimensions directly into `2(lw + lh + wh)` or `pi r^2 h` in Desmos.",
        main_trap="Using diameter instead of radius, forgetting to halve/third for cones/pyramids, or missing open-top exclusions.",
        worked_example="Prism `l=8, w=5, V=280 -> h=7`, so `SA = 2(40 + 56 + 35) = 262`.",
    ),
    ArchetypeDef(
        code="G2",
        domain_id="geometry_trig",
        section="math",
        skill="Area and volume",
        name="2D/3D Scaling (k, k^2, k^3) & Inscribed Shapes",
        how_to_spot="Similar 2D/3D solids scaled by `k` OR a square/triangle inscribed in a circle.",
        method="Lengths scale by `k`, areas by `k^2`, volumes by `k^3`. For inscribed square in circle: square diagonal = circle diameter `2r`.",
        desmos_shortcut="Compute `V_1 * k^3` or `diagonal / sqrt(2)` directly.",
        main_trap="Scaling volume by `k` or `k^2` instead of `k^3`, or using `r` instead of `2r` as inscribed square diagonal.",
        worked_example="Similar cone with `3x` dimensions has volume `24 * 3^3 = 648`.",
    ),
    ArchetypeDef(
        code="G3",
        domain_id="geometry_trig",
        section="math",
        skill="Lines, angles, and triangles",
        name="Parallel Lines, Transversals & Exterior Angles",
        how_to_spot="Two parallel lines crossed by a transversal OR exterior angle of a triangle.",
        method="Alternate interior / corresponding angles are equal; same-side interior angles sum to 180. Exterior angle = sum of two remote interiors.",
        desmos_shortcut="Type `(5x - 12) + (3x + 28) = 180` in Desmos for instant `x`.",
        main_trap="Giving interior `angle C` when the prompt asks for the exterior angle at `C`.",
        worked_example="Same-side interior `(5x-12) + (3x+28) = 180 -> 8x = 164 -> x = 20.5`.",
    ),
    ArchetypeDef(
        code="G4",
        domain_id="geometry_trig",
        section="math",
        skill="Lines, angles, and triangles",
        name="Similar Triangles & Vertex Correspondence",
        how_to_spot="Triangles `PQR` and `STU` are similar (or share two angles / parallel segment inside triangle).",
        method="Match letters in exact order (`P<->S, Q<->T, R<->U`) to pair corresponding sides and multiply by linear scale factor `k`.",
        desmos_shortcut="Compute ratio `ST / PQ` and multiply target side directly.",
        main_trap="Pairing non-corresponding sides or returning full perimeter instead of the requested side.",
        worked_example="`QR = 24 - 6 - 10 = 8`; scale `15/6 = 2.5 -> TU = 8 * 2.5 = 20`.",
    ),
    ArchetypeDef(
        code="G5",
        domain_id="geometry_trig",
        section="math",
        skill="Right triangles and trigonometry",
        name="Right Triangles, Triples & Special Triangles (30-60-90 / 45-45-90)",
        how_to_spot="Isosceles triangle altitude, `30-60-90` or `45-45-90` angles, or integer legs matching Pythagorean triples.",
        method="Check `(3,4,5)`, `(5,12,13)`, `(8,15,17)`, `(7,24,25)` first. Special triangles: `(x, x*sqrt(3), 2x)` and `(s, s, s*sqrt(2))`.",
        desmos_shortcut="Evaluate `0.5 * base * sqrt(side^2 - (base/2)^2)` directly.",
        main_trap="Giving short leg `x` when asked for hypotenuse `2x`.",
        worked_example="`30-60-90` perimeter `x(3 + sqrt(3)) = 18 + 6*sqrt(3) -> x = 6`, hypotenuse `= 12`.",
    ),
    ArchetypeDef(
        code="G6",
        domain_id="geometry_trig",
        section="math",
        skill="Right triangles and trigonometry",
        name="SOH-CAH-TOA & Complementary sin(x) = cos(90 - x)",
        how_to_spot="`sin(A)`, `cos(B)`, `tan(X)` ratios or `sin(A) = cos(B)` in a right triangle.",
        method="`sin = opp/hyp`, `cos = adj/hyp`, `tan = opp/adj`. When `sin(A) = cos(B)` for acute angles, `A + B = 90 deg` (or `pi/2 rad`).",
        desmos_shortcut="Switch Wrench to DEGREES, check `sin(38) = cos(2k + 14)` or verify numeric ratios.",
        main_trap="Swapping opposite vs adjacent legs from the wrong acute vertex.",
        worked_example="`sin(38) = cos(2k+14) -> 38 + 2k + 14 = 90 -> k = 19`.",
    ),
    ArchetypeDef(
        code="G7",
        domain_id="geometry_trig",
        section="math",
        skill="Circles",
        name="Circle Equations (Standard Form & Completing Square)",
        how_to_spot="`x^2 + Ax + y^2 + By = C` or given center `(h, k)` and point asking for radius/equation.",
        method="Standard form `(x-h)^2 + (y-k)^2 = r^2`. Complete square by adding `(A/2)^2 + (B/2)^2` to RHS.",
        desmos_shortcut="Type `x^2 - 10x + y^2 + 6y = 15` straight into Desmos! Click top and bottom points and halve the vertical span for radius.",
        main_trap="Forgetting to square `r` on the RHS or forgetting to add `(A/2)^2` and `(B/2)^2` to the RHS.",
        worked_example="`x^2 - 10x + y^2 + 6y = 15 -> (x-5)^2 + (y+3)^2 = 49 -> r = 7`.",
    ),
    ArchetypeDef(
        code="G8",
        domain_id="geometry_trig",
        section="math",
        skill="Circles",
        name="Arc Length, Radians & Sector Area",
        how_to_spot="Minor/major arc length `s`, sector area, or converting degrees to radians.",
        method="`Arc / (2*pi*r) = Sector / (pi*r^2) = theta / 360 = theta_rad / (2*pi)`. In radians, `s = r*theta`.",
        desmos_shortcut="Compute `(arc / (2*pi*r)) * 360` directly.",
        main_trap="Using `pi*r` instead of `2*pi*r` for circumference or mixing degrees with radians.",
        worked_example="Radius 12 (`C = 24*pi`), arc `5*pi` -> `(5/24) * 360 = 75 deg`.",
    ),

    # ==================== STANDARD ENGLISH CONVENTIONS (E1 - E5) ====================
    ArchetypeDef(
        code="E1",
        domain_id="standard_english",
        section="reading_writing",
        skill="Boundaries",
        name="Sentence Boundaries (IC + IC, Semicolons, Comma Splices)",
        how_to_spot="Punctuation variations (`,`, `;`, `.`, `, and`, `, however,`) at a clause junction.",
        method="Check left and right for complete sentences (IC). Only 4 legal joins for IC + IC: `.`, `;`, `, + FANBOYS`, or `:`/`—`.",
        desmos_shortcut="N/A — replace every `;` with a `.` mentally to check if both sides stand alone.",
        main_trap="Treating `however/therefore/moreover` like FANBOYS (creating a comma splice) or splitting subject from verb with a comma.",
        worked_example="`IC; however, IC` is legal; `IC, however, IC` is a comma splice.",
    ),
    ArchetypeDef(
        code="E2",
        domain_id="standard_english",
        section="reading_writing",
        skill="Boundaries",
        name="Colons, Paired Dashes, Appositives & Essential Names",
        how_to_spot="Choices switching between `:`, `—`, commas around a name/description, or no punctuation.",
        method="Everything BEFORE a colon MUST be a complete sentence. Nonessential pairs (`—...—` or `,... ,`) must match and survive deletion.",
        desmos_shortcut="N/A — cross out everything between the 2 commas or 2 dashes and read what remains.",
        main_trap="Mixing a dash on one side with a comma on the other, or putting commas around an essential name with no article ('physicist Maya Lin').",
        worked_example="`The 1968 photo—captured by Anders... Moon—sparked...` keeps paired em-dashes.",
    ),
    ArchetypeDef(
        code="E3",
        domain_id="standard_english",
        section="reading_writing",
        skill="Form, Structure, and Sense",
        name="Subject-Verb Agreement (Prep Phrases & Inverted Order)",
        how_to_spot="Choices alternate between singular (`is/lies/shifts`) and plural (`are/lie/shift`) verbs.",
        method="Cross out prepositional phrases (`of...`, `in...`, `, ... ,`). Watch inverted subjects sitting AFTER the verb (`Beneath the ice lie lakes`).",
        desmos_shortcut="N/A — 3 singular vs 1 plural choice shortcut: verify whether the true head noun is plural.",
        main_trap="Matching the verb to the closest plural/singular noun inside a prepositional phrase instead of the head subject.",
        worked_example="`Each of the bronze sculptures... bears` (head subject is singular `Each`).",
    ),
    ArchetypeDef(
        code="E4",
        domain_id="standard_english",
        section="reading_writing",
        skill="Form, Structure, and Sense",
        name="Verb Tense, Parallelism, Pronouns & Apostrophes",
        how_to_spot="Choices switch verb tense (`created/creates`), `-ing` vs conjugated verb, `its/it's`, or `s'/s/'s`.",
        method="Match surrounding time markers and parallel verbs; check singular vs plural possessive (`subjects' portraits`); `its` = possessive.",
        desmos_shortcut="N/A — expand `it's` to `it is` and `they're` to `they are` every time.",
        main_trap="Using `it's` for possessive, `-ing` without a finite main verb, or singular `'s` for plural owners.",
        worked_example="Past narrative `preserved... and created`; plural families -> `her subjects' portraits`.",
    ),
    ArchetypeDef(
        code="E5",
        domain_id="standard_english",
        section="reading_writing",
        skill="Form, Structure, and Sense",
        name="Dangling Opening Modifiers",
        how_to_spot="Sentence begins with an introductory participial phrase (`Having calibrated...`, `Known for...`) followed by a comma.",
        method="Ask 'WHO performed that opening action?' That exact noun/doer MUST appear immediately after the comma.",
        desmos_shortcut="N/A — circle the opening verb phrase, draw an arrow straight to the first noun after the comma.",
        main_trap="Placing a possessed noun (`the telescope's sensors`) right after the comma when a person (`the astrophysicists`) performed the action.",
        worked_example="`Having calibrated the spectrometer, the astrophysicists recorded...` (not `the telescope's sensors`).",
    ),

    # ==================== EXPRESSION OF IDEAS (X1 - X2) ====================
    ArchetypeDef(
        code="X1",
        domain_id="expression_ideas",
        section="reading_writing",
        skill="Transitions",
        name="Transitions (Contrast, Cause, Addition & Specifics)",
        how_to_spot="'Which choice completes the text with the most logical transition?'",
        method="Cover choices, read Sentence 1 and Sentence 2, pick one of 4 buckets (Addition, Contrast, Cause/Effect, Specific Example), then uncover.",
        desmos_shortcut="N/A — if two choices have identical meaning (e.g., `Consequently` and `As a result`), eliminate both immediately.",
        main_trap="Choosing `In fact` (reinforcement) when Sentence 2 contradicts Sentence 1 (needs `On the contrary` / `However`).",
        worked_example="Old belief: guilds stifled change. Evidence: guilds financed innovation -> `On the contrary,`.",
    ),
    ArchetypeDef(
        code="X2",
        domain_id="expression_ideas",
        section="reading_writing",
        skill="Rhetorical Synthesis",
        name="Rhetorical Synthesis (Goal-First Bullet Selection)",
        how_to_spot="Bullet list ('While researching..., a student has taken the following notes:') + specific goal in the question stem.",
        method="Read ONLY the prompt goal FIRST. Eliminate every option that fails any requirement in the goal—even if factually true from notes.",
        desmos_shortcut="N/A — if the goal asks for a 'difference' or 'similarity', the right answer MUST name both items explicitly.",
        main_trap="Picking a well-written, accurate summary of the wrong bullet points that misses the prompt's stated goal.",
        worked_example="Goal 'emphasize a difference between Iceland and Kenya' -> must state both 25% and 45%.",
    ),

    # ==================== INFORMATION & IDEAS (I1 - I4) ====================
    ArchetypeDef(
        code="I1",
        domain_id="info_ideas",
        section="reading_writing",
        skill="Central Ideas and Details",
        name="Central Ideas & Direct Passage Details",
        how_to_spot="Short passage asking 'Which choice best states the main idea' or 'According to the text...'.",
        method="Identify the pivot (`However`, `Yet`, `Inadvertently`) and summarize the main point in 1 plain phrase before checking A–D.",
        desmos_shortcut="N/A — reject choices with outside assumptions or extreme absolutes (`every`, `always`, `completely`).",
        main_trap="Picking a true detail from Sentence 1 that the author actually overturns later in the paragraph.",
        worked_example="Old intercropping assumption -> Li Long's field trial -> main idea is the finding overturning the assumption.",
    ),
    ArchetypeDef(
        code="I2",
        domain_id="info_ideas",
        section="reading_writing",
        skill="Inferences",
        name="Logical Inferences (1-Inch Rule)",
        how_to_spot="Passage ends with 'Consequently, ______' or 'researchers concluded that ______'.",
        method="Connect all given premises without adding external logic. The right answer sits one tiny step away from the final facts.",
        desmos_shortcut="N/A — check that every major premise in the paragraph contributes to the conclusion.",
        main_trap="Jumping to a policy prescription ('should be banned') or contradicting one premise.",
        worked_example="Terns fly farther to catch tailwinds and save fat -> minimizing energy matters more than shortest distance.",
    ),
    ArchetypeDef(
        code="I3",
        domain_id="info_ideas",
        section="reading_writing",
        skill="Command of Evidence: Textual",
        name="Textual Evidence (Support or Weaken Hypothesis)",
        how_to_spot="Researcher claims X causes Y, asking which finding/quotation best supports or weakens the claim.",
        method="Underline the exact proposed CAUSE/MECHANISM. To support: affirm that mechanism. To weaken: break the causal link or hold it constant and show the result persists.",
        desmos_shortcut="N/A — separate 'supports alternative explanation' from 'supports the stated researcher'.",
        main_trap="Picking a finding that supports the alternative hypothesis mentioned in Sentence 1 instead of the researcher's claim.",
        worked_example="Vance claims summarizing (not handwriting) causes recall -> holding summarizing equal while handwriting still wins WEAKENS Vance.",
    ),
    ArchetypeDef(
        code="I4",
        domain_id="info_ideas",
        section="reading_writing",
        skill="Command of Evidence: Quantitative",
        name="Quantitative Evidence (Tables & Charts)",
        how_to_spot="Data table or chart paired with a researcher's claim about trends, peaks, or diminishing returns.",
        method="Verify BOTH parts: (1) every number quoted matches the exact table row/column, and (2) the numbers prove the stated claim.",
        desmos_shortcut="N/A — verify differences (`84 - 71 = 13`) by quick mental check so miscalculated trap choices fail immediately.",
        main_trap="Choices that read real numbers from the table accurately while failing to support the claim (or miscalculating a delta).",
        worked_example="Flow `1.0->2.0` drops temp 13°C (+16W), while `2.0->3.0` drops 3°C (+36W) -> illustrates diminishing returns.",
    ),

    # ==================== CRAFT & STRUCTURE (C1 - C3) ====================
    ArchetypeDef(
        code="C1",
        domain_id="craft_structure",
        section="reading_writing",
        skill="Words in Context",
        name="Words in Context (Clues & Secondary Meanings)",
        how_to_spot="Blank `______` asking for the 'most logical and precise word or phrase'.",
        method="Cover A–D, find the structural clue (contrast word `although`/`unlike`, colon, semicolon explanation), and insert your own plain word first.",
        desmos_shortcut="N/A — watch academic secondary meanings (`qualify` = limit/moderate, `check` = restrain, `pedestrian` = ordinary).",
        main_trap="Picking a familiar word for its everyday meaning when the context demands a secondary academic meaning.",
        worked_example="Admires vitality, YET notes erasure -> `qualifies` her admiration (tempers it without rejecting it).",
    ),
    ArchetypeDef(
        code="C2",
        domain_id="craft_structure",
        section="reading_writing",
        skill="Text Structure and Purpose",
        name="Text Structure & Sentence Function",
        how_to_spot="Asks 'overall structure of the text', 'main purpose', or 'function of the underlined/bolded sentence'.",
        method="Map each sentence's job in sequence (Concern -> Evidence -> Conclusion; Claim -> Concrete Example -> Takeaway).",
        desmos_shortcut="N/A — read the sentence right BEFORE and right AFTER a highlighted sentence to lock its structural role.",
        main_trap="Selecting a choice about an irrelevant side detail or misstating the tone (`criticizes` vs `illustrates`).",
        worked_example="Bold autumn scroll-and-vase scene sits between general principle and takeaway -> concrete seasonal example.",
    ),
    ArchetypeDef(
        code="C3",
        domain_id="craft_structure",
        section="reading_writing",
        skill="Cross-Text Connections",
        name="Cross-Text Connections (Text 1 vs Text 2)",
        how_to_spot="Two short passages labeled `Text 1` and `Text 2` asking how Author 2 responds to or evaluates Author 1.",
        method="Summarize Author 1's claim in 1 phrase and Author 2's stance (`agrees`, `qualifies with condition`, `offers alternative`, `questions premise`).",
        desmos_shortcut="N/A — eliminate any choice attributing Text 1's view to Text 2 or making either author extreme.",
        main_trap="Overstating disagreement (`always hurts` vs `succeeds only when...`) or mixing up which author said what.",
        worked_example="Park says plazas almost always boost sales; Cho says only near dense transit -> Cho qualifies Park's claim.",
    ),
)

ARCHETYPE_MAP: dict[str, ArchetypeDef] = {a.code: a for a in ARCHETYPES}

BUILTIN_ARCHETYPE_MAP: dict[str, str] = {
    "builtin_m_alg_01": "A1",
    "builtin_m_alg_02": "A2",
    "builtin_m_alg_03": "A2",
    "builtin_m_alg_04": "A3",
    "builtin_m_alg_05": "A4",
    "builtin_m_alg_06": "A5",
    "builtin_m_alg_07": "A4",
    "builtin_m_alg_08": "A4",
    "builtin_m_alg_09": "A6",
    "builtin_m_alg_10": "A6",
    "builtin_m_alg_11": "A7",
    "builtin_m_alg_12": "A7",
    "builtin_m_alg_13": "A7",
    "builtin_m_alg_14": "A2",
    "builtin_m_alg_15": "A7",
    "builtin_m_alg_16": "A8",
    "builtin_m_alg_17": "A8",
    "builtin_m_alg_18": "A8",
    "builtin_m_adv_01": "M1",
    "builtin_m_adv_02": "M1",
    "builtin_m_adv_03": "M2",
    "builtin_m_adv_04": "M3",
    "builtin_m_adv_05": "M4",
    "builtin_m_adv_06": "M5",
    "builtin_m_adv_07": "M6",
    "builtin_m_adv_08": "M7",
    "builtin_m_adv_09": "M7",
    "builtin_m_adv_10": "M5",
    "builtin_m_adv_11": "M9",
    "builtin_m_adv_12": "M8",
    "builtin_m_adv_13": "M8",
    "builtin_m_adv_14": "M9",
    "builtin_m_psda_01": "S1",
    "builtin_m_psda_02": "S1",
    "builtin_m_psda_03": "S2",
    "builtin_m_psda_04": "S2",
    "builtin_m_psda_05": "S2",
    "builtin_m_psda_06": "S3",
    "builtin_m_psda_07": "S3",
    "builtin_m_psda_08": "S4",
    "builtin_m_psda_09": "S4",
    "builtin_m_psda_10": "S5",
    "builtin_m_psda_11": "S5",
    "builtin_m_psda_12": "S6",
    "builtin_m_psda_13": "S6",
    "builtin_m_psda_14": "S7",
    "builtin_m_geo_01": "G1",
    "builtin_m_geo_02": "G1",
    "builtin_m_geo_03": "G2",
    "builtin_m_geo_04": "G2",
    "builtin_m_geo_05": "G3",
    "builtin_m_geo_06": "G3",
    "builtin_m_geo_07": "G4",
    "builtin_m_geo_08": "G6",
    "builtin_m_geo_09": "G6",
    "builtin_m_geo_10": "G5",
    "builtin_m_geo_11": "G5",
    "builtin_m_geo_12": "G7",
    "builtin_m_geo_13": "G7",
    "builtin_m_geo_14": "G8",
    "builtin_rw_sec_01": "E1",
    "builtin_rw_sec_02": "E2",
    "builtin_rw_sec_03": "E1",
    "builtin_rw_sec_04": "E1",
    "builtin_rw_sec_05": "E2",
    "builtin_rw_sec_06": "E2",
    "builtin_rw_sec_07": "E2",
    "builtin_rw_sec_08": "E3",
    "builtin_rw_sec_09": "E4",
    "builtin_rw_sec_10": "E3",
    "builtin_rw_sec_11": "E5",
    "builtin_rw_sec_12": "E4",
    "builtin_rw_sec_13": "E3",
    "builtin_rw_sec_14": "E4",
    "builtin_rw_expr_01": "X1",
    "builtin_rw_expr_02": "X1",
    "builtin_rw_expr_03": "X1",
    "builtin_rw_expr_04": "X1",
    "builtin_rw_expr_05": "X1",
    "builtin_rw_expr_06": "X1",
    "builtin_rw_expr_07": "X2",
    "builtin_rw_expr_08": "X2",
    "builtin_rw_expr_09": "X2",
    "builtin_rw_expr_10": "X2",
    "builtin_rw_expr_11": "X2",
    "builtin_rw_expr_12": "X2",
    "builtin_rw_info_01": "I1",
    "builtin_rw_info_02": "I1",
    "builtin_rw_info_03": "I1",
    "builtin_rw_info_04": "I2",
    "builtin_rw_info_05": "I2",
    "builtin_rw_info_06": "I2",
    "builtin_rw_info_07": "I3",
    "builtin_rw_info_08": "I3",
    "builtin_rw_info_09": "I3",
    "builtin_rw_info_10": "I4",
    "builtin_rw_info_11": "I4",
    "builtin_rw_info_12": "I4",
    "builtin_rw_craft_01": "C1",
    "builtin_rw_craft_02": "C1",
    "builtin_rw_craft_03": "C1",
    "builtin_rw_craft_04": "C1",
    "builtin_rw_craft_05": "C2",
    "builtin_rw_craft_06": "C2",
    "builtin_rw_craft_07": "C2",
    "builtin_rw_craft_08": "C3",
    "builtin_rw_craft_09": "C3",
    "builtin_rw_craft_10": "C3",
}


def classify_module_tier(difficulty: str) -> str:
    d = (difficulty or "Medium").strip().lower()
    if d == "easy":
        return "module_1"
    if d == "hard":
        return "module_2_hard"
    return "both"


def classify_archetype(q: dict[str, Any]) -> tuple[str, str]:
    """Deterministically assign one of the 46 canonical archetypes to any SAT question."""
    explicit = str(q.get("archetype_code") or "").strip().upper()
    if explicit in ARCHETYPE_MAP:
        a = ARCHETYPE_MAP[explicit]
        return a.code, a.name

    qid = str(q.get("id") or "").strip()
    if qid in BUILTIN_ARCHETYPE_MAP:
        a = ARCHETYPE_MAP[BUILTIN_ARCHETYPE_MAP[qid]]
        return a.code, a.name

    dom = str(q.get("domain_id") or "")
    skill = str(q.get("skill") or "").lower()
    text = f"{q.get('passage', '')} {q.get('prompt', '')} {q.get('rationale', '')}".lower()

    code = "A1"
    if dom == "algebra":
        if "inequalit" in skill or any(k in text for k in ("<", ">", "\\le", "\\ge", "at most", "no more than")):
            code = "A8"
        elif "no solution" in text or "infinitely many" in text:
            code = "A2"
        elif "system" in skill:
            code = "A7"
        elif "|" in text and "absolute" in text or "|" in q.get("prompt", ""):
            code = "A3"
        elif "perpendicular" in text or "parallel" in text or "standard form" in text:
            code = "A6"
        elif "function" in skill and ("f(" in text or "table" in text or "passes through" in text):
            code = "A5" if ("f(" in text and "interpret" not in text) else "A4"
        elif "equations in two variables" in skill:
            code = "A6"
        elif "interpretation" in text or "best interpretation" in text:
            code = "A4"
        else:
            code = "A1"
    elif dom == "advanced_math":
        if "equivalent" in skill:
            code = "M2" if ("\\sqrt" in text or "root" in text or "exponent" in text or "^" in text and "/" in text) else "M1"
        elif "system" in skill:
            code = "M5" if ("exactly one" in text or "discriminant" in text or "tangent" in text) else "M7"
        elif "for all" in text:
            code = "M6"
        elif "\\sqrt" in q.get("prompt", "") or "extraneous" in text:
            code = "M4"
        elif "discriminant" in text or "one real solution" in text or "no real solution" in text:
            code = "M5"
        elif "exponential" in text or "percent" in text or "compound" in text or "decay" in text or "growth" in text or "^t" in text or "^{t" in text:
            code = "M9"
        elif "nonlinear functions" in skill or "vertex" in text or "minimum" in text or "maximum" in text or "parabola" in text:
            code = "M8"
        else:
            code = "M3"
    elif dom == "problem_solving_data":
        if "percent" in skill:
            code = "S2"
        elif "one-variable" in skill or any(k in text for k in ("median", "mean", "standard deviation")):
            code = "S3"
        elif "two-variable" in skill or "scatterplot" in text or "line of best fit" in text:
            code = "S4"
        elif "probability" in skill:
            code = "S5"
        elif "margin of error" in skill or "plausible" in text:
            code = "S6"
        elif "observational" in skill or "statistical claims" in skill or "experiment" in text:
            code = "S7"
        else:
            code = "S1"
    elif dom == "geometry_trig":
        if "circle" in skill:
            code = "G8" if any(k in text for k in ("arc", "sector", "radian")) else "G7"
        elif "right triangles" in skill or any(k in text for k in ("\\sin", "\\cos", "\\tan", "sine", "cosine")):
            code = "G6" if any(k in text for k in ("\\sin", "\\cos", "\\tan", "sine", "cosine")) else "G5"
        elif "area and volume" in skill:
            code = "G2" if any(k in text for k in ("similar", "inscribed", "scale factor", "twice")) else "G1"
        else:
            code = "G4" if "similar" in text else "G3"
    elif dom == "standard_english":
        if "boundaries" in skill:
            code = "E2" if any(k in text for k in ("colon", "dash", "appositive", "essential")) else "E1"
        elif any(k in text for k in ("dangling", "opening modifier")):
            code = "E5"
        elif any(k in text for k in ("subject", "singular", "plural", "inverted")):
            code = "E3"
        else:
            code = "E4"
    elif dom == "expression_ideas":
        code = "X1" if "transition" in skill else "X2"
    elif dom == "info_ideas":
        if "quantitative" in skill:
            code = "I4"
        elif "textual" in skill:
            code = "I3"
        elif "inference" in skill:
            code = "I2"
        else:
            code = "I1"
    elif dom == "craft_structure":
        if "words in context" in skill:
            code = "C1"
        elif "cross" in skill:
            code = "C3"
        else:
            code = "C2"

    a = ARCHETYPE_MAP[code]
    return a.code, a.name
