/**
 * Instant On-The-Fly "Generate & Drill 5 Similar Questions" Engine
 *
 * Works both with a BYOK AI key AND 100% offline/zero-quota via mathematically verified
 * parametric Digital SAT Math generators + R&W unseen archetype/template matchers.
 */

import type { Choice, Question } from "../types";
import { callByokAI, isVaultUnlocked } from "./keyVault";
import { validateVariantQuestion } from "./variantEngine";

export interface SimilarBatchResult {
  questions: Question[];
  mode: "byok_ai" | "parametric_math" | "bank_plus_templates";
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function makeChoices(correctText: string, trapSpecs: Array<{ text: string; trap: string }>): {
  choices: Choice[];
  correctLabel: string;
  trapAnalysis: Record<string, string>;
} {
  const seen = new Set<string>([correctText.trim()]);
  const uniqueTraps: Array<{ text: string; trap: string }> = [];
  for (const t of trapSpecs) {
    const clean = t.text.trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      uniqueTraps.push({ text: clean, trap: t.trap });
    }
  }
  let bump = 1;
  while (uniqueTraps.length < 3) {
    const numMatch = /^-?\d+(?:\.\d+)?$/.exec(correctText.replace(/\$/g, "").trim());
    const altNum = numMatch ? Number(numMatch[0]) + (bump % 2 === 0 ? bump : -bump) * 2 : bump + 5;
    const alt = `$${altNum}$`;
    if (!seen.has(alt)) {
      seen.add(alt);
      uniqueTraps.push({ text: alt, trap: "Result from arithmetic or sign slip while simplifying." });
    }
    bump += 1;
  }

  const allOpts = [
    { text: correctText, trap: "", isCorrect: true },
    ...uniqueTraps.slice(0, 3).map((t) => ({ text: t.text, trap: t.trap, isCorrect: false })),
  ];
  for (let i = allOpts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [allOpts[i], allOpts[j]] = [allOpts[j], allOpts[i]];
  }
  const labels = ["A", "B", "C", "D"];
  let correctLabel = "A";
  const trapAnalysis: Record<string, string> = {};
  const choices: Choice[] = allOpts.map((item, idx) => {
    const lbl = labels[idx];
    if (item.isCorrect) correctLabel = lbl;
    else trapAnalysis[lbl] = item.trap;
    return { label: lbl, text: item.text };
  });
  return { choices, correctLabel, trapAnalysis };
}

function baseGeneratedQuestion(
  source: Question,
  idx: number,
  partial: Omit<
    Question,
    | "id"
    | "source"
    | "assessment"
    | "section"
    | "domain_id"
    | "domain_name"
    | "skill"
    | "archetype_code"
    | "archetype_name"
    | "module_tier"
    | "is_non_official"
    | "difficulty"
    | "has_visual"
    | "image_path"
    | "rationale_image_path"
    | "source_pdf"
    | "is_bluebook_active"
    | "bookmarked"
    | "user_notes"
    | "gemini_notes"
    | "variant_verified"
  >,
  harder = false
): Question {
  return {
    ...partial,
    id: `sim_${source.archetype_code || "q"}_${Date.now().toString(36)}_${idx}_${Math.random().toString(16).slice(2, 5)}`,
    source: "gemini_generated",
    assessment: "SAT",
    section: source.section,
    domain_id: source.domain_id,
    domain_name: source.domain_name,
    skill: source.skill,
    archetype_code: source.archetype_code,
    archetype_name: source.archetype_name,
    module_tier: harder ? "module_2_hard" : source.module_tier || "both",
    is_non_official: true,
    difficulty: harder ? "Hard" : source.difficulty,
    has_visual: false,
    image_path: "",
    rationale_image_path: "",
    source_pdf: "Instant Similar Drill Generator",
    is_bluebook_active: false,
    bookmarked: false,
    user_notes: "",
    gemini_notes: "",
    variant_verified: true,
  };
}

