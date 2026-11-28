"""Mastery curriculum: 12 Desmos tricks, R&W/Math playbooks, 25 non-given formulas, and 60 Tier-2 SAT vocab cards."""

from __future__ import annotations

DESMOS_TRICKS: list[dict] = [
    {
        "id": "desmos_01_system_intersection",
        "title": "System of Equations Instant Intersection (Linear & Nonlinear)",
        "category": "Systems",
        "trigger_pattern": "Two equations in x and y asking for the solution (x, y), x + y, or number of intersections.",
        "time_saved": "45-90 sec",
        "expressions": [
            "3x + 2y = 14",
            "y = x^2 - 4x + 1",
        ],
        "worked_example": {
            "problem": "If $2x + 5y = 21$ and $3x - 2y = 3$, what is the value of $x + y$?",
            "desmos_steps": [
                "Type `2x + 5y = 21` on line 1 (no need to isolate y!).",
                "Type `3x - 2y = 3` on line 2.",
                "Click the intersection dot to read `(3, 3)`.",
                "Compute `3 + 3 = 6`."
            ],
            "answer": "6",
        },
        "pitfall_warning": "SAT loves asking for `x + y`, `2x`, or `y` instead of `x`! Also if your equations use letters like `p` and `q`, rewrite them as `x` and `y` in Desmos.",
        "related_domains": ["algebra", "advanced_math"],
        "related_skills": [
            "Systems of two linear equations in two variables",
            "Systems of equations in two variables",
        ],
        "syntax_quiz": {
            "prompt": "A question gives $4a - b = 11$ and $2a + 3b = 9$. How should you enter this in Desmos to find $(a, b)$ fastest?",
            "options": [
                "Replace $a$ with $x$ and $b$ with $y$: `4x - y = 11` and `2x + 3y = 9`",
                "Solve both equations for $b$ first before typing",
                "Enter `4a - b ~ 11` and add sliders",
                "Type `a = [1..10]` and `b = [1..10]`"
            ],
            "correct_index": 0,
            "explanation": "Desmos accepts implicit equations directly in `x` and `y`, so substituting `(x, y)` for `(a, b)` graphs both lines immediately without algebraic rearrangement."
        },
    },
    {
        "id": "desmos_02_one_var_solve",
        "title": "Zero-Algebra One-Variable Equation Solver (Left = Right Split)",
        "category": "Equations",
        "trigger_pattern": "Messy rational, radical, absolute value, or exponential equation in one variable asking for the root(s) or sum of solutions.",
        "time_saved": "60-100 sec",
        "expressions": [
            "y = \\frac{3}{x-2} + 4",
            "y = \\frac{x+5}{x-2}",
        ],
        "worked_example": {
            "problem": "Solve $|2x - 7| = x + 2$ for the sum of all solutions.",
            "desmos_steps": [
                "Enter `y = |2x - 7|` on line 1 and `y = x + 2` on line 2 (or simply type `|2x - 7| = x + 2` to get vertical lines!).",
                "Read the x-coordinates of intersection: `x = 5/3` (1.667) and `x = 9`.",
                "Sum = `9 + 5/3 = 32/3`."
            ],
            "answer": "32/3",
        },
        "pitfall_warning": "For radical/rational equations, Desmos automatically rejects extraneous roots when you graph `y = LHS` and `y = RHS`! Always zoom out or check negative x-values.",
        "related_domains": ["algebra", "advanced_math"],
        "related_skills": [
            "Linear equations in one variable",
            "Nonlinear equations in one variable",
        ],
        "syntax_quiz": {
            "prompt": "What happens in Desmos if you type `\\sqrt{x + 6} = x` directly with only `x`?",
            "options": [
                "Desmos draws a vertical line at every valid real solution (x = 3 only, automatically excluding extraneous x = -2)",
                "Desmos throws a syntax error unless you write y =",
                "Desmos plots both x = 3 and the extraneous root x = -2",
                "Desmos creates a slider for x"
            ],
            "correct_index": 0,
            "explanation": "Typing an equation with only `x` draws vertical solution lines for valid real solutions only—extraneous solutions do not satisfy the radical equation and are excluded."
        },
    },
    {
        "id": "desmos_03_tilde_regression",
        "title": "The Tilde (~) Table Regression for Unknown Constants",
        "category": "Regression",
        "trigger_pattern": "Table of values or function passing through points `(x, y)` asking for constants `a, b, c` in linear, quadratic, or exponential models.",
        "time_saved": "60-120 sec",
        "expressions": [
            "x_1 = [1, 3, 5]",
            "y_1 = [7, 19, 39]",
            "y_1 ~ a x_1^2 + b x_1 + c",
        ],
        "worked_example": {
            "problem": "A quadratic $f(x) = ax^2 + bx + c$ passes through $(0, 5)$, $(2, 9)$, and $(4, 29)$. Find $f(3)$.",
            "desmos_steps": [
                "Add a Table (`+` -> Table) or define lists `x_1 = [0, 2, 4]` and `y_1 = [5, 9, 29]`.",
                "Type `y_1 ~ a x_1^2 + b x_1 + c` (use `~`, NEVER `=`!).",
                "Desmos solves `a = 2, b = -2, c = 5` globally.",
                "Define `f(x) = a x^2 + b x + c` and evaluate `f(3) = 17`."
            ],
            "answer": "17",
        },
        "pitfall_warning": "Never use `x` or `y` as regression parameters, and check if Digital SAT 'Log Mode' matters for exponential regressions when matching College Board decimal constants.",
        "related_domains": ["algebra", "advanced_math", "problem_solving_data"],
        "related_skills": [
            "Linear functions",
            "Nonlinear functions",
            "Two-variable data: Models and scatterplots",
        ],
        "syntax_quiz": {
            "prompt": "Why does `y_1 = a x_1 + b` fail to solve for `a` and `b`, whereas `y_1 ~ a x_1 + b` succeeds?",
            "options": [
                "`~` runs Desmos least-squares regression to solve for unknown constants; `=` just tries to graph/create sliders",
                "`=` only works for quadratic functions",
                "`~` requires Log Mode to run",
                "Regression requires using `m` instead of `a`"
            ],
            "correct_index": 0,
            "explanation": "In Desmos, `~` activates the built-in parameter solver / regression engine, locking exact values onto unknown parameters like `a` and `b`."
        },
    },
    {
        "id": "desmos_04_identity_list_trick",
        "title": "The Random-X List Identity Trick ('For All Values of x')",
        "category": "Regression",
        "trigger_pattern": "Polynomial or rational equation true 'for all real values of x' (or 'all x > 2') asking for unknown constants A, B, k.",
        "time_saved": "75-120 sec",
        "expressions": [
            "x_1 = [1.3, 2.7, 4.1, 5.9]",
            "(2x_1 + 3)(a x_1 - 5) ~ 8x_1^2 + b x_1 - 15",
        ],
        "worked_example": {
            "problem": "If $(3x + k)(2x - 5) = 6x^2 + bx - 35$ for all $x$, what is $b$?",
            "desmos_steps": [
                "Pick non-integer test values away from asymptotes: `x_1 = [1.1, 2.3, 3.7, 5.1]`.",
                "Type `(3x_1 + k)(2x_1 - 5) ~ 6x_1^2 + b x_1 - 35`.",
                "Desmos outputs `k = 7` and `b = -1` instantaneously!"
            ],
            "answer": "-1",
        },
        "pitfall_warning": "Avoid using `0, 1, -1` alone in `x_1` because `x=0` kills `x`-terms! Always use 3–4 non-zero decimals (e.g., `[1.3, 2.7, 4.1, 5.9]`) so Desmos has enough independent constraints.",
        "related_domains": ["advanced_math"],
        "related_skills": ["Equivalent expressions", "Nonlinear equations in one variable"],
        "syntax_quiz": {
            "prompt": "You need to solve `\\frac{2x + 5}{x + 3} = a + \\frac{b}{x + 3}` for all `x != -3` using list regression. Which `x_1` list is safest?",
            "options": [
                "`x_1 = [1.2, 2.4, 3.8]`",
                "`x_1 = [-3, 0, 1]`",
                "`x_1 = [0]`",
                "`x_1 = [-3, -3, -3]`"
            ],
            "correct_index": 0,
            "explanation": "`-3` causes division by zero and a single-point list gives only 1 equation for 2 unknowns. Using 3 distinct valid non-integers uniquely determines both `a` and `b`."
        },
    },
    {
        "id": "desmos_05_equivalent_expressions",
        "title": "Equivalent Expressions Visual Overlap Test",
        "category": "Expressions",
        "trigger_pattern": "'Which expression is equivalent to...' with complicated polynomials, exponents, or rational fractions in A–D.",
        "time_saved": "45-80 sec",
        "expressions": [
            "f(x) = \\frac{x^2 - 9}{x^2 + 5x + 6}",
            "g(x) = \\frac{x - 3}{x + 2}",
        ],
        "worked_example": {
            "problem": "Which expression is equivalent to $\\frac{2}{x-1} + \\frac{3}{x+1}$ for $x > 1$?",
            "desmos_steps": [
                "Type `y = 2/(x-1) + 3/(x+1)` on line 1.",
                "Type each answer choice `y = (5x-1)/(x^2-1)`, etc. on lines 2–5.",
                "Click the colored circles to toggle visibility—the exact match lies 100% on top of line 1 everywhere!"
            ],
            "answer": "(5x-1)/(x^2-1)",
        },
        "pitfall_warning": "If the question uses two variables (e.g., `x` and `y`), replace `y` with a prime constant like `y = 3.17` (slider) on line 1 so every choice becomes a 1D curve in `x`!",
        "related_domains": ["advanced_math"],
        "related_skills": ["Equivalent expressions"],
        "syntax_quiz": {
            "prompt": "A question asks which expression is equivalent to `(3a + 2b)^2 - 12ab`. How do you check options A–D in Desmos?",
            "options": [
                "Set `a = x` and `b = 2.7` (an arbitrary prime/decimal slider), then see which choice graph perfectly overlaps the target graph",
                "Set both `a = 0` and `b = 0`",
                "Graph `a` vs `b` in 3D",
                "Desmos cannot check two-variable equivalent expressions"
            ],
            "correct_index": 0,
            "explanation": "Pinning the second variable to a non-trivial decimal like `b = 2.7` turns both the original expression and choices into functions of `x`; only the algebraically equivalent choice overlaps across all `x`."
        },
    },
    {
        "id": "desmos_06_no_solution_inf_solutions",
        "title": "Constant-k Slider & List Sweep for No / Infinite Solutions",
        "category": "Systems",
        "trigger_pattern": "Linear system or equation with parameter `k` or `c` having 'no solution', 'infinitely many solutions', or 'one solution'.",
        "time_saved": "50-90 sec",
        "expressions": [
            "k x - 6y = 12",
            "4x - 3y = 6",
            "k = 8",
        ],
        "worked_example": {
            "problem": "If $kx - 6y = 12$ and $4x - 3y = 5$ have no solution, what is $k$?",
            "desmos_steps": [
                "Type `k x - 6y = 12` (accept slider for `k`) and `4x - 3y = 5`.",
                "Drag slider `k` until the two lines become strictly parallel (or test `k = [4, 6, 8, 12]`).",
                "At `k = 8`, lines have identical slope `4/3` and distinct y-intercepts (`-2` vs `-5/3`) -> parallel, no solution!"
            ],
            "answer": "8",
        },
        "pitfall_warning": "For 'infinitely many solutions', the two lines must land completely ON TOP of each other (same slope AND same intercept). For 'no solution', they must be parallel and NOT overlap!",
        "related_domains": ["algebra"],
        "related_skills": [
            "Linear equations in one variable",
            "Systems of two linear equations in two variables",
        ],
        "syntax_quiz": {
            "prompt": "Visually in Desmos, what distinguishes 'no solution' from 'infinitely many solutions' when sliding parameter `k` in a 2-line system?",
            "options": [
                "No solution = lines are strictly parallel and separated; infinitely many = lines completely overlap into one line",
                "No solution = lines cross at (0, 0); infinitely many = lines are perpendicular",
                "Both look identical in Desmos",
                "No solution means one line disappears"
            ],
            "correct_index": 0,
            "explanation": "Parallel separated lines share slope (`a1/a2 = b1/b2 != c1/c2`) and never meet (0 solutions); coincident overlapping lines match everywhere (infinite solutions)."
        },
    },
    {
        "id": "desmos_07_quadratic_vertex_discriminant",
        "title": "Vertex, Roots, & Tangent Discriminant Slider for Quadratics",
        "category": "Quadratics",
        "trigger_pattern": "Quadratic with parameter `c` or `b` having 'exactly one real solution', 'no real solutions', or asking for minimum/maximum value.",
        "time_saved": "45-75 sec",
        "expressions": [
            "y = x^2 - 8x + c",
            "c = 16",
        ],
        "worked_example": {
            "problem": "For what value of $c$ does $2x^2 - 12x + c = 0$ have exactly one real solution?",
            "desmos_steps": [
                "Type `y = 2x^2 - 12x + c` and add slider `c`.",
                "Adjust `c` until the vertex touches the x-axis (`y = 0`): happens at `c = 18`!",
                "Or graph `y = 2x^2 - 12x` and find its vertex `(3, -18)` -> shifting up by `+18` makes the minimum `0`!"
            ],
            "answer": "18",
        },
        "pitfall_warning": "Even faster: graph the parabola without the constant (`y = 2x^2 - 12x`), click the vertex `(3, -18)`, and immediately read that `c` must equal `-(-18) = 18` to shift the vertex onto `y = 0`!",
        "related_domains": ["advanced_math"],
        "related_skills": [
            "Nonlinear equations in one variable",
            "Nonlinear functions",
        ],
        "syntax_quiz": {
            "prompt": "How can you find `k` so `y = x^2 - 10x + k` is tangent to `y = 4` WITHOUT guessing slider values?",
            "options": [
                "Graph `y = x^2 - 10x`, click its vertex `(5, -25)`, then solve `-25 + k = 4 -> k = 29`",
                "Graph `y = x - 10`",
                "Use mean() on the parabola",
                "Tangent lines cannot be visualized in Desmos"
            ],
            "correct_index": 0,
            "explanation": "Finding the unshifted parabola's vertex `(5, -25)` lets you compute the exact vertical shift `k` needed to place the vertex at `y = 4` in one arithmetic step."
        },
    },
    {
        "id": "desmos_08_circle_geometry",
        "title": "Instant Circle Center, Radius, & Line Intersection",
        "category": "Geometry",
        "trigger_pattern": "General form circle `x^2 + Ax + y^2 + By = C` asking for radius, center `(h, k)`, diameter, or tangent/intersection points.",
        "time_saved": "50-90 sec",
        "expressions": [
            "x^2 + 6x + y^2 - 10y = 15",
        ],
        "worked_example": {
            "problem": "Circle $x^2 + 6x + y^2 - 10y = 15$ has what radius?",
            "desmos_steps": [
                "Type `x^2 + 6x + y^2 - 10y = 15` straight into Desmos without completing the square!",
                "Click the topmost and bottommost points on the circle: `(-3, 12)` and `(-3, -2)`.",
                "Diameter = `12 - (-2) = 14`, so Radius = `7` and Center = `(-3, 5)`!"
            ],
            "answer": "7",
        },
        "pitfall_warning": "Remember to check whether the question asks for radius $r$, diameter $2r$, area $\\pi r^2$, or $r^2$! Also check distance formula `distance((h,k), (x,y))` right inside Desmos.",
        "related_domains": ["geometry_trig"],
        "related_skills": ["Circles"],
        "syntax_quiz": {
            "prompt": "After graphing `x^2 - 8x + y^2 + 4y = 29` in Desmos, how do you verify the center and radius without completing the square?",
            "options": [
                "Click the top/bottom or left/right extremes; midpoint gives center `(4, -2)` and half the span gives radius `7`",
                "Click the y-intercepts only",
                "Take the square root of 29 directly",
                "Desmos only graphs circles in `(x-h)^2 + (y-k)^2 = r^2` form"
            ],
            "correct_index": 0,
            "explanation": "Desmos graphs expanded circle equations directly and snaps clickable dots to the top, bottom, left, and right extrema."
        },
    },
    {
        "id": "desmos_09_stats_mean_median_stdev",
        "title": "Built-In `mean()`, `median()`, `stdev()`, and `mad()` for Data Lists",
        "category": "Statistics",
        "trigger_pattern": "Dot plots, frequency tables, or comparing mean/median/standard deviation of two datasets.",
        "time_saved": "40-75 sec",
        "expressions": [
            "A = [12, 12, 15, 18, 18, 18, 24]",
            "mean(A)",
            "median(A)",
            "stdev(A)",
        ],
        "worked_example": {
            "problem": "Dataset $A = [4, 6, 8, 10]$ and Dataset $B = [4, 6, 8, 10, x]$. What value of $x$ makes the mean of $B$ equal to $9$?",
            "desmos_steps": [
                "Enter `B = [4, 6, 8, 10, x]`.",
                "Type `mean(B) ~ 9` -> Desmos instantly solves `x = 17`!"
            ],
            "answer": "17",
        },
        "pitfall_warning": "If a frequency table shows `value 10 occurs 4 times`, enter `10, 10, 10, 10` in the list (or use `total()` for weighted means). Note `stdev()` is sample SD and `stdevp()` is population SD—for SAT relative comparisons either works consistently.",
        "related_domains": ["problem_solving_data"],
        "related_skills": ["One-variable data: Distributions and measures of center and spread"],
        "syntax_quiz": {
            "prompt": "Which Desmos expression immediately solves for missing data value `k` if `mean([12, 15, 19, k]) = 18`?",
            "options": [
                "`mean([12, 15, 19, k]) ~ 18`",
                "`mean([12, 15, 19, k]) = 18`",
                "`median([12, 15, 19, k]) ~ 18`",
                "`average(12, 15, 19, k)`"
            ],
            "correct_index": 0,
            "explanation": "Combining `mean([...])` with tilde regression `~` solves for missing elements inside a list immediately."
        },
    },
    {
        "id": "desmos_10_inequality_shading",
        "title": "System of Inequalities Feasible Region & Boundary Checking",
        "category": "Inequalities",
        "trigger_pattern": "System of 2+ linear inequalities asking which ordered pair `(a, b)` satisfies the system or lies in a shaded quadrant.",
        "time_saved": "35-60 sec",
        "expressions": [
            "y > 2x - 3",
            "x + 2y <= 10",
            "(1, 4)",
        ],
        "worked_example": {
            "problem": "Which point satisfies both $y < -x + 5$ and $2x - y \\le 4$?",
            "desmos_steps": [
                "Type `y < -x + 5` and `2x - y <= 4`.",
                "Plot the candidate points `(x_0, y_0)` in a list or individually `(2, 1)`.",
                "Check which dot lands inside the overlapping darker double-shaded region (and not on a dashed `<` / `>` boundary!)."
            ],
            "answer": "(2, 1)",
        },
        "pitfall_warning": "Always inspect dashed (`<` or `>`) vs solid (`<=` or `>=`) boundary lines! Points directly on a dashed boundary do NOT satisfy the strict inequality.",
        "related_domains": ["algebra"],
        "related_skills": ["Linear inequalities in one or two variables"],
        "syntax_quiz": {
            "prompt": "How can you check 4 multiple-choice coordinate pairs `A–D` at once in a system of inequalities in Desmos?",
            "options": [
                "Type all 4 points `(x_a, y_a), (x_b, y_b)...` and look for the one inside the darkest overlapping region",
                "Use `~` regression on inequalities",
                "Check only the x-intercepts",
                "Desmos cannot graph strict inequalities"
            ],
            "correct_index": 0,
            "explanation": "Desmos shades each inequality translucently and plots points on top, making the overlapping feasible region visibly obvious."
        },
    },
    {
        "id": "desmos_11_percent_exponential_rate",
        "title": "Compound Percent & Exponential Growth/Decay Modeling",
        "category": "Exponentials",
        "trigger_pattern": "Word problem with repeated percent increases/decreases, half-life, doubling time, or unit-time conversions like `t/5`.",
        "time_saved": "45-75 sec",
        "expressions": [
            "P(t) = 1200(1.08)^{t/3}",
            "y = 2400",
        ],
        "worked_example": {
            "problem": "An investment of \\$500 grows by 6% compounded annually. After how many years will it exceed \\$900?",
            "desmos_steps": [
                "Enter `y = 500(1.06)^x` and `y = 900`.",
                "Click the intersection: `x = 10.09` -> after 11 whole years (or `10.09` continuous)."
            ],
            "answer": "10.09",
        },
        "pitfall_warning": "Percent DECREASE by `p%` uses `(1 - p/100)`, NOT `(p/100)`! If a value decreases by `15%`, the multiplier is `0.85`.",
        "related_domains": ["advanced_math", "problem_solving_data"],
        "related_skills": ["Nonlinear functions", "Percentages"],
        "syntax_quiz": {
            "prompt": "A population starts at 800 and decreases by 12% every 4 years. What Desmos function models the population after `x` years?",
            "options": [
                "`f(x) = 800(0.88)^{x/4}`",
                "`f(x) = 800(0.12)^{x/4}`",
                "`f(x) = 800(0.88)^{4x}`",
                "`f(x) = 800(1.12)^{-4x}`"
            ],
            "correct_index": 0,
            "explanation": "A 12% decrease leaves `1 - 0.12 = 0.88` each 4-year cycle, and the number of 4-year cycles in `x` years is `x/4`."
        },
    },
    {
        "id": "desmos_12_trig_degrees_triangle",
        "title": "SAT Degree-Mode Right Triangle & Distance/Pythagorean Calculator",
        "category": "Geometry & Trig",
        "trigger_pattern": "Trig ratios (`sin`, `cos`, `tan`) in degrees vs radians, or 3D/2D distance calculations between points.",
        "time_saved": "30-60 sec",
        "expressions": [
            "\\sin(32) = \\frac{x}{15}",
            "distance((2, -3), (10, 12))",
        ],
        "worked_example": {
            "problem": "In right triangle $ABC$, $\\angle B = 90^\\circ$, $\\angle A = 37^\\circ$, and hypotenuse $AC = 25$. Find $BC$ to the nearest tenth.",
            "desmos_steps": [
                "Click the Wrench icon (top-right) -> switch Radians to **Degrees** (remember: Bluebook SAT defaults to Degrees!).",
                "Solve `sin(37) ~ x / 25` or compute `25 * sin(37)` = `15.045`."
            ],
            "answer": "15.0",
        },
        "pitfall_warning": "Standard web Desmos defaults to RADIANS, whereas Digital SAT Bluebook Desmos defaults to DEGREES! Always check the Wrench icon before computing `sin`, `cos`, or `tan`.",
        "related_domains": ["geometry_trig"],
        "related_skills": ["Right triangles and trigonometry", "Lines, angles, and triangles"],
        "syntax_quiz": {
            "prompt": "What critical setting differs between public `desmos.com/calculator` and the official Bluebook SAT Desmos calculator?",
            "options": [
                "Bluebook SAT Desmos defaults to Degrees; public web Desmos defaults to Radians",
                "Bluebook SAT Desmos disables `mean()` and `median()`",
                "Bluebook SAT Desmos cannot graph inequalities",
                "Bluebook SAT Desmos defaults to Polar mode"
            ],
            "correct_index": 0,
            "explanation": "Always verify the Wrench -> Degrees/Radians setting before evaluating any trigonometric expression."
        },
    },
]