function generateParametricMathOne(source: Question, idx: number, harder: boolean): Question {
  const code = (source.archetype_code || "").toUpperCase();

  // A1: Linear equation asking for target expression mx + k (classic SAT trap)
  if (code === "A1") {
    const xVal = randInt(3, 14) + idx;
    const c1 = randInt(4, 8);
    const c2 = randInt(2, c1 - 1);
    const b = randInt(3, 12);
    const rhsConst = (c1 - c2) * xVal - b;
    const mult = randInt(2, 5);
    const shift = randInt(1, 9);
    const ans = mult * xVal - shift;
    const { choices, correctLabel, trapAnalysis } = makeChoices(`$${ans}$`, [
      { text: `$${xVal}$`, trap: `Solved for $x = ${xVal}$ directly instead of plugging back into $${mult}x - ${shift}$.` },
      { text: `$${mult * xVal}$`, trap: `Computed $${mult}x = ${mult * xVal}$ and forgot $- ${shift}$.` },
      { text: `$${mult * xVal + shift}$`, trap: `Added ${shift} instead of subtracting ${shift}.` },
    ]);
    return baseGeneratedQuestion(
      source,
      idx,
      {
        question_type: "mcq",
        passage: "",
        prompt: `If $${c1}x - ${b} = ${c2}x ${rhsConst >= 0 ? `+ ${rhsConst}` : `- ${Math.abs(rhsConst)}`}$, what is the value of $${mult}x - ${shift}$?`,
        choices,
        correct_answer: correctLabel,
        accepted_answers: [correctLabel],
        rationale: `Subtract $${c2}x$ and add $${b}$: $${c1 - c2}x = ${rhsConst + b}$, so $x = ${xVal}$. Now evaluate the exact target expression asked: $${mult}(${xVal}) - ${shift} = ${mult * xVal} - ${shift} = ${ans}$.`,
        trap_analysis: trapAnalysis,
        desmos_tip: `Type the equation in Desmos to see vertical line $x = ${xVal}$, then enter \`${mult}(${xVal}) - ${shift}\` on line 2.`,
        desmos_expressions: [`${c1}x - ${b} = ${c2}x ${rhsConst >= 0 ? `+ ${rhsConst}` : `- ${Math.abs(rhsConst)}`}`, `${mult}(${xVal}) - ${shift}`],
        rule_tag: "Target Expression Trap",
      },
      harder
    );
  }

  // A2: Constant k for No Solution / Infinitely Many Solutions
  if (code === "A2") {
    const isInf = idx % 2 === 1;
    const scale = randInt(2, 5);
    const a1 = randInt(2, 7);
    const b1 = randInt(3, 9);
    const c1 = randInt(4, 11);
    const a2 = a1 * scale;
    const b2 = b1 * scale;
    const c2 = isInf ? c1 * scale : c1 * scale + randInt(2, 7);
    const kAns = a2;
    const { choices, correctLabel, trapAnalysis } = makeChoices(`$${kAns}$`, [
      { text: `$${-kAns}$`, trap: "Sign error when comparing x-coefficients." },
      { text: `$${a1}$`, trap: "Used the first equation's coefficient without scaling by the y-ratio." },
      { text: `$${kAns + scale}$`, trap: "Matched the constant ratio incorrectly." },
    ]);
    return baseGeneratedQuestion(
      source,
      idx,
      {
        question_type: "mcq",
        passage: "",
        prompt: `$$\n\\begin{aligned}\n${a1}x + ${b1}y &= ${c1} \\\\\nkx + ${b2}y &= ${c2}\n\\end{aligned}\n$$\nIn the given system of equations, $k$ is a constant. If the system has ${
          isInf ? "infinitely many solutions" : "no solution"
        }, what is the value of $k$?`,
        choices,
        correct_answer: correctLabel,
        accepted_answers: [correctLabel],
        rationale: `Compare coefficients between both equations: multiplying the first equation by ${scale} matches the $y$-coefficient ($${b1} \\times ${scale} = ${b2}$). Matching the $x$-coefficient requires $k = ${a1} \\times ${scale} = ${kAns}$ (constants are ${c1 * scale} ${isInf ? "=" : "\\neq"} ${c2}, giving ${isInf ? "identical overlapping lines" : "parallel lines with no intersection"}).`,
        trap_analysis: trapAnalysis,
        desmos_tip: `Graph both equations with slider \`k\`: slide $k$ until both lines are ${isInf ? "identical" : "strictly parallel"}.`,
        desmos_expressions: [`${a1}x + ${b1}y = ${c1}`, `k*x + ${b2}y = ${c2}`],
        rule_tag: "Parallel vs Coincident Slope Ratio",
      },
      harder
    );
  }

  // A3: Absolute value equation sum of solutions
  if (code === "A3") {
    const a = randInt(2, 5);
    const center = randInt(2, 11) + idx;
    const b = a * center;
    const shift = randInt(3, 9);
    const rhs = a * randInt(2, 7);
    // |a*x - b| + shift = shift + rhs -> a*x - b = +-rhs -> roots sum = 2*b/a = 2*center
    const sumAns = 2 * center;
    const root1 = center + rhs / a;
    const root2 = center - rhs / a;
    const { choices, correctLabel, trapAnalysis } = makeChoices(`$${sumAns}$`, [
      { text: `$${root1}$`, trap: "Reported only the positive branch root instead of summing both solutions." },
      { text: `$${b}$`, trap: "Forgot to divide by the coefficient of x inside the absolute value." },
      { text: `$${-sumAns}$`, trap: "Flipped signs on both roots." },
    ]);
    return baseGeneratedQuestion(
      source,
      idx,
      {
        question_type: "mcq",
        passage: "",
        prompt: `What is the sum of the solutions to $|${a}x - ${b}| + ${shift} = ${shift + rhs}$?`,
        choices,
        correct_answer: correctLabel,
        accepted_answers: [correctLabel],
        rationale: `Isolate the absolute value: $|${a}x - ${b}| = ${rhs}$. Split into two linear equations: $${a}x - ${b} = ${rhs} \\implies x = ${root1}$ and $${a}x - ${b} = -${rhs} \\implies x = ${root2}$. Sum = $${root1} + (${root2}) = ${sumAns}$.`,
        trap_analysis: trapAnalysis,
        desmos_tip: `Graph $y = |${a}x - ${b}| + ${shift}$ and $y = ${shift + rhs}$. Click both intersection points and add their x-coordinates.`,
        desmos_expressions: [`y = abs(${a}x - ${b}) + ${shift}`, `y = ${shift + rhs}`],
        rule_tag: "Isolate & Split Absolute Value",
      },
      harder
    );
  }

  // A6: Perpendicular / Standard Form Line
  if (code === "A6") {
    const num = pick([2, 3, 4]);
    const den = pick([3, 5, 7].filter((d) => d !== num));
    // Give A x + B y = C where A = num, B = den -> orig m = -num/den -> perp m = den/num
    const x0 = num * randInt(1, 4);
    const bNew = randInt(2, 12);
    const y0 = Math.round((den / num) * x0 + bNew);
    const { choices, correctLabel, trapAnalysis } = makeChoices(`$y = \\frac{${den}}{${num}}x + ${bNew}$`, [
      { text: `$y = -\\frac{${den}}{${num}}x + ${Math.round((-den / num) * x0 + bNew)}$`, trap: "Took reciprocal without negating the slope for perpendicularity." },
      { text: `$y = -\\frac{${num}}{${den}}x + ${bNew}$`, trap: "Used the parallel slope instead of the perpendicular slope." },
      { text: `$y = \\frac{${num}}{${den}}x + ${bNew}$`, trap: "Flipped fraction numerator/denominator incorrectly from standard form." },
    ]);
    return baseGeneratedQuestion(
      source,
      idx,
      {
        question_type: "mcq",
        passage: "",
        prompt: `Line $\\ell$ is defined by $${num}x + ${den}y = ${num * 6}$. Line $p$ is perpendicular to line $\\ell$ and passes through $(${x0}, ${y0})$. Which equation defines line $p$?`,
        choices,
        correct_answer: correctLabel,
        accepted_answers: [correctLabel],
        rationale: `Slope of $${num}x + ${den}y = C$ is $-A/B = -\\frac{${num}}{${den}}$. A perpendicular line has negative reciprocal slope $m_p = \\frac{${den}}{${num}}$. Plug $(${x0}, ${y0})$ into $y = \\frac{${den}}{${num}}x + b$: $${y0} = ${Math.round((den / num) * x0)} + b \\implies b = ${bNew}$.`,
        trap_analysis: trapAnalysis,
        desmos_tip: `Graph $${num}x + ${den}y = ${num * 6}$ alongside each option and point $(${x0}, ${y0})$ to confirm exact right-angle intersection and point hit.`,
        desmos_expressions: [`${num}x + ${den}y = ${num * 6}`, `(${x0}, ${y0})`],
        rule_tag: "Standard Form Slope -A/B",
      },
      harder
    );
  }

  // A7 / M7: System intersection (read x, y, or x + y cleanly)
  if (code === "A7" || code === "A4" || code === "A5") {
    const xSol = randInt(6, 22) + idx;
    const ySol = randInt(5, 20) + idx * 2;
    const a1 = randInt(2, 4);
    const b1 = randInt(2, 5);
    const c1 = a1 * xSol + b1 * ySol;
    const c2 = xSol - ySol;
    const askCombo = idx % 2 === 1;
    const ans = askCombo ? xSol + ySol : ySol;
    const { choices, correctLabel, trapAnalysis } = makeChoices(`$${ans}$`, [
      { text: `$${askCombo ? xSol : xSol}$`, trap: `Picked the x-coordinate ($${xSol}$) instead of reading what the question asked (${askCombo ? "x + y" : "y"}).` },
      { text: `$${askCombo ? Math.abs(xSol - ySol) : xSol + ySol}$`, trap: "Combined coordinates with the wrong operation." },
      { text: `$${ans + 4}$`, trap: "Arithmetic sign error during elimination." },
    ]);
    return baseGeneratedQuestion(
      source,
      idx,
      {
        question_type: "mcq",
        passage: "",
        prompt: `$$\n\\begin{aligned}\n${a1}x + ${b1}y &= ${c1} \\\\\nx - y &= ${c2}\n\\end{aligned}\n$$\nIf $(x, y)$ is the solution to the given system of equations, what is the value of $${askCombo ? "x + y" : "y"}$?`,
        choices,
        correct_answer: correctLabel,
        accepted_answers: [correctLabel],
        rationale: `From equation 2, $x = y ${c2 >= 0 ? `+ ${c2}` : `- ${Math.abs(c2)}`}$. Substituting gives $${a1}(y ${c2 >= 0 ? `+ ${c2}` : `- ${Math.abs(c2)}`}) + ${b1}y = ${c1} \\implies y = ${ySol}$ and $x = ${xSol}$. Therefore $${askCombo ? `x + y = ${xSol} + ${ySol} = ${ans}` : `y = ${ySol}`}$.`,
        trap_analysis: trapAnalysis,
        desmos_tip: `Type both equations in Desmos and click the grey dot at $(${xSol}, ${ySol})$. Remember the FIRST number is $x$ and the SECOND is $y$ — then compute ${askCombo ? "x + y" : "y"}.`,
        desmos_expressions: [`${a1}x + ${b1}y = ${c1}`, `x - y = ${c2}`],
        rule_tag: "Desmos (x, y) Coordinate Reading",
      },
      harder
    );
  }

  // M3 / M4 / M5 / M6 / M7 / M8 / M9: Quadratic Vieta, Discriminant, Vertex, Exponential
  if (code.startsWith("M")) {
    if (code === "M5" || code === "M6") {
      // Discriminant b^2 - 4ac = 0 -> guaranteed exact integers: b = 2*a*m, c = a*m^2
      const a = pick([1, 2, 3]);
      const m = randInt(2, 6) + (idx % 3);
      const bVal = 2 * a * m;
      const cVal = a * m * m;
      const { choices, correctLabel, trapAnalysis } = makeChoices(`$${bVal}$`, [
        { text: `$${bVal * 2}$`, trap: "Forgot to take the square root of 4ac cleanly." },
        { text: `$${a * m}$`, trap: "Omitted factor 4 inside discriminant $b^2 - 4ac = 0$." },
        { text: `$${cVal}$`, trap: "Reported constant $c$ instead of middle coefficient $b$." },
      ]);
      return baseGeneratedQuestion(
        source,
        idx,
        {
          question_type: "mcq",
          passage: "",
          prompt: `For what positive value of $b$ does the quadratic equation $${a === 1 ? "" : a}x^2 + bx + ${cVal} = 0$ have **exactly one** real solution?`,
          choices,
          correct_answer: correctLabel,
          accepted_answers: [correctLabel],
          rationale: `A quadratic $ax^2 + bx + c = 0$ has exactly one real solution when the discriminant $b^2 - 4ac = 0$. Here $b^2 - 4(${a})(${cVal}) = 0 \\implies b^2 = ${4 * a * cVal} \\implies b = ${bVal}$ (positive).`,
          trap_analysis: trapAnalysis,
          desmos_tip: `Graph $y = ${a === 1 ? "" : a}x^2 + b x + ${cVal}$ with slider $b$: slide $b$ until the vertex just touches the $x$-axis at 1 point ($b = ${bVal}$).`,
          desmos_expressions: [`y = ${a === 1 ? "" : `${a}*`}x^2 + b*x + ${cVal}`],
          rule_tag: "Discriminant b^2 - 4ac = 0",
        },
        harder
      );
    }

    if (code === "M9") {
      const p0 = randInt(12, 45) * 10;
      const pct = pick([12, 15, 20, 25]);
      const isDecay = idx % 2 === 1;
      const factor = isDecay ? +(1 - pct / 100).toFixed(2) : +(1 + pct / 100).toFixed(2);
      const ans = `$f(t) = ${p0}(${factor})^t$`;
      const { choices, correctLabel, trapAnalysis } = makeChoices(ans, [
        { text: `$f(t) = ${p0}(${+(isDecay ? 1 + pct / 100 : 1 - pct / 100).toFixed(2)})^t$`, trap: `Used ${isDecay ? "growth" : "decay"} factor instead of ${isDecay ? "decay (1 - r)" : "growth (1 + r)"}.` },
        { text: `$f(t) = ${p0}(${+(pct / 100).toFixed(2)})^t$`, trap: "Replaced $(1 \\pm r)$ with just the percent rate $r$ itself." },
        { text: `$f(t) = ${p0} ${isDecay ? "-" : "+"} ${pct}t$`, trap: "Used a constant linear slope instead of exponential compounding." },
      ]);
      return baseGeneratedQuestion(
        source,
        idx,
        {
          question_type: "mcq",
          passage: "",
          prompt: `An initial measurement of ${p0} grams ${isDecay ? "decreases" : "increases"} by $${pct}\\%$ every hour. Which function models the amount $f(t)$, in grams, after $t$ hours?`,
          choices,
          correct_answer: correctLabel,
          accepted_answers: [correctLabel],
          rationale: `Exponential ${isDecay ? "decay" : "growth"} uses $f(t) = a(1 ${isDecay ? "-" : "+"} r)^t$. Start value $a = ${p0}$ and rate $r = ${pct / 100}$ gives $1 ${isDecay ? "-" : "+"} ${pct / 100} = ${factor}$, so $f(t) = ${p0}(${factor})^t$.`,
          trap_analysis: trapAnalysis,
          desmos_tip: `Verify in Desmos at $t = 0$ (gives ${p0}) and $t = 1$ (gives $${Math.round(p0 * factor * 100) / 100}$).`,
          desmos_expressions: [`f(x) = ${p0}*(${factor})^x`, `${p0}*(1 ${isDecay ? "-" : "+"} ${pct / 100})`],
          rule_tag: "Exponential Multiplier (1 ± r)^t",
        },
        harder
      );
    }

    // Vieta sum/product of roots (M3/M8)
    const a = pick([2, 3, 4]);
    const r1 = randInt(2, 6);
    const r2 = randInt(3, 8) + idx;
    const bNeg = a * (r1 + r2);
    const c = a * r1 * r2;
    const sumRoots = r1 + r2;
    const { choices, correctLabel, trapAnalysis } = makeChoices(`$${sumRoots}$`, [
      { text: `$${bNeg}$`, trap: `Applied $-b$ without dividing by leading coefficient $a = ${a}$.` },
      { text: `$${-sumRoots}$`, trap: "Flipped sign in $-b/a$ (used $b/a$ instead of $-b/a$)." },
      { text: `$${Math.round(c / a)}$`, trap: "Computed product of roots $c/a$ instead of sum $-b/a$." },
    ]);
    return baseGeneratedQuestion(
      source,
      idx,
      {
        question_type: "mcq",
        passage: "",
        prompt: `What is the sum of all solutions to $${a}x^2 - ${bNeg}x + ${c} = 0$?`,
        choices,
        correct_answer: correctLabel,
        accepted_answers: [correctLabel],
        rationale: `By Vieta's formula for $ax^2 + bx + c = 0$, the sum of the solutions equals $-\\frac{b}{a} = -\\frac{-${bNeg}}{${a}} = ${sumRoots}$ (roots are $x = ${r1}$ and $x = ${r2}$, which add to ${sumRoots}).`,
        trap_analysis: trapAnalysis,
        desmos_tip: `Graph $y = ${a}x^2 - ${bNeg}x + ${c}$, click both x-intercepts $(${r1}, 0)$ and $(${r2}, 0)$, and add them.`,
        desmos_expressions: [`y = ${a}x^2 - ${bNeg}x + ${c}`, `${r1} + ${r2}`],
        rule_tag: "Vieta's Sum -b/a",
      },
      harder
    );
  }

  // G5 / G6: Right Triangle Trig & Cofunction sin(A) = cos(B) + Pythagorean Triples
  if (code === "G5" || code === "G6") {
    const triples = [
      [3, 4, 5],
      [5, 12, 13],
      [8, 15, 17],
      [7, 24, 25],
    ];
    const [opp, adj, hyp] = triples[idx % triples.length];
    const k = randInt(2, 4);
    // Similar / cofunction sin(A) = cos(C) when B = 90
    const askOtherCos = idx % 2 === 0;
    const ans = askOtherCos ? `$\\frac{${opp}}{${hyp}}$` : `$\\frac{${adj}}{${hyp}}$`;
    const wrong1 = askOtherCos ? `$\\frac{${adj}}{${hyp}}$` : `$\\frac{${opp}}{${hyp}}$`;
    const { choices, correctLabel, trapAnalysis } = makeChoices(ans, [
      { text: wrong1, trap: "Swapped adjacent vs. opposite sides relative to the requested angle." },
      { text: `$\\frac{${opp}}{${adj}}$`, trap: "Computed tangent (Opp/Adj) instead of sine/cosine (ratio over Hypotenuse)." },
      { text: `$\\frac{${opp * k}}{${adj}}$`, trap: "Failed to cancel/use the hypotenuse length from the right triangle." },
    ]);
    return baseGeneratedQuestion(
      source,
      idx,
      {
        question_type: "mcq",
        passage: "",
        prompt: askOtherCos
          ? `In right triangle $ABC$, angle $B = 90^\\circ$ and $\\sin(A) = \\frac{${opp}}{${hyp}}$. What is the value of $\\cos(C)$?`
          : `In right triangle $ABC$, angle $B = 90^\\circ$, side $BC = ${opp * k}$, and hypotenuse $AC = ${hyp * k}$. What is the value of $\\cos(A)$?`,
        choices,
        correct_answer: correctLabel,
        accepted_answers: [correctLabel],
        rationale: askOtherCos
          ? `Because angles $A$ and $C$ in right triangle $ABC$ are complementary ($A + C = 90^\\circ$), the cofunction identity gives $\\cos(C) = \\sin(A) = \\frac{${opp}}{${hyp}}$ directly.`
          : `Using the Pythagorean theorem (${opp}-${adj}-${hyp} triple scaled by ${k}), side $AB = ${adj * k}$. Adjacent to angle $A$ is $AB = ${adj * k}$, so $\\cos(A) = \\frac{${adj * k}}{${hyp * k}} = \\frac{${adj}}{${hyp}}$.`,
        trap_analysis: trapAnalysis,
        desmos_tip: `Verify with Desmos right-triangle ratios (Degrees mode): calculate \`arcsin(${opp}/${hyp})\` = $A$, then check \`cos(90 - A)\`.`,
        desmos_expressions: [`\\arcsin(${opp}/${hyp})`, `\\cos(90 - \\arcsin(${opp}/${hyp}))`],
        rule_tag: "Trig Cofunction & Triples",
      },
      harder
    );
  }

  // G1-G4 / G7 / G8: Circles Center & Radius or Similar Scale
  if (code.startsWith("G")) {
    const h = randInt(2, 7);
    const k = randInt(1, 6);
    const r = randInt(4, 11) + idx;
    // x^2 - 2hx + y^2 + 2ky = r^2 - h^2 - k^2
    const rhs = r * r - h * h - k * k;
    const { choices, correctLabel, trapAnalysis } = makeChoices(`$${r}$`, [
      { text: `$${r * r}$`, trap: "Reported $r^2$ instead of taking the square root $\\sqrt{r^2}$ for radius $r$." },
      { text: `$${Math.max(1, Math.round(Math.sqrt(Math.max(1, Math.abs(rhs)))) || 3)}$`, trap: "Took $\\sqrt{\\text{RHS}}$ directly without completing the square ($+ h^2 + k^2$)." },
      { text: `$${2 * r}$`, trap: "Reported the diameter $2r$ instead of the radius $r$." },
    ]);
    return baseGeneratedQuestion(
      source,
      idx,
      {
        question_type: "mcq",
        passage: "",
        prompt: `What is the radius of the circle in the $xy$-plane defined by $x^2 - ${2 * h}x + y^2 + ${2 * k}y = ${rhs}$?`,
        choices,
        correct_answer: correctLabel,
        accepted_answers: [correctLabel],
        rationale: `Complete the square: add $(-${h})^2 = ${h * h}$ and $(${k})^2 = ${k * k}$ to both sides: $(x - ${h})^2 + (y + ${k})^2 = ${rhs} + ${h * h} + ${k * k} = ${r * r}$. Thus $r^2 = ${r * r} \\implies r = ${r}$.`,
        trap_analysis: trapAnalysis,
        desmos_tip: `Type \`x^2 - ${2 * h}x + y^2 + ${2 * k}y = ${rhs}\` straight into Desmos, click top dot $(${h}, ${r - k})$ and bottom dot $(${h}, ${-r - k})$, and divide vertical distance by 2!`,
        desmos_expressions: [`x^2 - ${2 * h}x + y^2 + ${2 * k}y = ${rhs}`],
        rule_tag: "Circle Complete the Square",
      },
      harder
    );
  }

  // S1-S7 fallback: Reverse percentage / Percent change / Mean invariant
  const orig = randInt(4, 16) * 10;
  const pct = pick([20, 25, 40]);
  const isDiscount = idx % 2 === 0;
  const finalPrice = isDiscount ? (orig * (100 - pct)) / 100 : (orig * (100 + pct)) / 100;
  const wrongSameOp = isDiscount ? Math.round(finalPrice * (1 + pct / 100)) : Math.round(finalPrice * (1 - pct / 100));
  const { choices, correctLabel, trapAnalysis } = makeChoices(`\\$${orig}`, [
    { text: `\\$${wrongSameOp}`, trap: `Multiplied the discounted/new price by ${(isDiscount ? 1 + pct / 100 : 1 - pct / 100).toFixed(2)} instead of dividing!` },
    { text: `\\$${Math.round(finalPrice + pct)}`, trap: "Added a flat dollar amount instead of dividing by the percent multiplier." },
    { text: `\\$${Math.round(orig * 1.25 + 15)}`, trap: "Misapplied percent rate to the original value." },
  ]);
  return baseGeneratedQuestion(
    source,
    idx,
    {
      question_type: "mcq",
      passage: "",
      prompt: `After a $${pct}\\%$ ${isDiscount ? "discount" : "markup"}, an item costs \\$${finalPrice}. What was the original price of the item before the ${isDiscount ? "discount" : "markup"}?`,
      choices,
      correct_answer: correctLabel,
      accepted_answers: [correctLabel],
      rationale: `Let original price be $P$. A $${pct}\\%$ ${isDiscount ? "discount leaves" : "markup produces"} ${(isDiscount ? 1 - pct / 100 : 1 + pct / 100).toFixed(2)}P = ${finalPrice}. Divide both sides by ${(isDiscount ? 1 - pct / 100 : 1 + pct / 100).toFixed(2)}: $P = \\$${orig}$.`,
      trap_analysis: trapAnalysis,
      desmos_tip: `Divide directly in Desmos: \`${finalPrice} / ${(isDiscount ? 1 - pct / 100 : 1 + pct / 100).toFixed(2)}\` = ${orig}.`,
      desmos_expressions: [`${finalPrice} / ${(isDiscount ? 1 - pct / 100 : 1 + pct / 100).toFixed(2)}`],
      rule_tag: "Reverse Percent Multiplier",
    },
    harder
  );
}

const RW_TEMPLATES: Array<(source: Question, idx: number, harder: boolean) => Question> = [
  (source, idx, harder) => {
    const subjects = ["marine biologist Elena Vance", "astronomer Tariq Al-Mansoor", "botanist Mei-Ling Zhou", "geologist Henrik Lindqvist"];
    const verbs = ["mapped deep-sea thermal vents", "cataloged binary star orbits", "sequenced alpine moss genomes", "dated volcanic basalt strata"];
    const name = subjects[idx % subjects.length];
    const action = verbs[idx % verbs.length];
    const { choices, correctLabel, trapAnalysis } = makeChoices("decade; however, her", [
      { text: "decade, however, her", trap: "Comma splice! 'however' is not a FANBOYS conjunction and cannot join two independent clauses with only commas." },
      { text: "decade however her", trap: "Run-on sentence lacking any boundary punctuation between two complete clauses." },
      { text: "decade, her", trap: "Comma alone cannot connect two complete independent clauses." },
    ]);
    return baseGeneratedQuestion(
      source,
      idx,
      {
        question_type: "mcq",
        passage: `Working off the coast for nearly a decade, ${name} ${action} _____ findings initially met skepticism from traditional journals.`,
        prompt: "Which choice completes the text so that it conforms to the conventions of Standard English?",
        choices,
        correct_answer: correctLabel,
        accepted_answers: [correctLabel],
        rationale: "Both sides are complete independent clauses. Joining two complete sentences around the conjunctive adverb 'however' requires a semicolon before 'however' and a comma after it.",
        trap_analysis: trapAnalysis,
        desmos_tip: "",
        desmos_expressions: [],
        rule_tag: "Clause Boundaries & ; however,",
      },
      harder
    );
  },
  (source, idx, harder) => {
    const { choices, correctLabel, trapAnalysis } = makeChoices("has prompted", [
      { text: "have prompted", trap: "Plural verb 'have' incorrectly matches the plural object 'sensors' inside the prepositional phrase rather than the singular subject 'network'." },
      { text: "were prompting", trap: "Plural verb 'were' disagrees with singular subject 'network'." },
      { text: "are prompting", trap: "Plural verb 'are' disagrees with singular subject 'network'." },
    ]);
    return baseGeneratedQuestion(
      source,
      idx,
      {
        question_type: "mcq",
        passage: `An automated network of high-altitude atmospheric sensors deployed across four mountain ranges _____ researchers to revise long-standing climate circulation models.`,
        prompt: "Which choice completes the text so that it conforms to the conventions of Standard English?",
        choices,
        correct_answer: correctLabel,
        accepted_answers: [correctLabel],
        rationale: "Cross out the prepositional phrases ('of high-altitude atmospheric sensors deployed across four mountain ranges'). The true grammatical subject is singular ('An automated network'), requiring the singular verb 'has prompted'. Notice the 3-plural vs. 1-singular clue!",
        trap_analysis: trapAnalysis,
        desmos_tip: "",
        desmos_expressions: [],
        rule_tag: "Prepositional Trap Subject-Verb Agreement",
      },
      harder
    );
  },
  (source, idx, harder) => {
    const { choices, correctLabel, trapAnalysis } = makeChoices("the copper plate slowly developed", [
      { text: "photographers watched the copper plate slowly develop", trap: "Dangling modifier! The intro phrase 'Exposed to iodine vapor' modifies 'photographers' instead of the copper plate." },
      { text: "an assistant rinsed the copper plate after it developed", trap: "Dangling modifier: the assistant was not what was coated and exposed inside the camera." },
      { text: "the darkroom studio filled with hazy chemical fumes", trap: "Dangling modifier: the studio itself was not placed inside the plate holder." },
    ]);
    return baseGeneratedQuestion(
      source,
      idx,
      {
        question_type: "mcq",
        passage: "Exposed to warm mercury vapor inside a sealed wooden box for nearly fifteen minutes, _____ a crisp metallic portrait that fascinated nineteenth-century audiences.",
        prompt: "Which choice completes the text so that it conforms to the conventions of Standard English?",
        choices,
        correct_answer: correctLabel,
        accepted_answers: [correctLabel],
        rationale: "An opening participial phrase ('Exposed to...') MUST be followed immediately by the noun that actually underwent that action—namely 'the copper plate'.",
        trap_analysis: trapAnalysis,
        desmos_tip: "",
        desmos_expressions: [],
        rule_tag: "Dangling Modifier Placement",
      },
      harder
    );
  },
];