PLAYBOOKS: dict[str, dict] = {
    "sec_grammar": {
        "title": "Standard English Conventions (Boundaries + Form, Structure & Sense)",
        "subtitle": "Turn your 5/7 bar into a guaranteed 7/7 (+80 pts in RW) by applying binary grammar rules instead of guessing 'by ear'.",
        "modules": [
            {
                "name": "Boundaries: Joining Two Independent Clauses (IC + IC)",
                "rules": [
                    "ONLY 4 legal ways to join two complete sentences (IC + IC): (1) Period: `IC. IC.` (2) Semicolon: `IC; IC.` (3) Comma + FANBOYS (`for, and, nor, but, or, yet, so`): `IC, FANBOYS IC.` (4) Colon or single em-dash when the 2nd clause explains/specifies the 1st: `IC: IC.`",
                    "Semicolon Test (`; = .`): Whenever a semicolon is in a choice, replace it mentally with a period. Both sides MUST stand alone as complete sentences!",
                    "FANBOYS Trap: `IC, and verb...` (NO second subject after `and`!) MUST NOT have a comma (`IC and verb`). Conversely, `IC, IC` without FANBOYS is a comma splice (WRONG!).",
                    "Conjunctive Adverbs (`however`, `therefore`, `moreover`, `nevertheless`, `consequently`, `meanwhile`) are NOT FANBOYS! `IC, however, IC` is ALWAYS a comma splice. You need `IC; however, IC` or `IC. However, IC`.",
                    "Colon Golden Rule: EVERYTHING BEFORE a colon MUST be an Independent Clause (complete sentence). Whatever follows a colon can be an IC, a list, or a single noun/phrase. Never put a colon after `such as`, `including`, `is`, or `are`!",
                    "Nonessential Elements (2-Commas or 2-Dashes): Cross out what is between the two commas or two dashes—the remaining sentence must read cleanly and grammatically without mixing a comma on one side and a dash on the other!",
                    "No Comma Before `that` or Around Essential Names: `The physicist Maya Lin argued that...` needs ZERO commas around `Maya Lin` (it's essential when no preceding determiner like 'the' completes the noun identity without it) and ZERO comma before `that`."
                ],
            },
            {
                "name": "Form, Structure, and Sense: Verbs, Modifiers, Pronouns & Apostrophes",
                "rules": [
                    "Subject-Verb Agreement (Ignore Prep Phrases & Nonessentials): Cross out `of ...`, `in ...`, `along with ...`, and `, ... ,` between subject and verb. Watch for inverted word order (`Beneath the glaciers lies [not lie] an ancient lake`).",
                    "3-Singular / 1-Plural Shortcut: If 3 answer choices have singular verbs (`is`, `has`, `creates`) and 1 has plural (`are`, `have`, `create`), test the plural noun check immediately!",
                    "Verb Tense Consistency & Time Anchors: Match surrounding verbs unless an explicit time marker (`in 1924`, `by 2030`, `since`) forces past/future/perfect.",
                    "Dangling Modifiers: Whenever a sentence starts with an opening descriptive phrase (`Having analyzed the samples, ...`), the VERY FIRST NOUN after the comma MUST be the doer of that action (`the researchers`, NOT `the samples`).",
                    "Apostrophes (`'s` vs `s'` vs `s`): Singular possessive = `'s`; plural possessive = `s'`; plain plural = `s`. Remember: `it's = it is`, `its = possessive`, `they're = they are`, `their = possessive`.",
                    "Finite Verb vs Participle (`-ing` / `to + verb`): Every sentence/clause needs at least one true conjugated main verb (`studied`), not just a participle (`studying`)!"
                ],
            },
        ],
    },
    "expression_of_ideas": {
        "title": "Expression of Ideas (Transitions + Rhetorical Synthesis)",
        "subtitle": "Fastest free points on the test—solve Rhetorical Synthesis in 15 seconds and Transitions with a 4-bucket logic test.",
        "modules": [
            {
                "name": "Transitions: The 4-Bucket Logic Grid",
                "rules": [
                    "Step 1: Cover the choices and read Sentence 1 + Sentence 2 to determine their exact logical relationship BEFORE looking at A–D.",
                    "Bucket 1 — Continuers / Addition: `furthermore`, `moreover`, `in addition`, `similarly`, `likewise`.",
                    "Bucket 2 — Contradictors / Contrast: `however`, `nevertheless`, `nonetheless`, `conversely`, `in contrast`, `still`, `by contrast`.",
                    "Bucket 3 — Cause & Effect: `therefore`, `consequently`, `thus`, `as a result`, `accordingly`, `hence`.",
                    "Bucket 4 — Exemplification / Specification: `for example`, `for instance`, `specifically`, `in fact`, `indeed`.",
                    "Two-Synonyms Elimination Rule: On the SAT, if Choice A is `consequently` and Choice B is `as a result` in the exact same spot, NEITHER can be uniquely right—eliminate both immediately!"
                ],
            },
            {
                "name": "Rhetorical Synthesis ('A student has taken the following notes...')",
                "rules": [
                    "READ THE QUESTION STEM FIRST! Ignore the bullet points until you know the exact goal (e.g., 'emphasize a similarity', 'highlight the difference in duration', 'introduce the study to an audience unfamiliar with X').",
                    "Eliminate any choice that fails EVERY constraint in the prompt goal—even if that choice is factually true from the notes!",
                    "If two choices both satisfy the goal, check which uses the exact right bullet points without misstating relationships (e.g., 'differences' requires mentioning BOTH items explicitly)."
                ],
            },
        ],
    },
    "hard_rw_800": {
        "title": "Hard Reading & Writing (750 -> 800 Precision Guardrails)",
        "subtitle": "You already scored 7/7 bars on Info & Ideas and Craft & Structure—these surgical checks prevent the last 1–2 trap errors.",
        "modules": [
            {
                "name": "Words in Context: 2-Pass Tone & Register Lock",
                "rules": [
                    "Never read choices first! Read the passage, find the structural clue (colon, contrast trigger `although`/`but`, or parallel restatement), and predict a plain English word + charge (`+` / `-` / neutral).",
                    "On Hard questions, the College Board picks secondary academic meanings (e.g., `check` = restrain, `qualify` = limit/moderate, `credit` = attribute, `coin` = invent, `pedestrian` = ordinary).",
                    "Verify the word fits BOTH the logical meaning AND the sentence grammar/preposition."
                ],
            },
            {
                "name": "Command of Evidence, Inferences, & Cross-Text Connections",
                "rules": [
                    "The '1-Inch Rule' for Inferences: The right answer sits a tiny logical step away from the text—zero outside assumptions, zero extreme absolutes (`always`, `never`, `proves`, `all`).",
                    "Quantitative Evidence Trap: Watch out for choices that accurately quote a number from the table/graph while contradicting the researcher's claim (or reversing axis units / percentage vs count!).",
                    "Cross-Text Connections: Label Text 1's core claim and Text 2's response (`agrees`, `partially agrees`, `challenges mechanism`, `offers alternative explanation`) before reading options."
                ],
            },
        ],
    },
    "math_formula_vault": {
        "title": "Digital SAT Math 25 Essential Formulas",
        "subtitle": "Bluebook provides basic area/volume and 30-60-90/45-45-90 triangles. These 25 essential formulas are NOT on the reference sheet.",
        "given_on_reference_sheet": [
            "$A = \\pi r^2$, $C = 2\\pi r$",
            "$A = lw$, $A = \\frac{1}{2}bh$",
            "$c^2 = a^2 + b^2$ (Right triangle), $30^\\circ\\text{-}60^\\circ\\text{-}90^\\circ$ ($x, x\\sqrt{3}, 2x$), $45^\\circ\\text{-}45^\\circ\\text{-}90^\\circ$ ($s, s, s\\sqrt{2}$)",
            "$V = lwh$, $V = \\pi r^2 h$, $V = \\frac{4}{3}\\pi r^3$, $V = \\frac{1}{3}\\pi r^2 h$, $V = \\frac{1}{3}lwh$",
            "Triangle angles sum to $180^\\circ$; Circle = $360^\\circ = 2\\pi$ radians"
        ],
        "formulas": [
            {"domain": "Algebra", "name": "Slope Between Two Points", "latex": "m = \\frac{y_2 - y_1}{x_2 - x_1}", "trap": "Check axis scale and don't swap x and y."},
            {"domain": "Algebra", "name": "Standard Form Slope & Intercepts", "latex": "Ax + By = C \\implies m = -\\frac{A}{B},\\; y\\text{-int} = \\frac{C}{B}", "trap": "Perpendicular slope is negative reciprocal: $m_{\\perp} = -1/m$."},
            {"domain": "Algebra", "name": "No Solution / Infinite Solutions (Linear System)", "latex": "\\frac{a_1}{a_2} = \\frac{b_1}{b_2} \\neq \\frac{c_1}{c_2}\\; (\\text{none});\\quad = \\frac{c_1}{c_2}\\; (\\infty)", "trap": "Align both equations in standard $ax + by = c$ order first!"},
            {"domain": "Algebra", "name": "Absolute Value Inequality Split", "latex": "|u| < k \\implies -k < u < k;\\quad |u| > k \\implies u > k \\text{ or } u < -k", "trap": "If $k < 0$, $|u| < k$ has no solution and $|u| > k$ is all reals."},
            {"domain": "Advanced Math", "name": "Vertex Form of a Parabola", "latex": "f(x) = a(x - h)^2 + k,\\quad \\text{vertex } (h, k)", "trap": "Sign inside parentheses is flipped: $(x + 4)^2$ has $h = -4$."},
            {"domain": "Advanced Math", "name": "Axis of Symmetry (Standard Form)", "latex": "f(x) = ax^2 + bx + c \\implies x_{\\text{vertex}} = -\\frac{b}{2a}", "trap": "If factored as $a(x-r_1)(x-r_2)$, $x_{\\text{vertex}} = \\frac{r_1 + r_2}{2}$."},
            {"domain": "Advanced Math", "name": "Sum & Product of Quadratic Roots (Vieta's)", "latex": "r_1 + r_2 = -\\frac{b}{a},\\quad r_1 r_2 = \\frac{c}{a}", "trap": "Must equal $0$ on the right side first ($ax^2 + bx + c = 0$)!"},
            {"domain": "Advanced Math", "name": "Discriminant (Number of Real Solutions)", "latex": "\\Delta = b^2 - 4ac:\\; >0\\ (2),\\; =0\\ (1),\\; <0\\ (0)", "trap": "For line + parabola intersections, combine into ONE equation $= 0$ before taking $\\Delta$."},
            {"domain": "Advanced Math", "name": "Difference of Squares", "latex": "a^2 - b^2 = (a - b)(a + b)", "trap": "Tested constantly with $x^4 - y^4 = (x^2-y^2)(x^2+y^2)$ and radicals."},
            {"domain": "Advanced Math", "name": "Quadratic Formula", "latex": "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}", "trap": "SAT often hides integer answers inside $\\frac{m \\pm \\sqrt{n}}{k}$ format—match coefficients!"},
            {"domain": "Advanced Math", "name": "Exponent & Fractional Power Laws", "latex": "x^{a/b} = \\sqrt[b]{x^a},\\quad x^{-n} = \\frac{1}{x^n},\\quad (x^a)^b = x^{ab}", "trap": "Match bases before equating exponents (e.g., $8^{2x} = 2^{6x}$)."},
            {"domain": "Advanced Math", "name": "Exponential Growth / Decay Model", "latex": "y = a(1 \\pm r)^{t/k}", "trap": "$a$ = initial value at $t=0$; $k$ = time per growth/decay cycle."},
            {"domain": "PSDA", "name": "Percent Change & Multiplier", "latex": "\\%\\Delta = \\frac{\\text{New} - \\text{Old}}{\\text{Old}} \\times 100\\%,\\quad \\text{New} = \\text{Old}(1 \\pm p)", "trap": "Never average two percent changes directly; multiply $(1+p_1)(1+p_2)$."},
            {"domain": "PSDA", "name": "Average / Weighted Mean", "latex": "\\text{Sum} = \\text{Mean} \\times n,\\quad \\bar{x}_{\\text{total}} = \\frac{n_1\\bar{x}_1 + n_2\\bar{x}_2}{n_1 + n_2}", "trap": "Adding a constant $c$ to every value shifts mean/median by $+c$, SD stays unchanged!"},
            {"domain": "PSDA", "name": "Scaling a Dataset by Factor k", "latex": "\\text{New Mean} = k\\bar{x},\\quad \\text{New SD} = |k|\\cdot \\text{SD}", "trap": "Adding a constant leaves spread (SD & range) unchanged; multiplying scales SD too."},
            {"domain": "PSDA", "name": "Conditional Probability from Two-Way Table", "latex": "P(A \\mid B) = \\frac{\\text{Count}(A \\cap B)}{\\text{Count}(B)}", "trap": "Denominator is ONLY the given condition group $B$, NOT the grand total!"},
            {"domain": "PSDA", "name": "Margin of Error & Study Generalizability", "latex": "\\text{Random sample} \\implies \\text{generalizes to population};\\; \\text{Random assignment} \\implies \\text{causation}", "trap": "Observational studies NEVER prove causation even with random sampling."},
            {"domain": "Geometry & Trig", "name": "Equation of a Circle", "latex": "(x - h)^2 + (y - k)^2 = r^2", "trap": "Watch radius $r$ vs diameter $2r$ vs $r^2$ on the right-hand side!"},
            {"domain": "Geometry & Trig", "name": "Arc Length & Sector Area (Degrees)", "latex": "\\frac{\\text{Arc}}{2\\pi r} = \\frac{\\text{Sector Area}}{\\pi r^2} = \\frac{\\theta^\\circ}{360^\\circ} = \\frac{\\theta_{\\text{rad}}}{2\\pi}", "trap": "In radians: $s = r\\theta$ and $A_{\\text{sector}} = \\frac{1}{2}r^2\\theta$."},
            {"domain": "Geometry & Trig", "name": "Interior Angle Sum of n-gon", "latex": "\\text{Sum} = (n - 2)\\cdot 180^\\circ", "trap": "Exterior angles of ANY convex polygon always sum to $360^\\circ$."},
            {"domain": "Geometry & Trig", "name": "SOH-CAH-TOA & Complementary Identity", "latex": "\\sin(x^\\circ) = \\cos(90^\\circ - x^\\circ),\\quad \\sin(\\theta) = \\cos\\left(\\frac{\\pi}{2} - \\theta\\right)", "trap": "Tested on almost EVERY Digital SAT! If $\\sin A = \\cos B$ in a right triangle, $A + B = 90^\\circ$."},
            {"domain": "Geometry & Trig", "name": "2D & 3D Similar Figures Scaling", "latex": "\\text{Length} \\sim k \\implies \\text{Area} \\sim k^2 \\implies \\text{Volume} \\sim k^3", "trap": "Doubling a cylinder's radius AND height multiplies volume by $2^2 \\cdot 2 = 8$!"},
            {"domain": "Geometry & Trig", "name": "Surface Area of Cylinder & Rectangular Prism", "latex": "SA_{\\text{cyl}} = 2\\pi r^2 + 2\\pi rh,\\quad SA_{\\text{box}} = 2(lw + lh + wh)", "trap": "Read carefully for 'open-top' box or cylinder missing one circular base!"},
            {"domain": "Geometry & Trig", "name": "Pythagorean Triples & Space Diagonal", "latex": "(3,4,5),\\; (5,12,13),\\; (8,15,17),\\; (7,24,25);\\quad d = \\sqrt{l^2 + w^2 + h^2}", "trap": "Always check multiples like $(6, 8, 10)$ or $(15, 20, 25)$ before brute-forcing squares."},
            {"domain": "Geometry & Trig", "name": "Midpoint & Distance Formula", "latex": "M = \\left(\\frac{x_1+x_2}{2},\\frac{y_1+y_2}{2}\\right),\\quad d = \\sqrt{(x_2-x_1)^2 + (y_2-y_1)^2}", "trap": "In a circle, midpoint of diameter endpoints is the center $(h, k)$."},
        ],
    },
}


VOCAB_CARDS: list[dict] = [
    {"word": "corroborate", "part_of_speech": "verb", "definition": "confirm or give support to a claim, theory, or finding", "sat_context_sentence": "Ice-core isotopes corroborate the hypothesis that sudden cooling occurred 12,900 years ago.", "synonyms": ["substantiate", "validate", "bolster"], "antonyms": ["refute", "undermine"], "common_trap": "Confusing with 'collaborate' (work together)."},
    {"word": "disparate", "part_of_speech": "adjective", "definition": "essentially different in kind; not able to be compared cleanly", "sat_context_sentence": "The curator united disparate traditions—textile weaving and bronze casting—in one exhibition.", "synonyms": ["divergent", "dissimilar", "heterogeneous"], "antonyms": ["homogeneous", "uniform"], "common_trap": "Confusing with 'desperate' (hopeless/urgent)."},
    {"word": "mitigate", "part_of_speech": "verb", "definition": "make less severe, harmful, or painful", "sat_context_sentence": "Coastal mangroves help mitigate storm-surge erosion during hurricanes.", "synonyms": ["alleviate", "attenuate", "temper"], "antonyms": ["exacerbate", "aggravate"], "common_trap": "Confusing with 'militate' (be a powerful factor against)."},
    {"word": "ubiquitous", "part_of_speech": "adjective", "definition": "present, appearing, or found everywhere", "sat_context_sentence": "Microplastics have become ubiquitous across deep-sea trenches and alpine snowpack.", "synonyms": ["pervasive", "omnipresent"], "antonyms": ["scarce", "rare"], "common_trap": "Positive/negative bias—'ubiquitous' is strictly neutral about frequency."},
    {"word": "ameliorate", "part_of_speech": "verb", "definition": "make a bad or unsatisfactory situation better", "sat_context_sentence": "Targeted subsidies helped ameliorate acute housing shortages in mid-sized cities.", "synonyms": ["improve", "relieve", "remedy"], "antonyms": ["worsen", "exacerbate"], "common_trap": "Thinking it means 'completely eliminate'; it means improve."},
    {"word": "ephemeral", "part_of_speech": "adjective", "definition": "lasting for a very short time", "sat_context_sentence": "Desert wildflowers produce ephemeral blooms that vanish within days of rainfall.", "synonyms": ["fleeting", "transient", "evanescent"], "antonyms": ["perpetual", "enduring"], "common_trap": "Mixing up with 'ethereal' (delicate/otherworldly)."},
    {"word": "pragmatic", "part_of_speech": "adjective", "definition": "dealing with things sensibly and realistically based on practical outcomes", "sat_context_sentence": "Rather than pursuing ideological purity, the city council adopted a pragmatic transit plan.", "synonyms": ["practical", "utilitarian", "realistic"], "antonyms": ["idealistic", "dogmatic"], "common_trap": "Assuming it means 'strict'—it means results-focused."},
    {"word": "ambivalent", "part_of_speech": "adjective", "definition": "having mixed or contradictory feelings about something", "sat_context_sentence": "Early critics were ambivalent about synthetic pigments, praising their vibrancy yet doubting their permanence.", "synonyms": ["conflicted", "equivocal"], "antonyms": ["resolute", "unequivocal"], "common_trap": "Does NOT mean 'indifferent' (not caring); it means pulled two ways!"},
    {"word": "bolster", "part_of_speech": "verb", "definition": "support or strengthen an argument, structure, or confidence", "sat_context_sentence": "New fossil footprints bolster claims that early hominids walked upright earlier than thought.", "synonyms": ["reinforce", "buttress", "fortify"], "antonyms": ["weaken", "erode"], "common_trap": "None if read as 'prop up'."},
    {"word": "underscore", "part_of_speech": "verb", "definition": "emphasize or highlight the importance of", "sat_context_sentence": "These drought records underscore the urgency of modernizing irrigation canals.", "synonyms": ["highlight", "accentuate", "foreground"], "antonyms": ["downplay", "minimize"], "common_trap": "Confusing with 'undermine' (weaken)!"},
    {"word": "undermine", "part_of_speech": "verb", "definition": "erode the base, effectiveness, or validity of", "sat_context_sentence": "Inconsistent calibration across sensors undermined the study's conclusions.", "synonyms": ["subvert", "weaken", "compromise"], "antonyms": ["bolster", "substantiate"], "common_trap": "Opposite of 'underscore'."},
    {"word": "equivocal", "part_of_speech": "adjective", "definition": "open to more than one interpretation; ambiguous or uncertain", "sat_context_sentence": "The lab's initial assay yielded equivocal results requiring a larger replication cohort.", "synonyms": ["ambiguous", "inconclusive"], "antonyms": ["unequivocal", "definitive"], "common_trap": "Confusing with 'equivalent' (equal)!"},
    {"word": "unprecedented", "part_of_speech": "adjective", "definition": "never done or known before", "sat_context_sentence": "High-resolution LiDAR revealed an unprecedented density of Mayan causeways beneath the canopy.", "synonyms": ["unparalleled", "novel", "unmatched"], "antonyms": ["conventional", "routine"], "common_trap": "Over-selecting it on SAT when a passage only says 'rare' or 'surprising'."},
    {"word": "nuanced", "part_of_speech": "adjective", "definition": "characterized by subtle shades of meaning, tone, or distinction", "sat_context_sentence": "Recent biographies offer a more nuanced portrait of the inventor's failures as well as triumphs.", "synonyms": ["subtle", "calibrated", "complex"], "antonyms": ["simplistic", "monolithic"], "common_trap": "Often paired with contrast against binary/oversimplified views."},
    {"word": "qualify", "part_of_speech": "verb", "definition": "make a statement less absolute by adding conditions or reservations", "sat_context_sentence": "Although Smith endorses the model, she qualifies her praise by noting its high energy cost.", "synonyms": ["moderate", "temper", "circumscribe"], "antonyms": ["endorse unconditionally", "amplify"], "common_trap": "Secondary SAT meaning! Means 'limit/add nuance', NOT just 'meet requirements'."},
    {"word": "spurious", "part_of_speech": "adjective", "definition": "not genuine, authentic, or logically valid; false", "sat_context_sentence": "Controlling for temperature revealed that the apparent correlation between ice cream sales and sunburns was spurious.", "synonyms": ["illusory", "specious", "invalid"], "antonyms": ["authentic", "valid"], "common_trap": "Confusing with 'spontaneous'."},
    {"word": "tenuous", "part_of_speech": "adjective", "definition": "very weak, slight, or poorly supported", "sat_context_sentence": "Archaeologists warned that the link between the two pottery styles remained tenuous.", "synonyms": ["flimsy", "fragile", "insubstantial"], "antonyms": ["robust", "compelling"], "common_trap": "Confusing with 'tenacious' (persistent/stubborn)."},
    {"word": "tenacious", "part_of_speech": "adjective", "definition": "tending to keep a firm hold; persistent and determined", "sat_context_sentence": "Alpine lichens are remarkably tenacious, surviving decades of freeze-thaw cycles.", "synonyms": ["persistent", "resolute", "dogged"], "antonyms": ["yielding", "tentative"], "common_trap": "Opposite vibe from 'tenuous'."},
    {"word": "vindicate", "part_of_speech": "verb", "definition": "clear someone or a hypothesis of blame or doubt; prove right", "sat_context_sentence": "Deep-core seismic waves finally vindicated Inge Lehmann's 1936 claim of a solid inner core.", "synonyms": ["exonerate", "validate", "justify"], "antonyms": ["implicate", "disprove"], "common_trap": "Confusing with 'vindictive' (vengeful)!"},
    {"word": "preclude", "part_of_speech": "verb", "definition": "prevent from happening; make impossible", "sat_context_sentence": "Thick volcanic ash clouds do not entirely preclude satellite radar mapping.", "synonyms": ["foreclose", "prevent", "obviate"], "antonyms": ["facilitate", "enable"], "common_trap": "Confusing with 'precede' (come before)."},
    {"word": "obviate", "part_of_speech": "verb", "definition": "remove a need or difficulty; make unnecessary", "sat_context_sentence": "Automated microfluidic chips obviate manual pipetting for thousands of parallel assays.", "synonyms": ["preclude", "eliminate", "forestall"], "antonyms": ["necessitate", "require"], "common_trap": "Thinking it means 'make obvious'—it means 'make unnecessary'!"},
    {"word": "engender", "part_of_speech": "verb", "definition": "cause or give rise to a feeling, situation, or condition", "sat_context_sentence": "Transparent peer-review policies can engender greater public trust in clinical trials.", "synonyms": ["foster", "generate", "provoke"], "antonyms": ["suppress", "quell"], "common_trap": "Has nothing to do with gender!"},
    {"word": "exacerbate", "part_of_speech": "verb", "definition": "make a problem, bad situation, or negative feeling worse", "sat_context_sentence": "Paving floodplain wetlands exacerbated seasonal flash flooding.", "synonyms": ["aggravate", "intensify", "compound"], "antonyms": ["mitigate", "ameliorate"], "common_trap": "Only applies to making bad/intense things worse."},
    {"word": "anomalous", "part_of_speech": "adjective", "definition": "deviating from what is standard, normal, or expected", "sat_context_sentence": "Astronomers flagged the star's anomalous dimming curve for follow-up spectroscopy.", "synonyms": ["aberrant", "atypical", "peculiar"], "antonyms": ["typical", "predictable"], "common_trap": "Neutral—an anomaly isn't necessarily harmful."},
    {"word": "buttress", "part_of_speech": "verb", "definition": "increase the strength of or justification for; reinforce", "sat_context_sentence": "Tree-ring chronologies buttress the historical record of medieval droughts.", "synonyms": ["bolster", "corroborate", "shore up"], "antonyms": ["undermine", "erode"], "common_trap": "Used metaphorically for arguments on SAT, not only architecture."},
    {"word": "circumscribe", "part_of_speech": "verb", "definition": "restrict something within limits", "sat_context_sentence": "Strict privacy laws circumscribe how transit agencies may retain license-plate data.", "synonyms": ["restrict", "constrain", "delimit"], "antonyms": ["expand", "liberate"], "common_trap": "Literally 'draw a line around' -> limit."},
    {"word": "conjecture", "part_of_speech": "noun", "definition": "an opinion or conclusion formed on incomplete information; speculation", "sat_context_sentence": "Without intact manuscripts, claims about the playwright's revisions remain pure conjecture.", "synonyms": ["speculation", "surmise", "hypothesis"], "antonyms": ["certainty", "proof"], "common_trap": "Often contrasted with empirical proof."},
    {"word": "contentious", "part_of_speech": "adjective", "definition": "causing or likely to cause disagreement or heated argument", "sat_context_sentence": "The zoning overhaul became the most contentious item on the autumn ballot.", "synonyms": ["controversial", "divisive", "disputed"], "antonyms": ["uncontroversial", "harmonious"], "common_trap": "Confusing with 'conscientious' (careful/diligent) or 'contented' (satisfied)!"},
    {"word": "conspicuous", "part_of_speech": "adjective", "definition": "standing out so as to be clearly visible; attracting notice", "sat_context_sentence": "The absence of pollinator bees in the treated plot was conspicuous.", "synonyms": ["prominent", "salient", "noticeable"], "antonyms": ["inconspicuous", "obscure"], "common_trap": "Can describe an obvious *absence* as well as presence."},
    {"word": "salient", "part_of_speech": "adjective", "definition": "most noticeable or important", "sat_context_sentence": "The review summarizes the most salient findings from thirty years of wetland restoration.", "synonyms": ["prominent", "key", "notable"], "antonyms": ["marginal", "trivial"], "common_trap": "Does NOT mean 'silent'."},
    {"word": "disseminate", "part_of_speech": "verb", "definition": "spread information, ideas, or seeds widely", "sat_context_sentence": "Community radio stations helped disseminate real-time flood warnings.", "synonyms": ["circulate", "propagate", "broadcast"], "antonyms": ["suppress", "withhold"], "common_trap": "Always means spread broadly, never 'dismantle'."},
    {"word": "elucidate", "part_of_speech": "verb", "definition": "make something clear; explain", "sat_context_sentence": "High-speed photography helped elucidate how hummingbirds hover in heavy rain.", "synonyms": ["clarify", "illuminate", "explicate"], "antonyms": ["obscure", "obfuscate"], "common_trap": "Direct synonym of 'clarify'."},
    {"word": "obfuscate", "part_of_speech": "verb", "definition": "render obscure, unclear, or unintelligible", "sat_context_sentence": "Dense legal jargon served to obfuscate the contract's cancellation fees.", "synonyms": ["obscure", "muddy", "cloud"], "antonyms": ["elucidate", "clarify"], "common_trap": "Look for 'obscure' root."},
    {"word": "eschew", "part_of_speech": "verb", "definition": "deliberately avoid using; abstain from", "sat_context_sentence": "Many contemporary minimalists eschew ornamental flourishes in favor of raw concrete.", "synonyms": ["forgo", "shun", "abstain from"], "antonyms": ["embrace", "adopt"], "common_trap": "Strong deliberate avoidance, not accidental omission."},
    {"word": "expedite", "part_of_speech": "verb", "definition": "make an action or process happen sooner or be accomplished more quickly", "sat_context_sentence": "Digital permitting portals expedited solar-roof approvals from weeks to hours.", "synonyms": ["accelerate", "facilitate", "hasten"], "antonyms": ["impede", "delay"], "common_trap": "Means speed up, NOT 'investigate'."},
    {"word": "impede", "part_of_speech": "verb", "definition": "delay or prevent someone or something by obstructing them", "sat_context_sentence": "Silt accumulation impeded water flow through the historic aqueduct.", "synonyms": ["hinder", "obstruct", "hamper"], "antonyms": ["expedite", "facilitate"], "common_trap": "Always slows down/blocks."},
    {"word": "facetious", "part_of_speech": "adjective", "definition": "treating serious issues with deliberately inappropriate humor", "sat_context_sentence": "Readers mistook the columnist's facetious proposal for a genuine policy endorsement.", "synonyms": ["flippant", "joking", "tongue-in-cheek"], "antonyms": ["earnest", "solemn"], "common_trap": "Confusing with 'fictitious' (false) or 'fastidious' (meticulous)."},
    {"word": "fastidious", "part_of_speech": "adjective", "definition": "very attentive to and concerned about accuracy and detail", "sat_context_sentence": "A fastidious archivist, Morales cataloged every pencil annotation in the margin.", "synonyms": ["meticulous", "scrupulous", "exacting"], "antonyms": ["slapdash", "careless"], "common_trap": "Usually positive/neutral for scholarship/craft."},
    {"word": "fortuitous", "part_of_speech": "adjective", "definition": "happening by a lucky chance or fortunate accident", "sat_context_sentence": "A fortuitous power outage forced the chemists to leave the mixture overnight, yielding pure crystals.", "synonyms": ["serendipitous", "accidental", "providential"], "antonyms": ["deliberate", "planned"], "common_trap": "SAT nuance: emphasizes *by chance* (serendipity), not just 'lucky'."},
    {"word": "iconoclastic", "part_of_speech": "adjective", "definition": "criticizing or attacking cherished beliefs or established institutions", "sat_context_sentence": "The architect's iconoclastic rejection of symmetry scandalized nineteenth-century academics.", "synonyms": ["unorthodox", "subversive", "heretical"], "antonyms": ["conventional", "orthodox"], "common_trap": "Always opposes tradition/orthodoxy."},
    {"word": "idiosyncratic", "part_of_speech": "adjective", "definition": "peculiar to an individual; distinctively quirky", "sat_context_sentence": "The pianist's idiosyncratic phrasing deviated sharply from conservatory norms.", "synonyms": ["quirky", "distinctive", "singular"], "antonyms": ["conventional", "standard"], "common_trap": "Positive or neutral uniqueness, not 'idiotic'."},
    {"word": "incongruous", "part_of_speech": "adjective", "definition": "not in harmony or keeping with the surroundings or other aspects", "sat_context_sentence": "A neon-lit diner looked incongruous beside the seventeenth-century stone abbey.", "synonyms": ["incompatible", "discordant", "jarring"], "antonyms": ["harmonious", "consistent"], "common_trap": "Look for 'not congruent' -> doesn't fit together."},
    {"word": "indolent", "part_of_speech": "adjective", "definition": "wanting to avoid activity or exertion; lazy", "sat_context_sentence": "Far from being indolent, the sloth's low metabolism is an evolved energy-saving strategy.", "synonyms": ["sluggish", "lethargic", "idle"], "antonyms": ["industrious", "vigorous"], "common_trap": "Confusing with 'insolent' (rude/disrespectful)!"},
    {"word": "insidious", "part_of_speech": "adjective", "definition": "proceeding in a gradual, subtle way, but with harmful effects", "sat_context_sentence": "Soil salinization is an insidious threat that reduces crop yields years before salt crusts appear.", "synonyms": ["stealthy", "treacherous", "creeping"], "antonyms": ["overt", "benign"], "common_trap": "Must be BOTH subtle/gradual AND harmful."},
    {"word": "juxtapose", "part_of_speech": "verb", "definition": "place or deal with close together for contrasting effect", "sat_context_sentence": "The documentary juxtaposes glossy advertisements with footage of garment-factory floors.", "synonyms": ["contrast", "set side by side"], "antonyms": ["isolate", "separate"], "common_trap": "Frequently appears in Craft & Structure 'Text Structure and Purpose' answers!"},
    {"word": "lucid", "part_of_speech": "adjective", "definition": "expressed clearly; easy to understand", "sat_context_sentence": "Feynman's lectures remain famous for their lucid explanations of quantum mechanics.", "synonyms": ["clear", "intelligible", "pellucid"], "antonyms": ["cryptic", "obscure"], "common_trap": "Think 'light' -> crystal clear."},
    {"word": "malleable", "part_of_speech": "adjective", "definition": "easily influenced, shaped, or adapted", "sat_context_sentence": "Early memories proved surprisingly malleable when witnesses heard leading follow-up questions.", "synonyms": ["pliable", "adaptable", "impressionable"], "antonyms": ["rigid", "inflexible"], "common_trap": "Often applied to memory, opinions, or policies on SAT."},
    {"word": "nebulous", "part_of_speech": "adjective", "definition": "in the form of a cloud or haze; vague or ill-defined", "sat_context_sentence": "The committee replaced nebulous sustainability pledges with enforceable emissions caps.", "synonyms": ["vague", "amorphous", "indistinct"], "antonyms": ["explicit", "concrete"], "common_trap": "Think nebula (cloud) -> fuzzy/unclear."},
    {"word": "ostensible", "part_of_speech": "adjective", "definition": "stated or appearing to be true, but not necessarily so", "sat_context_sentence": "While the tariff's ostensible goal was consumer safety, economists noted it shielded domestic mills.", "synonyms": ["apparent", "purported", "seeming"], "antonyms": ["genuine", "actual"], "common_trap": "Signals a gap between appearance and hidden reality!"},
    {"word": "panacea", "part_of_speech": "noun", "definition": "a solution or remedy for all difficulties or diseases", "sat_context_sentence": "Hydroponics can boost urban greens production, though it is no panacea for global grain demand.", "synonyms": ["cure-all", "universal remedy"], "antonyms": ["partial fix"], "common_trap": "Almost always appears in negative statements ('not a panacea')."},
    {"word": "pedestrian", "part_of_speech": "adjective", "definition": "lacking inspiration or excitement; dull and ordinary", "sat_context_sentence": "Despite the grand budget, critics dismissed the sequel's plot as pedestrian.", "synonyms": ["mundane", "prosaic", "unremarkable"], "antonyms": ["inspired", "extraordinary"], "common_trap": "Secondary SAT adjective meaning 'ordinary/unimaginative', not walker!"},
    {"word": "pernicious", "part_of_speech": "adjective", "definition": "having a harmful effect, especially in a gradual or subtle way", "sat_context_sentence": "Lead-based glazes had a pernicious impact on artisans over decades of exposure.", "synonyms": ["destructive", "deleterious", "ruinous"], "antonyms": ["salutary", "beneficial"], "common_trap": "Always negative/harmful."},
    {"word": "perspicacious", "part_of_speech": "adjective", "definition": "having a ready insight into and understanding of things; shrewd", "sat_context_sentence": "A perspicacious observer of rural politics, she predicted the coalition's collapse months early.", "synonyms": ["astute", "discerning", "perceptive"], "antonyms": ["obtuse", "oblivious"], "common_trap": "Think 'see through clearly' -> insightful."},
    {"word": "proliferate", "part_of_speech": "verb", "definition": "increase rapidly in numbers; multiply", "sat_context_sentence": "Community bike-share docks proliferated across European capitals after 2015.", "synonyms": ["multiply", "mushroom", "burgeon"], "antonyms": ["dwindle", "decline"], "common_trap": "Purely about rapid multiplication."},
    {"word": "reconcile", "part_of_speech": "verb", "definition": "make two seemingly incompatible ideas, accounts, or facts consistent", "sat_context_sentence": "Plate tectonics finally reconciled the matching coastlines of Africa and South America with fossil records.", "synonyms": ["harmonize", "resolve", "integrate"], "antonyms": ["estrange", "polarize"], "common_trap": "In academic passages, means 'resolve an apparent contradiction'."},
    {"word": "repudiate", "part_of_speech": "verb", "definition": "refuse to accept or be associated with; reject as untrue or invalid", "sat_context_sentence": "Later experiments decisively repudiated the nineteenth-century ether theory.", "synonyms": ["reject", "disavow", "refute"], "antonyms": ["endorse", "espouse"], "common_trap": "Stronger than 'question'—it is total rejection."},
    {"word": "reticent", "part_of_speech": "adjective", "definition": "not revealing one's thoughts or feelings readily; reserved", "sat_context_sentence": "Historically reticent about her drafting process, the novelist finally donated her notebooks.", "synonyms": ["reserved", "taciturn", "guarded"], "antonyms": ["forthcoming", "candid"], "common_trap": "Does NOT mean 'reluctant to act' in strict usage—means reluctant to *speak/disclose*."},
    {"word": "specious", "part_of_speech": "adjective", "definition": "superficially plausible, but actually wrong", "sat_context_sentence": "The defense offered a specious analogy that ignored key statutory differences.", "synonyms": ["misleading", "fallacious", "spurious"], "antonyms": ["sound", "valid"], "common_trap": "Sounds like 'special' or 'spacious', actually means 'deceptively plausible'!"},
    {"word": "substantiate", "part_of_speech": "verb", "definition": "provide evidence to support or prove the truth of", "sat_context_sentence": "Satellite methane sensors substantiate field reports of leaking pipelines.", "synonyms": ["corroborate", "verify", "validate"], "antonyms": ["disprove", "refute"], "common_trap": "Classic Evidence-domain verb."},
    {"word": "vacillate", "part_of_speech": "verb", "definition": "alternate or waver between different opinions or actions; be indecisive", "sat_context_sentence": "Throughout the treaty talks, the envoy vacillated between full compromise and walking out.", "synonyms": ["waver", "oscillate", "hesitate"], "antonyms": ["resolve", "commit"], "common_trap": "Think oscillate back and forth."},
]