export async function generateSimilarBatch(
  source: Question,
  count = 5,
  opts?: { harder?: boolean; allQuestions?: Question[] }
): Promise<SimilarBatchResult> {
  const targetCount = Math.max(1, Math.min(8, count));
  const harder = Boolean(opts?.harder);

  // Path A: BYOK unlocked -> single-call AI generation of verified SAT clones
  if (isVaultUnlocked()) {
    try {
      const diffNote = harder
        ? "One tier harder (Module 2 upper-quartile rigor)."
        : `Exact ${source.difficulty} Digital SAT rigor.`;
      const res = await callByokAI({
        systemPrompt:
          "You are an expert Digital SAT psychometrician. Output ONLY a valid JSON array of original, mathematically/grammatically verified SAT questions matching the given archetype.",
        userPrompt: `Generate ${targetCount} DISTINCT original Digital SAT questions modeling this archetype (${source.archetype_code}: ${source.archetype_name}, domain=${source.domain_id}, section=${source.section}, skill=${source.skill}, ${diffNote}).

REFERENCE EXAMPLE (use different numbers/passages):
${source.passage ? `Passage: ${source.passage}\n` : ""}Prompt: ${source.prompt}

Return a JSON array of ${targetCount} objects matching keys:
{"question_type":"mcq","passage":"","prompt":"...","choices":[{"label":"A","text":"..."},{"label":"B","text":"..."},{"label":"C","text":"..."},{"label":"D","text":"..."}],"correct_answer":"B","accepted_answers":["B"],"rationale":"...","trap_analysis":{"A":"...","C":"...","D":"..."},"desmos_tip":"...","desmos_expressions":["..."]}`,
        temperature: 0.35,
        maxTokens: 4096,
      });

      const fenced = /```json\s*([\s\S]*?)\s*```/i.exec(res.text);
      const body = fenced ? fenced[1] : res.text;
      const start = body.indexOf("[");
      const end = body.lastIndexOf("]");
      if (start !== -1 && end > start) {
        const arr = JSON.parse(body.slice(start, end + 1)) as Array<Record<string, unknown>>;
        const aiQuestions: Question[] = [];
        for (let i = 0; i < arr.length && aiQuestions.length < targetCount; i++) {
          const obj = arr[i];
          const choices: Choice[] = Array.isArray(obj.choices)
            ? (obj.choices as Array<{ label?: string; text?: string }>).map((c, ci) => ({
                label: String(c.label || ["A", "B", "C", "D"][ci] || "A"),
                text: String(c.text || ""),
              }))
            : [];
          const cand = baseGeneratedQuestion(
            source,
            i,
            {
              question_type: obj.question_type === "spr" ? "spr" : "mcq",
              passage: String(obj.passage || ""),
              prompt: String(obj.prompt || ""),
              choices,
              correct_answer: String(obj.correct_answer || ""),
              accepted_answers: Array.isArray(obj.accepted_answers)
                ? (obj.accepted_answers as unknown[]).map(String)
                : [String(obj.correct_answer || "")],
              rationale: String(obj.rationale || ""),
              trap_analysis:
                obj.trap_analysis && typeof obj.trap_analysis === "object"
                  ? (obj.trap_analysis as Record<string, string>)
                  : {},
              desmos_tip: String(obj.desmos_tip || ""),
              desmos_expressions: Array.isArray(obj.desmos_expressions)
                ? (obj.desmos_expressions as unknown[]).map(String)
                : [],
              rule_tag: `${source.archetype_code}: ${source.archetype_name}`,
            },
            harder
          );
          if (validateVariantQuestion(cand).valid) {
            aiQuestions.push(cand);
          }
        }
        if (aiQuestions.length >= Math.min(3, targetCount)) {
          while (aiQuestions.length < targetCount && source.section === "math") {
            aiQuestions.push(generateParametricMathOne(source, aiQuestions.length, harder));
          }
          if (aiQuestions.length >= targetCount) {
            return { questions: aiQuestions.slice(0, targetCount), mode: "byok_ai" };
          }
        }
      }
    } catch {
      // Fall through cleanly to parametric/bank offline engine
    }
  }

  // Path B: Math zero-key parametric generator
  if (source.section === "math") {
    const out: Question[] = [];
    for (let i = 0; i < targetCount; i++) {
      out.push(generateParametricMathOne(source, i, harder));
    }
    return { questions: out, mode: "parametric_math" };
  }

  // Path C: R&W zero-key: match same archetype from active 2,600+ bank first, then fill with templates
  const pool = (opts?.allQuestions || []).filter(
    (q) =>
      q.id !== source.id &&
      q.section === "reading_writing" &&
      q.archetype_code === source.archetype_code &&
      (!harder || q.difficulty !== "Easy")
  );
  const shuffledPool = [...pool].sort(() => Math.random() - 0.5);
  const picked: Question[] = shuffledPool.slice(0, targetCount);
  let tIdx = 0;
  while (picked.length < targetCount) {
    picked.push(RW_TEMPLATES[tIdx % RW_TEMPLATES.length](source, tIdx, harder));
    tIdx += 1;
  }
  return { questions: picked, mode: "bank_plus_templates" };
}
