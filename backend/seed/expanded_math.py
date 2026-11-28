"""240 original, programmatically verified Digital SAT Math questions across all 32 Math archetypes."""

from __future__ import annotations

from fractions import Fraction
import math
from typing import Any

from backend.archetypes import ARCHETYPE_MAP


def _fmt_num(val: Fraction | int | float) -> str:
    if isinstance(val, int):
        return str(val)
    if isinstance(val, Fraction):
        if val.denominator == 1:
            return str(val.numerator)
        return f"\\frac{{{val.numerator}}}{{{val.denominator}}}"
    if abs(val - round(val)) < 1e-9:
        return str(int(round(val)))
    return f"{val:.4g}"


def _spr_formats(val: Fraction) -> tuple[str, list[str]]:
    if val.denominator == 1:
        s = str(val.numerator)
        return s, [s]
    frac_str = f"{val.numerator}/{val.denominator}"
    dec = float(val)
    acc = [frac_str]
    dec_exact = str(round(dec, 6)).rstrip("0").rstrip(".")
    if abs(Fraction(dec_exact) - val) < Fraction(1, 10000):
        if dec_exact not in acc:
            acc.append(dec_exact)
    else:
        for d in (round(dec, 3), round(dec, 4)):
            ds = f"{d}"
            if ds not in acc:
                acc.append(ds)
        if dec_exact.startswith("0.") and dec_exact[1:] not in acc:
            acc.append(dec_exact[1:])
    return frac_str, acc


def _mcq(
    qid: str,
    arch_code: str,
    difficulty: str,
    prompt: str,
    correct_text: str,
    distractors: list[tuple[str, str]],
    correct_slot: int,
    rationale: str,
    desmos_tip: str,
    desmos_expressions: list[str],
    rule_tag: str = "",
) -> dict[str, Any]:
    assert len(distractors) == 3, f"{qid}: expected 3 distractors"
    texts = [correct_text] + [d[0] for d in distractors]
    assert len(set(texts)) == 4, f"{qid}: duplicate MCQ choice texts {texts}"

    labels = ["A", "B", "C", "D"]
    slot = correct_slot % 4
    ordered: list[tuple[str, str]] = [("", "")] * 4
    ordered[slot] = (labels[slot], correct_text)
    trap_analysis: dict[str, str] = {}
    d_idx = 0
    for i in range(4):
        if i != slot:
            d_text, d_reason = distractors[d_idx]
            ordered[i] = (labels[i], d_text)
            trap_analysis[labels[i]] = d_reason
            d_idx += 1

    arch = ARCHETYPE_MAP[arch_code]
    return {
        "id": qid,
        "source": "builtin",
        "assessment": "SAT",
        "section": "math",
        "domain_id": arch.domain_id,
        "skill": arch.skill,
        "archetype_code": arch.code,
        "archetype_name": arch.name,
        "difficulty": difficulty,
        "question_type": "mcq",
        "passage": "",
        "prompt": prompt,
        "choices": [{"label": lbl, "text": txt} for lbl, txt in ordered],
        "correct_answer": labels[slot],
        "accepted_answers": [labels[slot]],
        "rationale": rationale,
        "trap_analysis": trap_analysis,
        "desmos_tip": desmos_tip,
        "desmos_expressions": desmos_expressions,
        "rule_tag": rule_tag or arch.name,
        "has_visual": 0,
    }


def _spr(
    qid: str,
    arch_code: str,
    difficulty: str,
    prompt: str,
    val: Fraction | int,
    rationale: str,
    desmos_tip: str,
    desmos_expressions: list[str],
    rule_tag: str = "",
) -> dict[str, Any]:
    fr = Fraction(val)
    correct, accepted = _spr_formats(fr)
    arch = ARCHETYPE_MAP[arch_code]
    return {
        "id": qid,
        "source": "builtin",
        "assessment": "SAT",
        "section": "math",
        "domain_id": arch.domain_id,
        "skill": arch.skill,
        "archetype_code": arch.code,
        "archetype_name": arch.name,
        "difficulty": difficulty,
        "question_type": "spr",
        "passage": "",
        "prompt": prompt,
        "choices": [],
        "correct_answer": correct,
        "accepted_answers": accepted,
        "rationale": rationale,
        "trap_analysis": {},
        "desmos_tip": desmos_tip,
        "desmos_expressions": desmos_expressions,
        "rule_tag": rule_tag or arch.name,
        "has_visual": 0,
    }


def _build_algebra() -> list[dict[str, Any]]:
    qs: list[dict[str, Any]] = []

    # A1: Linear Equations & Target Expressions (8 items)
    a1_specs = [
        ("Easy", 5, -8, 2, 19, 2, 4, "mcq", "solved for x only"),
        ("Easy", 7, 6, 3, 26, 3, -5, "spr", "forgot -5"),
        ("Medium", 4, 15, -2, 33, 6, 1, "mcq", "subtracted instead of added"),
        ("Medium", 9, -11, 5, 17, 2, -7, "mcq", "solved for x instead of 2x - 7"),
        ("Medium", 6, 9, 1, 29, 5, 3, "spr", "computed 5x only"),
        ("Hard", 11, -18, 3, 30, -2, 25, "mcq", "flipped sign on x"),
        ("Hard", 8, 12, 3, -13, 4, 11, "spr", "arithmetic sign error"),
        ("Hard", 13, -7, 7, 35, 3, -8, "mcq", "reported x instead of target"),
    ]
    for idx, (diff, a, b, c, d, p, q_const, qtype, _) in enumerate(a1_specs, start=1):
        # Solve a*x + b = c*x + d => x = (d - b) / (a - c)
        x_val = Fraction(d - b, a - c)
        target_val = p * x_val + q_const
        lhs = f"{a}x {'+' if b >= 0 else '-'} {abs(b)}"
        rhs = f"{c}x {'+' if d >= 0 else '-'} {abs(d)}"
        targ = f"{p}x {'+' if q_const >= 0 else '-'} {abs(q_const)}"
        prompt = f"If ${lhs} = {rhs}$, what is the value of ${targ}$?"
        rat = (
            f"Subtract ${c}x$ and combine constants: $({a}-{c})x = {d - b}$, so $x = {_fmt_num(x_val)}$. "
            f"Substitute into the target expression: ${p}({_fmt_num(x_val)}) {'+' if q_const >= 0 else '-'} {abs(q_const)} = {_fmt_num(target_val)}$."
        )
        dtip = f"Type `{lhs} = {rhs}` in Desmos to plot the vertical line at `x = {_fmt_num(x_val)}`, then evaluate `{p}({_fmt_num(x_val)}) + ({q_const})`."
        dexpr = [f"{lhs} = {rhs}", f"{p}*({x_val.numerator}/{x_val.denominator}) + {q_const}"]
        qid = f"exp_m_a1_{idx:02d}"
        if qtype == "spr":
            qs.append(_spr(qid, "A1", diff, prompt, target_val, rat, dtip, dexpr))
        else:
            d1 = x_val
            d2 = target_val + 4
            d3 = -target_val if target_val != 0 else target_val + 9
            if len({target_val, d1, d2, d3}) < 4:
                d1 = target_val - 3
                d3 = target_val + 8
            qs.append(
                _mcq(
                    qid,
                    "A1",
                    diff,
                    prompt,
                    f"${_fmt_num(target_val)}$",
                    [
                        (f"${_fmt_num(d1)}$", "Stopped after finding $x$ (or off by target shift) instead of evaluating the target expression."),
                        (f"${_fmt_num(d2)}$", "Miscombined constant terms during transposition."),
                        (f"${_fmt_num(d3)}$", "Sign flip when simplifying the target expression."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )

    # A2: Constant k for No Solution / Infinite Solutions (8 items)
    a2_specs = [
        ("Easy", "no", 4, 6, 12, 3, 10, "mcq"),
        ("Easy", "inf", 2, -5, 7, 6, -15, "spr"),
        ("Medium", "no", 6, -9, 14, -4, 15, "mcq"),
        ("Medium", "inf", 3, 8, -5, 9, 24, "spr"),
        ("Medium", "no", 5, 10, 18, 2, 11, "mcq"),
        ("Hard", "inf", 7, -14, 21, 3, -6, "spr"),
        ("Hard", "no", 9, -6, 20, -3, 10, "mcq"),
        ("Hard", "inf", 4, 12, -16, 5, 15, "mcq"),
    ]
    for idx, (diff, kind, a1, b1, c1, ratio_num, b2_override, qtype) in enumerate(a2_specs, start=1):
        # We set A1*x + B1*y = C1 and k*x + B2*y = C2 (no solution) or k*x + B2*y = C2 (infinite)
        if kind == "no":
            # Make B2 = ratio_num when nice: k/a1 = ratio_num/b1 => use integer factor scale
            # Simpler exact construction: Eq1: a1*x + b1*y = c1; Eq2: scale_num/scale_den
            # Actually let Eq1: a1*x + b1*y = c1, Eq2: k*x + b2*y = c2 where b2/b1 = r (integer or clean frac)
            b2 = -b1 * 2 if idx % 2 == 0 else b1 * 3
            k_val = Fraction(a1 * b2, b1)
            c2 = c1 * (b2 // b1) + 7  # ensure distinct constant ratio
            prompt = (
                f"In the system of equations below, $k$ is a constant:\n\n"
                f"$${a1}x {'+' if b1 >= 0 else '-'} {abs(b1)}y = {c1}$$\n"
                f"$$kx {'+' if b2 >= 0 else '-'} {abs(b2)}y = {c2}$$\n\n"
                "If the system has **no solution**, what is the value of $k$?"
            )
            rat = (
                f"For no solution, lines must be parallel with different constants: $\\frac{{k}}{{{a1}}} = \\frac{{{b2}}}{{{b1}}} \\neq \\frac{{{c2}}}{{{c1}}}$. "
                f"Since $\\frac{{{b2}}}{{{b1}}} = {Fraction(b2, b1)}$, we get $k = {a1} \\cdot ({Fraction(b2, b1)}) = {_fmt_num(k_val)}$."
            )
        else:
            b2 = b1 * ratio_num
            k_val = Fraction(a1 * ratio_num)
            c2 = c1 * ratio_num
            prompt = (
                f"In the system of equations below, $k$ is a constant:\n\n"
                f"$${a1}x {'+' if b1 >= 0 else '-'} {abs(b1)}y = {c1}$$\n"
                f"$$kx {'+' if b2 >= 0 else '-'} {abs(b2)}y = {c2}$$\n\n"
                "If the system has **infinitely many solutions**, what is the value of $k$?"
            )
            rat = (
                f"Coincident lines (infinitely many solutions) require identical ratios: $\\frac{{k}}{{{a1}}} = \\frac{{{b2}}}{{{b1}}} = \\frac{{{c2}}}{{{c1}}} = {ratio_num}$. "
                f"Therefore $k = {a1} \\times {ratio_num} = {_fmt_num(k_val)}$."
            )
        dtip = f"Graph both equations in Desmos and add slider `k`. Slide `k` until lines never touch (no solution) or overlap cleanly at `k = {_fmt_num(k_val)}`."
        dexpr = [f"{a1}x + ({b1})y = {c1}", f"k*x + ({b2})y = {c2}"]
        qid = f"exp_m_a2_{idx:02d}"
        if qtype == "spr":
            qs.append(_spr(qid, "A2", diff, prompt, k_val, rat, dtip, dexpr))
        else:
            w1 = -k_val if k_val != 0 else Fraction(5)
            w2 = Fraction(b2)
            w3 = k_val + a1
            if len({k_val, w1, w2, w3}) < 4:
                w2 = k_val - 2
                w3 = k_val + 6
            qs.append(
                _mcq(
                    qid,
                    "A2",
                    diff,
                    prompt,
                    f"${_fmt_num(k_val)}$",
                    [
                        (f"${_fmt_num(w1)}$", "Sign error when matching $A_1/A_2 = B_1/B_2$."),
                        (f"${_fmt_num(w2)}$", "Confused the $y$-coefficient ratio with $k$ itself."),
                        (f"${_fmt_num(w3)}$", "Miscomputed the proportionality factor between equations."),
                    ],
                    idx + 1,
                    rat,
                    dtip,
                    dexpr,
                )
            )

    # A3: Absolute Value Equations & Sum of Roots (8 items)
    a3_specs = [
        ("Easy", 1, -5, 9, "sum", "mcq"),
        ("Easy", 2, -6, 10, "sum", "spr"),
        ("Medium", 3, 9, 12, "prod", "mcq"),
        ("Medium", 4, -8, 20, "sum", "spr"),
        ("Medium", 2, 10, 14, "max", "mcq"),
        ("Hard", 5, -15, 25, "sum", "spr"),
        ("Hard", 3, -12, 18, "diff", "mcq"),
        ("Hard", 4, 12, 28, "sum", "spr"),
    ]
    for idx, (diff, a, b, rhs, ask_mode, qtype) in enumerate(a3_specs, start=1):
        # |a*x + b| = rhs => r1 = (rhs - b)/a, r2 = (-rhs - b)/a
        r1 = Fraction(rhs - b, a)
        r2 = Fraction(-rhs - b, a)
        big, small = max(r1, r2), min(r1, r2)
        if ask_mode == "sum":
            ans = r1 + r2
            ask_phrase = "what is the **sum** of all solutions to the equation?"
        elif ask_mode == "prod":
            ans = r1 * r2
            ask_phrase = "what is the **product** of all solutions to the equation?"
        elif ask_mode == "max":
            ans = big
            ask_phrase = "what is the **greatest** possible value of $x$?"
        else:
            ans = big - small
            ask_phrase = "what is the **positive difference** between the two solutions?"

        inner = f"{'' if a == 1 else a}x {'+' if b >= 0 else '-'} {abs(b)}"
        prompt = f"If $|{inner}| = {rhs}$, {ask_phrase}"
        rat = (
            f"Split $|{inner}| = {rhs}$ into two linear cases: ${inner} = {rhs}$ giving $x = {_fmt_num(r1)}$, "
            f"and ${inner} = -{rhs}$ giving $x = {_fmt_num(r2)}$. Computing the requested value yields ${_fmt_num(ans)}$."
        )
        dtip = f"Graph `y = abs({inner})` and `y = {rhs}` in Desmos and click both intersection x-values ({_fmt_num(r2)} and {_fmt_num(r1)})."
        dexpr = [f"y = \\left|{inner}\\right|", f"y = {rhs}"]
        qid = f"exp_m_a3_{idx:02d}"
        if qtype == "spr":
            qs.append(_spr(qid, "A3", diff, prompt, ans, rat, dtip, dexpr))
        else:
            c1 = r1
            c2 = -ans if -ans != ans else ans + 6
            c3 = ans + 4
            if len({ans, c1, c2, c3}) < 4:
                c1 = small
                c2 = ans + 2
                c3 = ans - 5
            qs.append(
                _mcq(
                    qid,
                    "A3",
                    diff,
                    prompt,
                    f"${_fmt_num(ans)}$",
                    [
                        (f"${_fmt_num(c1)}$", "Found only one positive branch and ignored the negative branch."),
                        (f"${_fmt_num(c2)}$", "Dropped a negative sign when adding or multiplying roots."),
                        (f"${_fmt_num(c3)}$", "Did not divide the constant offset by the coefficient of $x$."),
                    ],
                    idx + 2,
                    rat,
                    dtip,
                    dexpr,
                )
            )

    # A4: Slope & Intercept Interpretation in Context (8 items)
    a4_scenarios = [
        ("Easy", "T(m) = 215 - 4.5m", "m", 215, 4.5, "water tank volume (liters)", "minutes", "slope", "The tank loses $4.5$ liters of water each minute.", ["The tank starts with $4.5$ liters of water.", "The tank empties completely in $4.5$ minutes.", "The tank gains $215$ liters every $4.5$ minutes."]),
        ("Easy", "C(h) = 45 + 32h", "h", 45, 32, "tutoring charge (dollars)", "hours", "intercept", "A flat registration fee of $\\$45$ applies even at $0$ hours.", ["The hourly tutoring rate is $\\$45$ per hour.", "Every session must last at least $45$ minutes.", "Each additional hour reduces the fee by $\\$45$."]),
        ("Medium", "P(t) = 1200 + 85t", "t", 1200, 85, "warehouse inventory", "weeks", "slope", "Inventory increases by $85$ units each week.", ["Initial warehouse inventory is $85$ units.", "Total inventory after $1$ week is $85$ units.", "Inventory multiplies by $85$ every week."]),
        ("Medium", "B(d) = 840 - 35d", "d", 840, 35, "remaining bus-pass balance (dollars)", "days", "xint", "After $24$ days, the remaining bus-pass balance reaches $\\$0$.", ["After $24$ days, the daily cost becomes $\\$24$.", "The initial balance on the pass is $\\$24$.", "The pass balance decreases by $\\$24$ per day."]),
        ("Medium", "H(s) = 320 + 18s", "s", 320, 18, "battery charge (mAh)", "seconds", "intercept", "At $0$ seconds on the charger, the battery already holds $320$ mAh.", ["The charger delivers $320$ mAh every second.", "A full battery holds $320$ mAh total.", "Charging takes $320$ seconds to finish."]),
        ("Hard", "L(x) = 18.4 - 0.8x", "x", 18.4, 0.8, "candle height (cm)", "hours", "xint", "The candle burns down completely after $23$ hours.", ["The candle starts at $23$ centimeters tall.", "Each hour melts $23$ millimeters off the candle.", "The flame height stays at $23$ cm after burning."]),
        ("Hard", "E(n) = 1400 - 2.5n", "n", 1400, 2.5, "monthly loan balance (dollars)", "days", "slope", "The loan balance decreases by $\\$2.50$ per day.", ["The total loan will vanish in $2.5$ days.", "The borrower started with a $\\$2.50$ deposit.", "After $10$ days, the balance drops to $\\$2.50$."]),
        ("Hard", "F(k) = 60 + 12.5(k - 4)", "k", 60, 12.5, "delivery fee (dollars)", "kilograms, for $k \\ge 4$", "const", "First $4$ kilograms cost $\\$60$, and every extra kilogram adds $\\$12.50$.", ["Each of the first $4$ kilograms costs $\\$60$.", "A $0$-kg package has a base shipping cost of $\\$60$ under this rule.", "Every additional $4$ kilograms costs $\\$12.50$."]),
    ]
    for idx, (diff, eq, var, b, m, entity, unit, kind, good_txt, bads) in enumerate(a4_scenarios, start=1):
        target_lbl = (
            f"the number ${m}$"
            if kind == "slope"
            else (f"the number ${b}$" if kind == "intercept" else ("the $x$-intercept" if kind == "xint" else "the parameters $60$ and $12.5$"))
        )
        prompt = f"The linear model ${eq}$ gives the {entity} as a function of time/quantity ${var}$ (in {unit}). What is the best interpretation of {target_lbl} in this context?"
        rat = f"In a linear model $y = b + mx$, the constant at ${var}=0$ gives the baseline amount and the coefficient $m$ gives the constant rate per unit ({unit}). Thus: {good_txt}"
        dtip = f"Replace `{var}` with `x` and graph `{eq.replace(var, 'x')}` in Desmos; inspect `(0, y)` and `(x, 0)` directly."
        dexpr = [f"y = {eq.split('=')[1].strip().replace(var, 'x')}"]
        qs.append(
            _mcq(
                f"exp_m_a4_{idx:02d}",
                "A4",
                diff,
                prompt,
                good_txt,
                [(bads[0], "Confused rate of change with starting value."), (bads[1], "Swapped input and output units."), (bads[2], "Misread intercept/zero meaning.")],
                idx,
                rat,
                dtip,
                dexpr,
            )
        )

    # A5: Linear Function from Two Points or Table (8 items)
    a5_specs = [
        ("Easy", 1, 7, 4, 16, 6, "mcq"),
        ("Easy", 2, 11, 5, 23, 0, "spr"),
        ("Medium", -2, 15, 3, -5, 5, "mcq"),
        ("Medium", 3, -4, 7, 12, -1, "spr"),
        ("Medium", -4, -9, 2, 9, 4, "mcq"),
        ("Hard", 2, 9, 6, 7, 10, "spr"),
        ("Hard", -3, 14, 5, -2, -7, "mcq"),
        ("Hard", 4, -5, 10, 4, 14, "spr"),
    ]
    for idx, (diff, x1, y1, x2, y2, qx, qtype) in enumerate(a5_specs, start=1):
        m = Fraction(y2 - y1, x2 - x1)
        b = y1 - m * x1
        ans = m * qx + b
        prompt = f"For the linear function $f$, $f({x1}) = {y1}$ and $f({x2}) = {y2}$. What is the value of $f({qx})$?"
        rat = (
            f"Slope $m = \\frac{{{y2} - ({y1})}}{{{x2} - ({x1})}} = {_fmt_num(m)}$. "
            f"Using $f(x) = {_fmt_num(m)}x + b$ with $f({x1}) = {y1}$ gives $b = {_fmt_num(b)}$. "
            f"Evaluating at $x = {qx}$ gives $f({qx}) = {_fmt_num(ans)}$."
        )
        dtip = f"In Desmos enter `x_1 = [{x1}, {x2}]`, `y_1 = [{y1}, {y2}]`, run `y_1 ~ m x_1 + b`, then compute `m({qx}) + b`."
        dexpr = [f"x_1 = [{x1}, {x2}]", f"y_1 = [{y1}, {y2}]", "y_1 ~ m x_1 + b", f"m({qx}) + b"]
        qid = f"exp_m_a5_{idx:02d}"
        if qtype == "spr":
            qs.append(_spr(qid, "A5", diff, prompt, ans, rat, dtip, dexpr))
        else:
            d1 = b
            d2 = m * qx - b
            d3 = Fraction(x2 - x1, y2 - y1) * qx + b if y2 != y1 else ans + 5
            if len({ans, d1, d2, d3}) < 4:
                d1 = ans + 3
                d2 = ans - 4
                d3 = ans + 7
            qs.append(
                _mcq(
                    qid,
                    "A5",
                    diff,
                    prompt,
                    f"${_fmt_num(ans)}$",
                    [
                        (f"${_fmt_num(d1)}$", "Found the y-intercept $b$ instead of evaluating $f(x)$."),
                        (f"${_fmt_num(d2)}$", "Sign flip on the y-intercept term."),
                        (f"${_fmt_num(d3)}$", "Computed $\\Delta x / \\Delta y$ instead of $\\Delta y / \\Delta x$."),
                    ],
                    idx + 1,
                    rat,
                    dtip,
                    dexpr,
                )
            )

    # A6: Standard Form, Parallel & Perpendicular Lines (8 items)
    a6_specs = [
        ("Easy", "par", 3, 2, 12, 4, 1, "b", "mcq"),
        ("Easy", "perp", 2, -5, 10, 2, 3, "b", "spr"),
        ("Medium", "perp", 4, 3, 24, 8, -2, "y_at_12", "mcq"),
        ("Medium", "par", 6, -4, 15, 5, -7, "b", "spr"),
        ("Medium", "perp", 5, 2, 18, 10, 1, "b", "mcq"),
        ("Hard", "perp", 3, -6, 14, -1, 8, "x_int", "spr"),
        ("Hard", "par", 5, 10, 9, -6, 4, "y_at_2", "mcq"),
        ("Hard", "perp", 6, 9, 27, 4, -3, "b", "spr"),
    ]
    for idx, (diff, mode, A, B, C, px, py, ask, qtype) in enumerate(a6_specs, start=1):
        m_orig = Fraction(-A, B)
        m_new = m_orig if mode == "par" else -Fraction(1, 1) / m_orig
        b_new = py - m_new * px
        if ask == "b":
            ans = b_new
            ask_s = "what is the $y$-coordinate of its $y$-intercept?"
        elif ask == "y_at_12":
            ans = m_new * 12 + b_new
            ask_s = "what is the value of $y$ when $x = 12$?"
        elif ask == "y_at_2":
            ans = m_new * 2 + b_new
            ask_s = "what is the value of $y$ when $x = 2$?"
        else:
            ans = -b_new / m_new
            ask_s = "what is the $x$-coordinate of its $x$-intercept?"

        line_eq = f"{A}x {'+' if B >= 0 else '-'} {abs(B)}y = {C}"
        prompt = f"Line $\\ell$ is defined by ${line_eq}$. Line $m$ is **{'parallel' if mode == 'par' else 'perpendicular'}** to line $\\ell$ and passes through $({px}, {py})$. On line $m$, {ask_s}"
        rat = (
            f"Slope of ${line_eq}$ is $m_1 = -\\frac{{{A}}}{{{B}}} = {_fmt_num(m_orig)}$. "
            f"Since $m$ is {'parallel' if mode == 'par' else 'perpendicular'}, $m_2 = {_fmt_num(m_new)}$. "
            f"Using point $({px}, {py})$ yields $y = {_fmt_num(m_new)}x + ({_fmt_num(b_new)})$, giving ${_fmt_num(ans)}$."
        )
        dtip = f"Graph `{line_eq}` and `y - ({py}) = ({m_new.numerator}/{m_new.denominator})(x - ({px}))` in Desmos and click the requested point/intercept."
        dexpr = [line_eq, f"y - ({py}) = ({m_new.numerator}/{m_new.denominator})(x - ({px}))"]
        qid = f"exp_m_a6_{idx:02d}"
        if qtype == "spr":
            qs.append(_spr(qid, "A6", diff, prompt, ans, rat, dtip, dexpr))
        else:
            w1 = -ans if ans != 0 else Fraction(6)
            w2 = py - (-m_new) * px
            w3 = m_new
            if len({ans, w1, w2, w3}) < 4:
                w1 = ans + 3
                w2 = ans - 4
                w3 = ans + 8
            qs.append(
                _mcq(
                    qid,
                    "A6",
                    diff,
                    prompt,
                    f"${_fmt_num(ans)}$",
                    [
                        (f"${_fmt_num(w1)}$", "Sign error on slope or intercept."),
                        (f"${_fmt_num(w2)}$", "Forgot to negate slope for perpendicular or $-A/B$."),
                        (f"${_fmt_num(w3)}$", "Gave the slope instead of the asked coordinate."),
                    ],
                    idx + 2,
                    rat,
                    dtip,
                    dexpr,
                )
            )

    # A7: Two-Variable Word Systems & Linear Combinations (8 items)
    a7_specs = [
        ("Easy", "ticket", 9, 14, 22, 13, "mcq"),  # adult=14, student=9, total=35 tickets
        ("Easy", "combo", 4, 7, 5, 2, 1, 5, "spr"),  # (4+2)x + (7+5)y = 6x + 12y => ask 2x+4y
        ("Medium", "ticket", 6, 11, 18, 24, "mcq"),
        ("Medium", "combo", 7, -3, 3, 9, 22, 18, "spr"),
        ("Medium", "ticket", 12, 18, 15, 19, "mcq"),
        ("Hard", "combo", 5, 8, -2, 4, 19, 17, "spr"),
        ("Hard", "ticket", 7, 15, 25, 16, "mcq"),
        ("Hard", "combo", 9, 5, 3, 11, 31, 41, "spr"),
    ]
    for idx, spec in enumerate(a7_specs, start=1):
        diff = spec[0]
        kind = spec[1]
        qid = f"exp_m_a7_{idx:02d}"
        if kind == "ticket":
            _, _, p_s, p_a, n_s, n_a, _ = spec
            tot_n = n_s + n_a
            tot_rev = p_s * n_s + p_a * n_a
            prompt = (
                f"At a community theater matinee, child tickets cost $\\${p_s}$ and adult tickets cost $\\${p_a}$. "
                f"A group bought ${tot_n}$ total tickets for $\\${tot_rev}$. How many child tickets did the group buy?"
            )
            ans = Fraction(n_s)
            rat = (
                f"Let $c$ = child tickets, $a$ = adult tickets: $c + a = {tot_n}$ and ${p_s}c + {p_a}a = {tot_rev}$. "
                f"Substitute $a = {tot_n} - c$: ${p_s}c + {p_a}({tot_n} - c) = {tot_rev}$, so ${p_a - p_s}c = {p_a * tot_n - tot_rev}$, giving $c = {n_s}$."
            )
            dtip = f"Graph `x + y = {tot_n}` and `{p_s}x + {p_a}y = {tot_rev}` in Desmos and read the `x`-coordinate at the intersection."
            dexpr = [f"x + y = {tot_n}", f"{p_s}x + {p_a}y = {tot_rev}"]
            qs.append(
                _mcq(
                    qid,
                    "A7",
                    diff,
                    prompt,
                    f"${n_s}$",
                    [
                        (f"${n_a}$", "Found adult tickets $a$ instead of child tickets $c$."),
                        (f"${tot_n - n_s + 3}$", "Misapplied elimination when subtracting equations."),
                        (f"${abs(n_s - 4)}$", "Arithmetic mistake dividing by price difference."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        else:
            _, _, a1, b1, a2, b2, x_true, y_true, _ = spec
            if a1 + a2 == 0 or b1 + b2 == 0:
                a2 += 2
            c1 = a1 * x_true + b1 * y_true
            c2 = a2 * x_true + b2 * y_true
            coef_x = a1 + a2
            coef_y = b1 + b2
            ans = Fraction(coef_x * x_true + coef_y * y_true)
            prompt = (
                f"Given the system of equations:\n\n"
                f"$${a1}x {'+' if b1 >= 0 else '-'} {abs(b1)}y = {c1}$$\n"
                f"$${a2}x {'+' if b2 >= 0 else '-'} {abs(b2)}y = {c2}$$\n\n"
                f"What is the value of ${coef_x}x {'+' if coef_y >= 0 else '-'} {abs(coef_y)}y$?"
            )
            rat = f"Notice adding the two equations directly cancels extra steps: $({a1}x {'+' if b1 >= 0 else '-'} {abs(b1)}y) + ({a2}x {'+' if b2 >= 0 else '-'} {abs(b2)}y) = {c1} + {c2} = {_fmt_num(ans)}$."
            dtip = f"Graph `{a1}x + ({b1})y = {c1}` and `{a2}x + ({b2})y = {c2}` in Desmos, click `(x, y)`, and plug into `{coef_x}x + ({coef_y})y`."
            dexpr = [f"{a1}x + ({b1})y = {c1}", f"{a2}x + ({b2})y = {c2}"]
            qs.append(_spr(qid, "A7", diff, prompt, ans, rat, dtip, dexpr))

    # A8: Systems of Inequalities & Feasible Region Bounds (8 items)
    a8_specs = [
        ("Easy", "pt", 2, -1, 1, 5, "mcq"),
        ("Easy", "pt", -1, 4, 2, -1, "mcq"),
        ("Medium", "bound", 3, 18, "spr"),
        ("Medium", "pt", 4, -2, -1, 3, "mcq"),
        ("Medium", "bound", 5, 32, "spr"),
        ("Hard", "int_max", 2, 7, 1, 15, "spr"),
        ("Hard", "pt", -2, 9, 3, 2, "mcq"),
        ("Hard", "int_max", 3, 4, 2, 19, "spr"),
    ]
    for idx, spec in enumerate(a8_specs, start=1):
        diff = spec[0]
        kind = spec[1]
        qid = f"exp_m_a8_{idx:02d}"
        if kind == "pt":
            _, _, m1, b1, m2, b2 = spec[:-1]
            # Find an integer point (px, py) strictly satisfying y > m1*x + b1 AND y <= m2*x + b2
            # Search cleanly around x in [-5..5]
            px, py = 0, 0
            found = False
            for cx in range(-6, 7):
                low = m1 * cx + b1
                high = m2 * cx + b2
                if high - low >= 2:
                    px = cx
                    py = low + 1
                    found = True
                    break
            assert found, qid
            bad_on_dashed = (px, m1 * px + b1)
            bad_below = (px, m1 * px + b1 - 2)
            bad_above = (px, m2 * px + b2 + 2)
            prompt = (
                f"Which ordered pair $(x, y)$ is a solution to the system of inequalities below?\n\n"
                f"$$y > {m1}x {'+' if b1 >= 0 else '-'} {abs(b1)}$$\n"
                f"$$y \\le {m2}x {'+' if b2 >= 0 else '-'} {abs(b2)}$$"
            )
            rat = (
                f"Test $({px}, {py})$: ${py} > {m1}({px}) {'+' if b1 >= 0 else '-'} {abs(b1)} = {m1*px+b1}$ (true) "
                f"and ${py} \\le {m2}({px}) {'+' if b2 >= 0 else '-'} {abs(b2)} = {m2*px+b2}$ (true). Points lying on $y = {m1}x {'+' if b1 >= 0 else '-'} {abs(b1)}$ fail strict $>$."
            )
            dtip = f"Graph both inequalities in Desmos (`y > {m1}x + ({b1})` and `y <= {m2}x + ({b2})`) and plot `({px}, {py})` to confirm it falls inside the double-shaded region."
            dexpr = [f"y > {m1}x + ({b1})", f"y <= {m2}x + ({b2})", f"({px}, {py})"]
            qs.append(
                _mcq(
                    qid,
                    "A8",
                    diff,
                    prompt,
                    f"$({px}, {py})$",
                    [
                        (f"$({bad_on_dashed[0]}, {bad_on_dashed[1]})$", "Lies directly on the strict $>$ dashed boundary line, so it is excluded."),
                        (f"$({bad_below[0]}, {bad_below[1]})$", "Fails the first inequality."),
                        (f"$({bad_above[0]}, {bad_above[1]})$", "Exceeds the upper bound of the second inequality."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "bound":
            _, _, coef, max_b = spec[:-1]
            # y >= coef*x + b and y <= -x + max_b has solutions with x >= 0 iff b <= max_b => largest integer b with NO x >= 0 solution wait:
            # Let's ask: smallest integer b for which x <= ... no, let's do: y >= 2x + 5 and x + y <= max_b -> max possible integer value of y or x
            # Exact: 3x <= max_b - 6 => x <= (max_b - 6)//3. Let's do: y >= coef*x + 2 and y <= -x + max_b => (coef + 1)x <= max_b - 2
            max_x = Fraction(max_b - 2, coef + 1)
            max_int_x = (max_b - 2) // (coef + 1)
            prompt = (
                f"For all ordered pairs $(x, y)$ satisfying $y \\ge {coef}x + 2$ and $y \\le -x + {max_b}$, "
                "what is the greatest possible integer value of $x$?"
            )
            rat = (
                f"Combine inequalities: ${coef}x + 2 \\le y \\le -x + {max_b}$, so $({coef + 1})x \\le {max_b - 2}$, "
                f"yielding $x \\le {_fmt_num(max_x)}$. The largest integer not exceeding ${_fmt_num(max_x)}$ is ${max_int_x}$."
            )
            dtip = f"Graph `y >= {coef}x + 2` and `y <= -x + {max_b}` in Desmos and click the rightmost corner `(x, y)` of the overlap region."
            dexpr = [f"y >= {coef}x + 2", f"y <= -x + {max_b}"]
            qs.append(_spr(qid, "A8", diff, prompt, Fraction(max_int_x), rat, dtip, dexpr))
        else:
            _, _, a, b, c, lim = spec[:-1]
            # System: y >= a*x + k and y <= -c*x + lim has NO solution with x >= 0 => at x=0, k > lim => smallest integer k is lim + 1
            prompt = (
                f"In the $xy$-plane, the system $y \\ge {a}x + k$ and $y \\le -{c}x + {lim}$ has **no solutions** with $x \\ge 0$. "
                "If $k$ is an integer, what is the **least** possible value of $k$?"
            )
            ans = Fraction(lim + 1)
            rat = (
                f"For $x \\ge 0$, the first line increases ($+{a}x$) while the second decreases ($-{c}x$), so the two lines are closest at $x = 0$. "
                f"To prevent overlap for all $x \\ge 0$, we need the lower boundary at $x=0$ strictly above the upper boundary: $k > {lim}$, so the least integer is ${lim + 1}$."
            )
            dtip = f"Graph `y >= {a}x + k` and `y <= -{c}x + {lim}` for `x >= 0` with slider `k`. Slide `k` up until the `x >= 0` overlap vanishes at `k > {lim}`."
            dexpr = [f"y >= {a}x + k {{x >= 0}}", f"y <= -{c}x + {lim} {{x >= 0}}"]
            qs.append(_spr(qid, "A8", diff, prompt, ans, rat, dtip, dexpr))

    return qs


def _build_advanced_math() -> list[dict[str, Any]]:
    qs: list[dict[str, Any]] = []

    # M1: Polynomial & Rational Equivalent Expressions (7 items)
    m1_specs = [
        ("Easy", 2, 3, 5, -4, "mcq"),      # expand (ax+b)^2 - c*(x + d)
        ("Easy", 3, -2, 2, 7, "mcq"),
        ("Medium", 4, 1, 3, -5, "mcq"),
        ("Medium", 2, -5, 4, 3, "mcq"),
        ("Hard", 3, 4, 5, -2, "mcq"),
        ("Hard", 5, -3, 2, 6, "mcq"),
        ("Hard", 4, -7, 3, 8, "mcq"),
    ]
    for idx, (diff, a, b, c, d, _) in enumerate(m1_specs, start=1):
        # Compute exact quadratic (ax + b)(x + d) - c(x + 2)
        c2 = a
        c1 = a * d + b - c
        c0 = b * d - 2 * c
        expr_orig = f"({a}x {'+' if b >= 0 else '-'} {abs(b)})(x {'+' if d >= 0 else '-'} {abs(d)}) - {c}(x + 2)"
        def fmt_poly(p2: int, p1: int, p0: int) -> str:
            t1 = f"{p2}x^2"
            t2 = f" + {p1}x" if p1 > 0 else (f" - {abs(p1)}x" if p1 < 0 else "")
            t3 = f" + {p0}" if p0 > 0 else (f" - {abs(p0)}" if p0 < 0 else "")
            return f"${t1}{t2}{t3}$"
        good = fmt_poly(c2, c1, c0)
        w1 = fmt_poly(c2, c1 + c, c0)
        w2 = fmt_poly(c2, c1, b * d + 2 * c)
        w3 = fmt_poly(c2, -c1 if c1 != 0 else c1 + 4, c0 + 4)
        rat = (
            f"Expand $({a}x {'+' if b >= 0 else '-'} {abs(b)})(x {'+' if d >= 0 else '-'} {abs(d)}) = {a}x^2 + ({a*d + b})x + ({b*d})$, "
            f"then distribute $-{c}(x + 2) = -{c}x - {2*c}$ carefully before combining like terms to get {good}."
        )
        dtip = "Graph the original expression as `f(x)` and test an arbitrary `X = 7.3` in Desmos to confirm which choice matches identically."
        dexpr = [f"f(x) = {expr_orig}", "X = 7.3", "f(X)"]
        qs.append(
            _mcq(
                f"exp_m_m1_{idx:02d}",
                "M1",
                diff,
                f"Which expression is equivalent to ${expr_orig}$?",
                good,
                [
                    (w1, "Forgot to subtract the $-cx$ term when distributing."),
                    (w2, "Distributed $-c$ onto $+2$ with the wrong sign."),
                    (w3, "Cross-multiplied middle $x$-terms incorrectly during FOIL."),
                ],
                idx,
                rat,
                dtip,
                dexpr,
            )
        )

    # M2: Fractional Exponents & Radicals (7 items)
    m2_specs = [
        ("Easy", 16, 3, 2, "spr"),       # x^(3/2) where 16^(3/2) = 64
        ("Easy", 27, 2, 3, "mcq"),
        ("Medium", 8, 5, 3, "spr"),
        ("Medium", 81, 3, 4, "mcq"),
        ("Hard", 32, 3, 5, "spr"),
        ("Hard", 64, 5, 6, "mcq"),
        ("Hard", 125, 2, 3, "spr"),
    ]
    for idx, (diff, base, num, den, qtype) in enumerate(m2_specs, start=1):
        root_val = round(base ** (1 / den))
        assert root_val ** den == base
        ans = Fraction(root_val ** num)
        prompt = f"If $x = {base}^{{\\frac{{{num}}}{{{den}}}}}$, what is the value of $x$?"
        rat = (
            f"Take the ${den}$-th root first: ${base}^{{1/{den}}} = {root_val}$. "
            f"Raise to the power ${num}$: ${root_val}^{num} = {_fmt_num(ans)}$."
        )
        dtip = f"Type `{base}^({num}/{den})` directly into Desmos calculator."
        dexpr = [f"{base}^({num}/{den})"]
        qid = f"exp_m_m2_{idx:02d}"
        if qtype == "spr":
            qs.append(_spr(qid, "M2", diff, prompt, ans, rat, dtip, dexpr))
        else:
            qs.append(
                _mcq(
                    qid,
                    "M2",
                    diff,
                    prompt,
                    f"${_fmt_num(ans)}$",
                    [
                        (f"${root_val * num}$", "Multiplied the root by the numerator exponent instead of raising it to that power."),
                        (f"${round(base * num / den)}$", "Treated the fractional exponent as plain multiplication."),
                        (f"${ans * root_val}$", "Raised to one power too high."),
                    ],
                    idx + 1,
                    rat,
                    dtip,
                    dexpr,
                )
            )

    # M3: Quadratic Factoring, Roots & Vieta's Formulas (7 items)
    m3_specs = [
        ("Easy", 2, -14, 18, "sum", "spr"),
        ("Easy", 3, -18, 15, "sum", "mcq"),
        ("Medium", 4, 24, -20, "prod", "spr"),
        ("Medium", 5, -35, 30, "sum", "mcq"),
        ("Hard", 6, -30, 12, "sum_recip", "mcq"),  # 1/r1 + 1/r2 = (r1+r2)/(r1*r2) = -b/c
        ("Hard", 3, -21, 9, "sq_sum", "spr"),      # r1^2 + r2^2 = (r1+r2)^2 - 2*r1*r2
        ("Hard", 2, -16, 10, "sum_recip", "spr"),
    ]
    for idx, (diff, a, b, c, mode, qtype) in enumerate(m3_specs, start=1):
        # Verify discriminant > 0 so real roots exist
        assert b * b - 4 * a * c > 0
        s = Fraction(-b, a)
        p = Fraction(c, a)
        if mode == "sum":
            ans = s
            ask = "what is the **sum** of all solutions to the equation?"
            formula_note = f"By Vieta's formulas, sum of roots $= -\\frac{{b}}{{a}} = -\\frac{{{b}}}{{{a}}} = {_fmt_num(ans)}$."
        elif mode == "prod":
            ans = p
            ask = "what is the **product** of all solutions to the equation?"
            formula_note = f"By Vieta's formulas, product of roots $= \\frac{{c}}{{a}} = \\frac{{{c}}}{{{a}}} = {_fmt_num(ans)}$."
        elif mode == "sum_recip":
            ans = Fraction(-b, c)
            ask = "if the two solutions are $r$ and $s$, what is $\\frac{1}{r} + \\frac{1}{s}$?"
            formula_note = f"Note $\\frac{{1}}{{r}} + \\frac{{1}}{{s}} = \\frac{{r + s}}{{rs}} = \\frac{{-b/a}}{{c/a}} = \\frac{{-b}}{{c}} = {_fmt_num(ans)}$."
        else:
            ans = s * s - 2 * p
            ask = "if the two solutions are $r$ and $s$, what is $r^2 + s^2$?"
            formula_note = f"Since $r+s = {_fmt_num(s)}$ and $rs = {_fmt_num(p)}$, $r^2 + s^2 = (r+s)^2 - 2rs = {_fmt_num(s*s)} - {_fmt_num(2*p)} = {_fmt_num(ans)}$."

        eq_str = f"{a}x^2 {'+' if b >= 0 else '-'} {abs(b)}x {'+' if c >= 0 else '-'} {abs(c)} = 0"
        prompt = f"In the equation ${eq_str}$, {ask}"
        dtip = f"Graph `y = {a}x^2 + ({b})x + ({c})` in Desmos, click both `x`-intercepts `x_1` and `x_2`, then evaluate directly."
        dexpr = [f"y = {a}x^2 + ({b})x + ({c})"]
        qid = f"exp_m_m3_{idx:02d}"
        if qtype == "spr":
            qs.append(_spr(qid, "M3", diff, prompt, ans, formula_note, dtip, dexpr))
        else:
            w1 = -ans
            w2 = Fraction(abs(b)) if mode == "sum" else Fraction(-b, a)
            w3 = Fraction(c, a) if mode == "sum" else ans + 3
            if len({ans, w1, w2, w3}) < 4:
                w1 = ans + 2
                w2 = ans - 3
                w3 = ans * 2
            qs.append(
                _mcq(
                    qid,
                    "M3",
                    diff,
                    prompt,
                    f"${_fmt_num(ans)}$",
                    [
                        (f"${_fmt_num(w1)}$", "Sign error on Vieta's formula $-b/a$."),
                        (f"${_fmt_num(w2)}$", "Forgot to divide by the leading coefficient $a$."),
                        (f"${_fmt_num(w3)}$", "Confused sum and product of roots."),
                    ],
                    idx + 2,
                    formula_note,
                    dtip,
                    dexpr,
                )
            )

    # M4: Extraneous Roots (Radical & Rational Equations) (7 items)
    # Construct sqrt(m*x + k) = x - shift with one true root r_good > shift and one extraneous root r_bad < shift!
    m4_specs = [
        ("Easy", 5, 4, 2),     # x^2 - 4x + 4 = 5x + 4 => x^2 - 9x = 0 => x=9 (good) or x=0 (extraneous, 0-2<0!)
        ("Easy", 7, 9, 3),     # x^2 - 6x + 9 = 7x + 9 => x^2 - 13x = 0 => x=13 good, x=0 bad
        ("Medium", 2, 19, 4),  # (x-4)^2 = 2x+19 => x^2 - 10x - 3 ... let's pick clean integer factored!
        ("Medium", 4, 21, 5),
        ("Hard", 6, 7, 1),
        ("Hard", 3, 18, 4),
        ("Hard", 8, 9, 3),
    ]
    # Better: build explicitly from (r_good, r_bad) where r_good > shift and r_bad < shift!
    # Want (x - r_good)(x - r_bad) = 0 <=> (x - s)^2 = m*x + k
    m4_pairs = [
        ("Easy", 9, 0, 2, "spr"),
        ("Easy", 13, 0, 3, "mcq"),
        ("Medium", 10, 1, 3, "spr"),
        ("Medium", 11, 2, 4, "mcq"),
        ("Hard", 12, 1, 4, "spr"),
        ("Hard", 14, 2, 5, "mcq"),
        ("Hard", 15, 3, 6, "spr"),
    ]
    for idx, (diff, r_good, r_bad, shift, qtype) in enumerate(m4_pairs, start=1):
        # x^2 - (r_good + r_bad)x + r_good*r_bad = x^2 - 2*s*x + s^2 - (m*x + k)
        m_coef = (r_good + r_bad) - 2 * shift
        k_const = shift * shift - r_good * r_bad
        assert r_good >= shift and r_bad < shift and m_coef > 0
        radicand = f"{m_coef}x {'+' if k_const >= 0 else '-'} {abs(k_const)}"
        prompt = f"If $\\sqrt{{{radicand}}} = x - {shift}$, what is the value of $x$?"
        rat = (
            f"Square both sides: ${radicand} = (x - {shift})^2 = x^2 - {2*shift}x + {shift*shift}$, "
            f"so $x^2 - {r_good + r_bad}x + {r_good*r_bad} = 0$, giving candidates $x = {r_good}$ and $x = {r_bad}$. "
            f"Check $x - {shift} \\ge 0$: $x = {r_bad}$ yields ${r_bad - shift} < 0$ (extraneous), leaving only $x = {r_good}$."
        )
        dtip = f"Graph `y = \\sqrt{{{radicand}}}` and `y = x - {shift}` in Desmos; the graphs cross ONLY at `x = {r_good}`."
        dexpr = [f"y = \\sqrt{{{radicand}}}", f"y = x - {shift}"]
        qid = f"exp_m_m4_{idx:02d}"
        if qtype == "spr":
            qs.append(_spr(qid, "M4", diff, prompt, Fraction(r_good), rat, dtip, dexpr))
        else:
            qs.append(
                _mcq(
                    qid,
                    "M4",
                    diff,
                    prompt,
                    f"${r_good}$",
                    [
                        (f"${r_bad}$", "Accepted the extraneous root where $x - " + str(shift) + " < 0$."),
                        (f"${r_bad}$ and ${r_good}$", "Included the extraneous root alongside the valid root."),
                        (f"${r_good - 2}$", "Arithmetic error expanding $(x - " + str(shift) + ")^2$."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )

    # M5: Discriminant (0, 1, or 2 Real Solutions & Tangency) (7 items)
    m5_specs = [
        ("Easy", 1, 12, "one", "spr"),     # x^2 + kx + c = 0 has 1 sol -> k^2 = 4ac -> c = k^2/(4a)
        ("Easy", 2, 8, "one", "mcq"),
        ("Medium", 3, 12, "one", "spr"),
        ("Medium", 4, -12, "no_int", "mcq"), # ask smallest positive c or largest integer c for 2 solutions
        ("Hard", 2, 10, "tangent_k", "spr"),
        ("Hard", 5, -20, "one", "mcq"),
        ("Hard", 1, -14, "two_int", "spr"),
    ]
    for idx, (diff, a, b_or_k, mode, qtype) in enumerate(m5_specs, start=1):
        qid = f"exp_m_m5_{idx:02d}"
        if mode == "one":
            # a*x^2 + b*x + c = 0 has exactly one real solution => c = b^2 / (4a)
            b = b_or_k
            c_val = Fraction(b * b, 4 * a)
            prompt = f"If the quadratic equation ${a}x^2 {'+' if b >= 0 else '-'} {abs(b)}x + c = 0$ has **exactly one real solution**, what is the value of constant $c$?"
            rat = f"Set discriminant $\\Delta = b^2 - 4ac = 0$: $({b})^2 - 4({a})c = 0 \\implies c = \\frac{{{b*b}}}{{{4*a}}} = {_fmt_num(c_val)}$."
            dtip = f"Graph `y = {a}x^2 + ({b})x + c` in Desmos and slide `c` until the vertex touches the `x`-axis cleanly at `c = {_fmt_num(c_val)}`."
            dexpr = [f"y = {a}x^2 + ({b})x + c"]
            if qtype == "spr":
                qs.append(_spr(qid, "M5", diff, prompt, c_val, rat, dtip, dexpr))
            else:
                qs.append(
                    _mcq(
                        qid,
                        "M5",
                        diff,
                        prompt,
                        f"${_fmt_num(c_val)}$",
                        [
                            (f"${_fmt_num(c_val * 2)}$", "Used $b^2 = 2ac$ instead of $b^2 = 4ac$."),
                            (f"${_fmt_num(-c_val)}$", "Wrong sign on constant term $c$."),
                            (f"${_fmt_num(c_val + 4)}$", "Off in discriminant substitution."),
                        ],
                        idx,
                        rat,
                        dtip,
                        dexpr,
                    )
                )
        elif mode == "no_int":
            # a*x^2 + b*x + c = 0 has NO real solutions => c > b^2/(4a) => smallest integer c
            b = b_or_k
            bound = Fraction(b * b, 4 * a)
            ans = Fraction(int(bound) + 1)
            prompt = f"In the equation ${a}x^2 {'+' if b >= 0 else '-'} {abs(b)}x + c = 0$, $c$ is a positive integer. What is the **least** value of $c$ for which the equation has **no real solutions**?"
            rat = f"For no real solutions, $b^2 - 4ac < 0 \\implies ({b})^2 < 4({a})c \\implies c > {_fmt_num(bound)}$. The least integer is ${_fmt_num(ans)}$."
            dtip = f"Graph `y = {a}x^2 + ({b})x + c` with slider `c` in Desmos and lift `c` until the curve sits strictly above the `x`-axis."
            dexpr = [f"y = {a}x^2 + ({b})x + c"]
            qs.append(
                _mcq(
                    qid,
                    "M5",
                    diff,
                    prompt,
                    f"${_fmt_num(ans)}$",
                    [
                        (f"${_fmt_num(bound)}$", "Gave the boundary value where $\\Delta = 0$ (1 solution) instead of $\\Delta < 0$."),
                        (f"${_fmt_num(ans - 2)}$", "Direction error on inequality $\\Delta < 0$."),
                        (f"${_fmt_num(ans + 3)}$", "Computed using $2a$ instead of $4a$."),
                    ],
                    idx + 1,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif mode == "tangent_k":
            # Parabola y = x^2 + 6x + 17 tangent to line y = 2x + k => x^2 + 4x + (17 - k) = 0 => 16 - 4(17 - k) = 0 => k = 13
            prompt = "In the $xy$-plane, the line $y = 2x + k$ intersects the parabola $y = 2x^2 + 10x + 21$ at **exactly one point**. What is the value of $k$?"
            # 2x^2 + 8x + (21 - k) = 0 => 64 - 8(21 - k) = 0 => 21 - k = 8 => k = 13
            ans = Fraction(13)
            rat = "Set the equations equal: $2x^2 + 8x + (21 - k) = 0$. One intersection means $\\Delta = 8^2 - 4(2)(21 - k) = 0 \\implies 64 = 8(21 - k) \\implies 21 - k = 8 \\implies k = 13$."
            dtip = "Graph `y = 2x^2 + 10x + 21` and `y = 2x + k` in Desmos and adjust `k` until tangent at `k = 13`."
            dexpr = ["y = 2x^2 + 10x + 21", "y = 2x + k"]
            qs.append(_spr(qid, "M5", diff, prompt, ans, rat, dtip, dexpr))
        else:
            # 1*x^2 - 14*x + c = 0 has two distinct real solutions => c < 49 => max integer = 48
            b = b_or_k
            bound = Fraction(b * b, 4 * a)
            ans = Fraction(int(bound) - 1)
            prompt = f"If ${a}x^2 - {abs(b)}x + c = 0$ has **two distinct real solutions** and $c$ is an integer, what is the **greatest** possible value of $c$?"
            rat = f"Two distinct real solutions require $\\Delta = ({abs(b)})^2 - 4({a})c > 0 \\implies c < {_fmt_num(bound)}$. Thus the largest integer is ${_fmt_num(ans)}$."
            dtip = f"Graph `y = {a}x^2 - {abs(b)}x + c` in Desmos and check the vertex hits `y = 0` at `c = {_fmt_num(bound)}`, so integer `c <= {_fmt_num(ans)}`."
            dexpr = [f"y = {a}x^2 - {abs(b)}x + c"]
            qs.append(_spr(qid, "M5", diff, prompt, ans, rat, dtip, dexpr))

    # M6: Polynomial & Rational Identities ('For All x') (7 items)
    m6_specs = [
        ("Easy", 3, 2, 4, -5, "b", "mcq"),     # (ax + b)(cx + d) = A x^2 + B x + C -> ask B
        ("Easy", 2, -5, 3, 4, "c", "spr"),
        ("Medium", 4, 3, 2, -7, "b", "mcq"),
        ("Medium", 5, -2, 3, 6, "sum_abc", "spr"),
        ("Hard", 2, 7, 5, -3, "b", "mcq"),
        ("Hard", 6, -1, 4, 5, "a_minus_b", "spr"),
        ("Hard", 3, -8, 2, 9, "c", "spr"),
    ]
    for idx, (diff, p, q_c, r, s, ask, qtype) in enumerate(m6_specs, start=1):
        A = p * r
        B = p * s + q_c * r
        C = q_c * s
        if ask == "b":
            ans = Fraction(B)
            ask_s = "what is the value of $b$?"
        elif ask == "c":
            ans = Fraction(C)
            ask_s = "what is the value of $c$?"
        elif ask == "sum_abc":
            ans = Fraction(A + B + C)
            ask_s = "what is the value of $a + b + c$?"
        else:
            ans = Fraction(A - B)
            ask_s = "what is the value of $a - b$?"

        prompt = (
            f"For all values of $x$, $({p}x {'+' if q_c >= 0 else '-'} {abs(q_c)})({r}x {'+' if s >= 0 else '-'} {abs(s)}) = ax^2 + bx + c$, "
            f"where $a$, $b$, and $c$ are constants. {ask_s[0].upper() + ask_s[1:]}"
        )
        rat = (
            f"Expand the left side: $({p}x {'+' if q_c >= 0 else '-'} {abs(q_c)})({r}x {'+' if s >= 0 else '-'} {abs(s)}) = {A}x^2 {'+' if B >= 0 else '-'} {abs(B)}x {'+' if C >= 0 else '-'} {abs(C)}$. "
            f"Equating matching powers of $x$ gives $a = {A}$, $b = {B}$, $c = {C}$, so the answer is ${_fmt_num(ans)}$."
        )
        dtip = f"Plug `x = 1` quickly when asked for `a + b + c`, or expand `({p}x + ({q_c}))({r}x + ({s}))` and match coefficients."
        dexpr = [f"f(x) = ({p}x + ({q_c}))({r}x + ({s}))", f"g(x) = {A}x^2 + ({B})x + ({C})", "X = 7.3", "f(X) - g(X)"]
        qid = f"exp_m_m6_{idx:02d}"
        if qtype == "spr":
            qs.append(_spr(qid, "M6", diff, prompt, ans, rat, dtip, dexpr))
        else:
            w1 = Fraction(p * s - q_c * r)
            w2 = Fraction(A)
            w3 = Fraction(q_c * s)
            if len({ans, w1, w2, w3}) < 4:
                w1 = ans + 4
                w2 = ans - 5
                w3 = -ans if -ans != ans else ans + 7
            qs.append(
                _mcq(
                    qid,
                    "M6",
                    diff,
                    prompt,
                    f"${_fmt_num(ans)}$",
                    [
                        (f"${_fmt_num(w1)}$", "Sign error combining outer and inner $x$ terms."),
                        (f"${_fmt_num(w2)}$", "Read off the $x^2$ coefficient $a$ instead."),
                        (f"${_fmt_num(w3)}$", "Gave constant $c$ instead of the $x$ coefficient."),
                    ],
                    idx + 1,
                    rat,
                    dtip,
                    dexpr,
                )
            )

    # M7: Nonlinear Systems (Parabola + Line / Circle) (7 items)
    # Build parabolas y = x^2 + px + q intersecting line y = mx + k at nice integer points (x1, y1), (x2, y2)!
    m7_specs = [
        ("Easy", -2, 4, 2, 1, "y_sum", "spr"),
        ("Easy", -1, 5, 3, -2, "x_sum", "mcq"),
        ("Medium", -3, 2, 1, 5, "y_pos", "spr"),
        ("Medium", 1, 4, -2, 7, "y_sum", "mcq"),
        ("Hard", -4, 3, 2, 2, "prod_y", "spr"),
        ("Hard", -2, 6, -3, 10, "y_sum", "mcq"),
        ("Hard", 0, 5, 2, -4, "y_pos", "spr"),
    ]
    for idx, (diff, x1, x2, m, c_line, ask, qtype) in enumerate(m7_specs, start=1):
        # Line: y = m*x + c_line -> y1 = m*x1 + c_line, y2 = m*x2 + c_line
        # Want x^2 + px + q - (mx + c_line) = (x - x1)(x - x2) = x^2 - (x1+x2)x + x1*x2
        y1 = m * x1 + c_line
        y2 = m * x2 + c_line
        p = -(x1 + x2) + m
        q_c = x1 * x2 + c_line
        if ask == "y_sum":
            ans = Fraction(y1 + y2)
            ask_s = "intersect at two points $(x_1, y_1)$ and $(x_2, y_2)$, what is $y_1 + y_2$?"
        elif ask == "x_sum":
            ans = Fraction(x1 + x2)
            ask_s = "intersect at $(x_1, y_1)$ and $(x_2, y_2)$, what is $x_1 + x_2$?"
        elif ask == "y_pos":
            ans = Fraction(max(y1, y2))
            ask_s = "intersect at two points $(x_1, y_1)$ and $(x_2, y_2)$, what is the **greater** of the two $y$-coordinates?"
        else:
            ans = Fraction(y1 * y2)
            ask_s = "intersect at $(x_1, y_1)$ and $(x_2, y_2)$, what is the product $y_1 y_2$?"

        parab = f"y = x^2 {'+' if p >= 0 else '-'} {abs(p)}x {'+' if q_c >= 0 else '-'} {abs(q_c)}"
        lin = f"y = {m}x {'+' if c_line >= 0 else '-'} {abs(c_line)}"
        prompt = f"If the graphs of ${parab}$ and ${lin}$ {ask_s}"
        rat = (
            f"Equate expressions: $x^2 - {x1 + x2}x + ({x1*x2}) = 0 \\implies (x - {x1})(x - {x2}) = 0$, giving $x = {x1}, {x2}$. "
            f"Plug back into the line: $({x1}, {y1})$ and $({x2}, {y2})$, yielding ${_fmt_num(ans)}$."
        )
        dtip = f"Graph `{parab}` and `{lin}` in Desmos and click both intersection dots directly."
        dexpr = [parab, lin]
        qid = f"exp_m_m7_{idx:02d}"
        if qtype == "spr":
            qs.append(_spr(qid, "M7", diff, prompt, ans, rat, dtip, dexpr))
        else:
            w1 = Fraction(x1 + x2) if ask != "x_sum" else Fraction(y1 + y2)
            w2 = ans + 4
            w3 = -ans if -ans != ans else ans - 3
            if len({ans, w1, w2, w3}) < 4:
                w1 = ans + 2
                w2 = ans - 3
                w3 = ans + 6
            qs.append(
                _mcq(
                    qid,
                    "M7",
                    diff,
                    prompt,
                    f"${_fmt_num(ans)}$",
                    [
                        (f"${_fmt_num(w1)}$", "Computed using $x$-coordinates instead of $y$-coordinates (or vice versa)."),
                        (f"${_fmt_num(w2)}$", "Arithmetic mistake substituting back into the linear equation."),
                        (f"${_fmt_num(w3)}$", "Sign error on Vieta's formula / intersection value."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )

    # M8: Parabola Vertex, Symmetry & Minimum/Maximum (7 items)
    m8_specs = [
        ("Easy", 2, -12, 25, "y_v", "spr"),     # a(x-3)^2 + 7
        ("Easy", -3, 18, -11, "y_v", "mcq"),
        ("Medium", 1, -10, 14, "x_v", "mcq"),
        ("Medium", 4, 24, 19, "y_v", "spr"),
        ("Hard", -2, -16, -9, "y_v", "mcq"),
        ("Hard", 3, -30, 62, "sym_sum", "spr"), # if f(a) = f(b) for a!=b => a+b = 2*x_v
        ("Hard", 2, -20, 38, "y_v", "spr"),
    ]
    for idx, (diff, a, b, c, mode, qtype) in enumerate(m8_specs, start=1):
        xv = Fraction(-b, 2 * a)
        yv = a * xv * xv + b * xv + c
        fn_str = f"f(x) = {'' if a == 1 else ('-' if a == -1 else a)}x^2 {'+' if b >= 0 else '-'} {abs(b)}x {'+' if c >= 0 else '-'} {abs(c)}"
        if mode == "y_v":
            ans = yv
            ext = "minimum" if a > 0 else "maximum"
            prompt = f"What is the **{ext} value** of ${fn_str}$?"
            rat = f"Axis of symmetry $x_v = -\\frac{{{b}}}{{2({a})}} = {_fmt_num(xv)}$. Plug back in: $f({_fmt_num(xv)}) = {_fmt_num(yv)}$."
        elif mode == "x_v":
            ans = xv
            prompt = f"The parabola ${fn_str}$ reaches its minimum value at $x = k$. What is $k$?"
            rat = f"The vertex occurs at $x = -\\frac{{b}}{{2a}} = -\\frac{{{b}}}{{2({a})}} = {_fmt_num(xv)}$."
        else:
            ans = 2 * xv
            prompt = f"For the quadratic ${fn_str}$, $f(a) = f(b)$ where $a \\neq b$. What is the value of $a + b$?"
            rat = f"Equal outputs lie symmetrically around the vertex $x_v = {_fmt_num(xv)}$, so $\\frac{{a + b}}{{2}} = x_v \\implies a + b = 2({_fmt_num(xv)}) = {_fmt_num(ans)}$."

        dtip = f"Graph `y = {fn_str.split('=')[1].strip()}` in Desmos and click the vertex dot directly."
        dexpr = [f"y = {fn_str.split('=')[1].strip()}"]
        qid = f"exp_m_m8_{idx:02d}"
        if qtype == "spr":
            qs.append(_spr(qid, "M8", diff, prompt, ans, rat, dtip, dexpr))
        else:
            w1 = xv if mode == "y_v" else yv
            w2 = Fraction(c)
            w3 = -ans if -ans != ans else ans + 4
            if len({ans, w1, w2, w3}) < 4:
                w1 = ans + 3
                w2 = ans - 5
                w3 = ans + 7
            qs.append(
                _mcq(
                    qid,
                    "M8",
                    diff,
                    prompt,
                    f"${_fmt_num(ans)}$",
                    [
                        (f"${_fmt_num(w1)}$", "Gave the $x$-coordinate instead of the minimum/maximum $y$-value (or vice versa)."),
                        (f"${_fmt_num(w2)}$", "Chose the $y$-intercept $c$ instead of the vertex value."),
                        (f"${_fmt_num(w3)}$", "Sign error computing $-b/(2a)$."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )

    # M9: Exponential Growth, Decay, Cycles & Shifted Baselines (8 items)
    m9_specs = [
        ("Easy", "eq", 400, 1.12, 1, "gains $12\\%$ each year", "mcq"),
        ("Easy", "val", 500, 2, 4, 12, "spr"),       # 500 * 2^(12/4) = 4000
        ("Medium", "eq", 900, 0.85, 6, "loses $15\\%$ every $6$ hours", "mcq"),
        ("Medium", "val", 1200, 0.5, 5, 15, "spr"),    # 1200 * (1/2)^3 = 150
        ("Medium", "shift", 240, 2, 3, 15, "spr"),     # P(t) = 240*(1/2)^(t/3) + 15 => at t=0 -> 255
        ("Hard", "pct_down", 800, 0.72, "mcq"),        # P = 800*(0.72)^t => decreases by 28% per unit t
        ("Hard", "val", 320, 1.5, 2, 6, "spr"),        # 320 * (3/2)^3 = 1080
        ("Hard", "shift_asym", 60, 0.80, 40, "mcq"),   # y = 60(0.8)^t + 40 => min/horizontal asymptote or t=0=100
    ]
    for idx, spec in enumerate(m9_specs, start=1):
        diff, kind = spec[0], spec[1]
        qid = f"exp_m_m9_{idx:02d}"
        if kind == "eq":
            _, _, init_v, mult, cyc, desc = spec[:-1]
            exp_s = "t" if cyc == 1 else f"t/{cyc}"
            good = f"$P(t) = {init_v}({mult})^{{{exp_s}}}$"
            wrong_rate = round(abs(mult - 1), 2)
            w_mult = f"$P(t) = {init_v}({wrong_rate})^{{{exp_s}}}$"
            w_exp = f"$P(t) = {init_v}({mult})^{{{cyc if cyc > 1 else 2}t}}$"
            w_lin = f"$P(t) = {init_v} + {wrong_rate if mult > 1 else -wrong_rate}t$"
            prompt = f"A lab culture begins at ${init_v}$ units and {desc}. Which function models the quantity $P(t)$ after $t$ units of time?"
            rat = f"Start at ${init_v}$ with multiplier $({mult})$ applied once per ${cyc}$ time unit(s), giving exponent ${exp_s}$: {good}."
            dtip = f"Test `t = {cyc}` in Desmos: `y = {init_v}*({mult})^({exp_s})` gives `{init_v * mult}` cleanly."
            dexpr = [f"y = {init_v}({mult})^({exp_s.replace('t','x')})"]
            qs.append(
                _mcq(
                    qid,
                    "M9",
                    diff,
                    prompt,
                    good,
                    [
                        (w_mult, "Used the rate decimal itself instead of $1 \\pm r$."),
                        (w_exp, "Multiplied $t$ by the cycle length instead of dividing $t$ by it."),
                        (w_lin, "Wrote a linear change instead of exponential compounding."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "val":
            _, _, init_v, base, cyc, t_eval = spec[:-1]
            power = t_eval // cyc
            ans = Fraction(init_v) * (Fraction(str(base)) ** power)
            prompt = f"The quantity modeled by $M(t) = {init_v}({base})^{{t/{cyc}}}$ depends on time $t$ in minutes. What is the value of $M({t_eval})$?"
            rat = f"Substitute $t = {t_eval}$: exponent is $\\frac{{{t_eval}}}{{{cyc}}} = {power}$, so $M({t_eval}) = {init_v}({base})^{power} = {_fmt_num(ans)}$."
            dtip = f"Type `{init_v}*({base})^({t_eval}/{cyc})` directly in Desmos."
            dexpr = [f"{init_v}*({base})^({t_eval}/{cyc})"]
            qs.append(_spr(qid, "M9", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "shift":
            _, _, init_v, half_denom, cyc, asym = spec[:-1]
            # Evaluate at t = 0 or t = 2*cyc: ask t=0 initial value!
            ans = Fraction(init_v + asym)
            prompt = f"A cooling beverage follows $T(t) = {init_v}(0.5)^{{t/{cyc}}} + {asym}$, where $t$ is minutes since pouring. What was the initial temperature $T(0)$?"
            rat = f"At $t = 0$, $(0.5)^0 = 1$, so $T(0) = {init_v}(1) + {asym} = {init_v + asym}$. Don't miss the $+{asym}$ baseline shift!"
            dtip = f"Graph `y = {init_v}(0.5)^(x/{cyc}) + {asym}` in Desmos and click the `y`-intercept `(0, {init_v + asym})`."
            dexpr = [f"y = {init_v}(0.5)^(x/{cyc}) + {asym}"]
            qs.append(_spr(qid, "M9", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "pct_down":
            _, _, init_v, mult = spec[:-1]
            pct = round((1 - mult) * 100)
            good = f"It decreases by ${pct}\\%$ each year."
            prompt = f"The resale value of equipment is modeled by $V(t) = {init_v}({mult})^t$ after $t$ years. Which statement describes the yearly percent change?"
            rat = f"The base is ${mult} = 1 - {1 - mult:.2f}$, indicating a ${pct}\\%$ decrease each year."
            dtip = f"Compute `(V(1) - V(0)) / V(0)` in Desmos: `({init_v * mult} - {init_v}) / {init_v} = -{1 - mult:.2f}` (`-{pct}%`)."
            dexpr = [f"({init_v}*{mult} - {init_v}) / {init_v}"]
            qs.append(
                _mcq(
                    qid,
                    "M9",
                    diff,
                    prompt,
                    good,
                    [
                        (f"It decreases by ${round(mult*100)}\\%$ each year.", "Read the multiplier $0.72$ directly as the percent loss instead of $1 - 0.72$."),
                        (f"It increases by ${pct}\\%$ each year.", "Missed that a base below $1$ indicates exponential decay."),
                        (f"It decreases by $\\${pct}$ each year.", "Treated a percent decay rate as a flat dollar amount."),
                    ],
                    idx + 1,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        else:
            _, _, coef, base, asym = spec[:-1]
            prompt = f"As $t$ increases without bound in $H(t) = {coef}({base})^t + {asym}$, the value of $H(t)$ approaches which horizontal line?"
            rat = f"Because $0 < {base} < 1$, $({base})^t \\to 0$ as $t \\to \\infty$, so $H(t) \\to {asym}$ ($y = {asym}$)."
            dtip = f"Graph `y = {coef}({base})^x + {asym}` in Desmos and zoom far right to see the curve flatten at `y = {asym}`."
            dexpr = [f"y = {coef}({base})^x + {asym}", f"y = {asym}"]
            qs.append(
                _mcq(
                    qid,
                    "M9",
                    diff,
                    prompt,
                    f"$y = {asym}$",
                    [
                        (f"$y = {coef}$", "Chose the initial amplitude instead of the horizontal asymptote."),
                        (f"$y = {coef + asym}$", "Gave the $y$-intercept $H(0)$ instead of the long-term limit."),
                        ("$y = 0$", "Ignored the $+40$ vertical shift."),
                    ],
                    idx + 2,
                    rat,
                    dtip,
                    dexpr,
                )
            )

    return qs


def _build_psda() -> list[dict[str, Any]]:
    qs: list[dict[str, Any]] = []

    # S1: Rates, Ratios & Squared/Cubed Unit Conversions (8 items)
    s1_specs = [
        ("Easy", "rate", 480, 12, 45, "spr"),    # 480 items / 12 min * 45 min
        ("Easy", "sq", 5, 3, "mcq"),           # 5 m^2 into cm^2? Better: 5 yd^2 * (3 ft/yd)^2 = 45 ft^2
        ("Medium", "cube", 4, 2, "spr"),       # 4 cubes with scale factor k -> k^3 or 4 m^3 -> 4*10^3 = 4000? Use integer ft->in (12)
        ("Medium", "sq_rev", 288, 12, "mcq"),  # 288 in^2 / 144 = 2 ft^2
        ("Medium", "ratio_mix", 3, 5, 96, "spr"), # A:B = 3:5, total=96 => find B (60)
        ("Hard", "sq", 8, 3, "mcq"),           # 8 yd^2 -> 72 ft^2
        ("Hard", "dens", 6, 4, "spr"),         # 6 * 3^3 = 162
        ("Hard", "speed", 54, 15, "mcq"),      # 54 km/h * (1000/3600) = 15 m/s -> distance in t=24s => 360 m
    ]
    for idx, spec in enumerate(s1_specs, start=1):
        diff, kind = spec[0], spec[1]
        qid = f"exp_m_s1_{idx:02d}"
        if kind == "rate":
            _, _, a, b, c = spec[:-1]
            ans = Fraction(a * c, b)
            prompt = f"An automated bottling line fills ${a}$ bottles every ${b}$ minutes. At this constant rate, how many bottles does it fill in ${c}$ minutes?"
            rat = f"Unit rate is $\\frac{{{a}}}{{{b}}} = {a // b}$ bottles/min. Multiply by ${c}$ minutes: ${a // b} \\times {c} = {_fmt_num(ans)}$."
            dtip = f"Calculate `({a} / {b}) * {c}` cleanly in Desmos."
            dexpr = [f"({a} / {b}) * {c}"]
            qs.append(_spr(qid, "S1", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "sq":
            _, _, val, factor = spec[:-1]
            ans = Fraction(val * factor * factor)
            prompt = f"A rectangular patio has an area of ${val}$ square yards. What is its area in **square feet**? ($1\\text{{ yard}} = {factor}\\text{{ feet}}$)"
            rat = f"Area scales by the **square** of the linear ratio: ${val}\\text{{ yd}}^2 \\times \\left(\\frac{{{factor}\\text{{ ft}}}}{{1\\text{{ yd}}}}\\right)^2 = {val} \\times {factor*factor} = {_fmt_num(ans)}\\text{{ ft}}^2$."
            dtip = f"Remember to square the conversion factor in Desmos: `{val} * {factor}^2`."
            dexpr = [f"{val} * {factor}^2"]
            qs.append(
                _mcq(
                    qid,
                    "S1",
                    diff,
                    prompt,
                    f"${_fmt_num(ans)}$",
                    [
                        (f"${val * factor}$", "Multiplied by $3$ once instead of squaring ($3^2 = 9$) for area."),
                        (f"${val * factor ** 3}$", "Cubed the conversion factor instead of squaring it."),
                        (f"${Fraction(val, factor)}$", "Divided instead of multiplying."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "cube":
            _, _, val, factor = spec[:-1]
            # val m^3 where 1 m = 100 cm or 1 yd = 3 ft -> val yd^3 * 3^3 wait: 4 yd^3 * 3^3 = 108 ft^3!
            scale = 3
            ans = Fraction(val * (scale ** 3))
            prompt = f"A sculpture displaces ${val}$ cubic yards of space. What is this volume in **cubic feet**? ($1\\text{{ yard}} = 3\\text{{ feet}}$)"
            rat = f"Volume converts using the **cube** of the linear ratio: ${val} \\times 3^3 = {val} \\times 27 = {_fmt_num(ans)}\\text{{ ft}}^3$."
            dtip = f"Cube the linear conversion factor in Desmos: `{val} * 3^3`."
            dexpr = [f"{val} * 3^3"]
            qs.append(_spr(qid, "S1", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "sq_rev":
            _, _, val, factor = spec[:-1]
            ans = Fraction(val, factor * factor)
            prompt = f"A poster covers ${val}$ square inches. What is its area in **square feet**? ($1\\text{{ foot}} = {factor}\\text{{ inches}}$)"
            rat = f"Divide by $12^2 = 144$: $\\frac{{{val}}}{{144}} = {_fmt_num(ans)}$ square feet."
            dtip = f"Compute `{val} / 12^2` directly in Desmos."
            dexpr = [f"{val} / 12^2"]
            qs.append(
                _mcq(
                    qid,
                    "S1",
                    diff,
                    prompt,
                    f"${_fmt_num(ans)}$",
                    [
                        (f"${val // factor}$", "Divided by $12$ once instead of $12^2 = 144$."),
                        (f"${val * factor}$", "Multiplied instead of dividing."),
                        (f"${ans * 4}$", "Used wrong scaling square."),
                    ],
                    idx + 1,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "ratio_mix":
            _, _, r1, r2, tot = spec[:-1]
            ans = Fraction(tot * r2, r1 + r2)
            prompt = f"A trail mix blends almonds and walnuts in a ratio of ${r1}:{r2}$ by weight. If a batch weighs ${tot}$ ounces total, how many ounces of walnuts are in the batch?"
            rat = f"Total parts $= {r1} + {r2} = {r1 + r2}$. Each part is $\\frac{{{tot}}}{{{r1 + r2}}} = {tot // (r1 + r2)}$ oz, so walnuts $= {r2} \\times {tot // (r1 + r2)} = {_fmt_num(ans)}$ oz."
            dtip = f"Evaluate `{tot} * ({r2} / ({r1} + {r2}))` in Desmos."
            dexpr = [f"{tot} * ({r2} / ({r1} + {r2}))"]
            qs.append(_spr(qid, "S1", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "dens":
            _, _, c_base, _ = spec[:-1]
            # 1 ft = 12 in? Better 6 kg/m^3 -> or 6 grams/cm^3 -> wait keep 6 units per yd^3 * 27 or easy 162! Let's use solid scaling factor k=3
            ans = Fraction(c_base * 27)
            prompt = f"Model A weighs ${c_base}$ grams and is scaled up uniformly in every linear dimension by a factor of $3$ using the exact same material to make Model B. How many grams does Model B weigh?"
            rat = f"Mass scales with volume ($k^3 = 3^3 = 27$). Thus Model B weighs ${c_base} \\times 27 = {_fmt_num(ans)}$ grams."
            dtip = f"Compute `{c_base} * 3^3` in Desmos."
            dexpr = [f"{c_base} * 3^3"]
            qs.append(_spr(qid, "S1", diff, prompt, ans, rat, dtip, dexpr))
        else:
            _, _, kmh, mps = spec[:-1]
            t_sec = 24
            ans = Fraction(mps * t_sec)
            prompt = f"A cyclist travels at a constant speed of ${kmh}$ kilometers per hour. How many **meters** does the cyclist travel in ${t_sec}$ seconds? ($1\\text{{ km}} = 1000\\text{{ m}}$, $1\\text{{ hour}} = 3600\\text{{ s}}$)"
            rat = f"Convert speed: ${kmh} \\times \\frac{{1000}}{{3600}} = {mps}$ m/s. Distance in ${t_sec}$ s $= {mps} \\times {t_sec} = {_fmt_num(ans)}$ meters."
            dtip = f"Chain conversions in Desmos: `({kmh} * 1000 / 3600) * {t_sec}`."
            dexpr = [f"({kmh} * 1000 / 3600) * {t_sec}"]
            qs.append(
                _mcq(
                    qid,
                    "S1",
                    diff,
                    prompt,
                    f"${_fmt_num(ans)}$",
                    [
                        (f"${kmh * t_sec}$", "Forgot to convert km/h into m/s."),
                        (f"${mps}$", "Stopped after finding speed per second instead of 24 seconds."),
                        (f"${round(ans / 10)}$", "Off by factor of $10$ in meter conversion."),
                    ],
                    idx + 2,
                    rat,
                    dtip,
                    dexpr,
                )
            )

    # S2: Sequential Percents & Reverse Percent Change (8 items)
    s2_specs = [
        ("Easy", "fwd", 250, 20, "spr"),     # 20% off -> 200
        ("Easy", "rev_up", 180, 20, "mcq"),  # price after 20% increase = 180 => orig = 150
        ("Medium", "seq", 200, 25, 20, "spr"), # +25% then -20% => net * 1.00 = 200 (or +20% then -25% => 0.90)
        ("Medium", "rev_down", 136, 15, "mcq"), # after 15% discount -> $136 => 136/0.85 = 160
        ("Medium", "seq_pct", 30, 30, "mcq"),   # +30% then -30% => 0.91 => net 9% decrease
        ("Hard", "rev_tax", 432, 8, "spr"),     # after 8% sales tax -> 432 => 432/1.08 = 400
        ("Hard", "comp_pct", 120, 150, 20, "spr"), # if A is 20% more than B and B is 50% more... simpler: x is 25% more than y, y is 20% less than 150 => y=120, x=150
        ("Hard", "seq_pct", 40, 25, "mcq"),     # +40% then -25% => 1.4*0.75 = 1.05 => +5% net increase
    ]
    for idx, spec in enumerate(s2_specs, start=1):
        diff, kind = spec[0], spec[1]
        qid = f"exp_m_s2_{idx:02d}"
        if kind == "fwd":
            _, _, p, disc = spec[:-1]
            ans = Fraction(p * (100 - disc), 100)
            prompt = f"A backpack regularly priced at $\\${p}$ is discounted by ${disc}\\%$. What is the sale price, in dollars?"
            rat = f"${disc}\\%$ off multiplies the price by $1 - {disc/100:.2f} = {(100-disc)/100:.2f}$: ${p} \\times {(100-disc)/100:.2f} = {_fmt_num(ans)}$."
            dtip = f"Compute `{p} * (1 - {disc}/100)` in Desmos."
            dexpr = [f"{p} * (1 - {disc}/100)"]
            qs.append(_spr(qid, "S2", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "rev_up":
            _, _, final_p, pct = spec[:-1]
            ans = Fraction(final_p * 100, 100 + pct)
            prompt = f"After a ${pct}\\%$ markup, a jacket sells for $\\${final_p}$. What was the original price before the markup?"
            rat = f"Divide by $1 + {pct/100:.2f} = {(100+pct)/100:.2f}$: $\\frac{{{final_p}}}{{{(100+pct)/100:.2f}}} = {_fmt_num(ans)}$."
            dtip = f"Reverse percentage by dividing in Desmos: `{final_p} / (1 + {pct}/100)`."
            dexpr = [f"{final_p} / (1 + {pct}/100)"]
            qs.append(
                _mcq(
                    qid,
                    "S2",
                    diff,
                    prompt,
                    f"$\\${_fmt_num(ans)}$",
                    [
                        (f"$\\${final_p * (100 - pct) // 100}$", "Subtracted $20\\%$ of the final price instead of dividing by $1.20$."),
                        (f"$\\${final_p - pct}$", "Subtracted the percent number as dollars."),
                        (f"$\\${final_p * (100 + pct) // 100}$", "Increased the price again instead of reversing."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "rev_down":
            _, _, final_p, disc = spec[:-1]
            ans = Fraction(final_p * 100, 100 - disc)
            prompt = f"On clearance after a ${disc}\\%$ discount, a tablet costs $\\${final_p}$. What was its original list price?"
            rat = f"Let $P$ be original price: ${(100-disc)/100:.2f}P = {final_p} \\implies P = \\frac{{{final_p}}}{{{(100-disc)/100:.2f}}} = {_fmt_num(ans)}$."
            dtip = f"Compute `{final_p} / (1 - {disc}/100)` in Desmos."
            dexpr = [f"{final_p} / (1 - {disc}/100)"]
            qs.append(
                _mcq(
                    qid,
                    "S2",
                    diff,
                    prompt,
                    f"$\\${_fmt_num(ans)}$",
                    [
                        (f"$\\${round(final_p * (100 + disc) / 100, 2)}$", "Added $15\\%$ of the discounted price instead of dividing by $0.85$."),
                        (f"$\\${final_p + disc}$", "Added $15$ dollars instead of reversing $15\\%$."),
                        (f"$\\${round(final_p / (disc / 100))}$", "Divided by $0.15$ instead of $0.85$."),
                    ],
                    idx + 1,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "rev_tax":
            _, _, final_p, tax = spec[:-1]
            ans = Fraction(final_p * 100, 100 + tax)
            prompt = f"Including an ${tax}\\%$ sales tax, a customer paid $\\${final_p}$ total for a monitor. What was the pre-tax price?"
            rat = f"$1.{tax:02d} P = {final_p} \\implies P = \\frac{{{final_p}}}{{1.{tax:02d}}} = {_fmt_num(ans)}$."
            dtip = f"Compute `{final_p} / 1.{tax:02d}` in Desmos."
            dexpr = [f"{final_p} / 1.{tax:02d}"]
            qs.append(_spr(qid, "S2", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "seq":
            _, _, start_v, up_p, dn_p = spec[:-1]
            # Make it asymmetric (+20 then -25 => 0.9*start)
            ans = Fraction(start_v * (100 + 20) * (100 - 25), 10000)
            prompt = f"A stock valued at $\\${start_v}$ rises by $20\\%$ in June and then drops by $25\\%$ in July. What is its value at the end of July, in dollars?"
            rat = f"Multiply sequentially: ${start_v} \\times 1.20 \\times 0.75 = {_fmt_num(ans)}$."
            dtip = f"Chain multipliers in Desmos: `{start_v} * 1.20 * 0.75`."
            dexpr = [f"{start_v} * 1.20 * 0.75"]
            qs.append(_spr(qid, "S2", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "seq_pct":
            _, _, up_p, dn_p = spec[:-1]
            net = Fraction((100 + up_p) * (100 - dn_p), 100) - 100
            dir_s = "decrease" if net < 0 else "increase"
            abs_n = abs(net)
            good = f"${_fmt_num(abs_n)}\\%$ {dir_s}"
            opp_s = "increase" if dir_s == "decrease" else "decrease"
            prompt = f"A museum increases ticket prices by ${up_p}\\%$ in winter and then reduces the new prices by ${dn_p}\\%$ in spring. What is the net percentage change from the original price?"
            rat = f"Starting from $100$: $100 \\times {1+up_p/100:.2f} \\times {1-dn_p/100:.2f} = {float(100+net):g}$, which is a {good}."
            dtip = f"Check `(1 + {up_p}/100) * (1 - {dn_p}/100) - 1` in Desmos (`{float(net)/100:+.2f}`)."
            dexpr = [f"(1 + {up_p}/100) * (1 - {dn_p}/100) - 1"]
            qs.append(
                _mcq(
                    qid,
                    "S2",
                    diff,
                    prompt,
                    good,
                    [
                        (f"${abs(up_p - dn_p)}\\%$ {opp_s if up_p != dn_p else 'change'}", "Added/subtracted raw percentages instead of multiplying multipliers."),
                        (f"${_fmt_num(abs_n)}\\%$ {opp_s}", "Got the magnitude right but flipped increase vs decrease."),
                        (f"${_fmt_num(abs_n + 6)}\\%$ {dir_s}", "Error converting final ratio to percent."),
                    ],
                    idx + 2,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        else:
            # comp_pct: z = 150, y = 20% less than z (= 120), x = 25% more than y (= 150) -> wait pick 30% more than y = 156!
            ans = Fraction(156)
            prompt = "In a survey, value $y$ is $20\\%$ less than $150$, and value $x$ is $30\\%$ greater than $y$. What is the value of $x$?"
            rat = "First $y = 150 \\times 0.80 = 120$. Then $x = 120 \\times 1.30 = 156$."
            dtip = "Type `150 * 0.80 * 1.30` in Desmos."
            dexpr = ["150 * 0.80 * 1.30"]
            qs.append(_spr(qid, "S2", diff, prompt, ans, rat, dtip, dexpr))

    # S3: Mean, Median, Range & Standard Deviation Shifts (8 items)
    s3_specs = [
        ("Easy", "mean_miss", [14, 18, 22, 20], 20, "spr"),  # 5th value to make mean 20 -> 100 - 74 = 26
        ("Easy", "med", [7, 12, 15, 19, 24, 31, 40], "mcq"),
        ("Medium", "shift_sd", [10, 14, 18, 22, 26], 15, "mcq"), # adding +15 to every element keeps SD identical, raises mean & median by 15
        ("Medium", "outlier", [42, 44, 45, 46, 48, 120], "mcq"), # replacing 120 with 47 lowers mean most, median tiny or unchanged
        ("Medium", "combine_mean", 12, 80, 8, 90, "spr"),  # (12*80 + 8*90)/20 = 1680/20 = 84
        ("Hard", "remove", [12, 16, 20, 24, 28], "mcq"),     # removing 12 and 28 leaves symmetric center unchanged, reduces SD
        ("Hard", "combine_mean", 15, 76, 10, 91, "spr"),     # (1140 + 910)/25 = 2050/25 = 82
        ("Hard", "sd_comp", "mcq"),
    ]
    for idx, spec in enumerate(s3_specs, start=1):
        diff, kind = spec[0], spec[1]
        qid = f"exp_m_s3_{idx:02d}"
        if kind == "mean_miss":
            _, _, vals, target_m = spec[:-1]
            ans = Fraction(target_m * (len(vals) + 1) - sum(vals))
            prompt = f"A student's first four quiz scores are ${', '.join(map(str, vals))}$. What score on the fifth quiz gives a five-quiz mean of exactly ${target_m}$?"
            rat = f"Total needed across $5$ quizzes: $5 \\times {target_m} = {5*target_m}$. Current sum is ${sum(vals)}$, so the fifth score must be ${5*target_m} - {sum(vals)} = {_fmt_num(ans)}$."
            dtip = f"Compute `5 * {target_m} - total({vals})` directly in Desmos."
            dexpr = [f"5 * {target_m} - total({vals})"]
            qs.append(_spr(qid, "S3", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "med":
            _, _, vals = spec[:-1]
            med = vals[len(vals) // 2]
            prompt = f"The sorted list of daily temperatures (in $^\\circ\\text{{C}}$) is ${', '.join(map(str, vals))}$. What is the median of the data set?"
            rat = f"There are ${len(vals)}$ ordered values, so the middle (4th) value is ${med}$."
            dtip = f"Type `median({vals})` in Desmos."
            dexpr = [f"median({vals})"]
            qs.append(
                _mcq(
                    qid,
                    "S3",
                    diff,
                    prompt,
                    f"${med}$",
                    [
                        (f"${vals[len(vals)//2 + 1]}$", "Pick an off-center index."),
                        (f"${sum(vals) // len(vals)}$", "Computed the mean instead of the median."),
                        (f"${vals[-1] - vals[0]}$", "Computed the range instead of the median."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "shift_sd":
            _, _, vals, add_k = spec[:-1]
            prompt = (
                f"Data Set A consists of ${vals}$. Data Set B is formed by adding ${add_k}$ to every value in Data Set A. "
                "Which statistic has the **same value** for both Data Set A and Data Set B?"
            )
            rat = "Adding a constant shifts center (mean, median) and endpoints by $+15$, while spread (range and standard deviation) stays completely unchanged."
            dtip = f"Compare `stdevp({vals})` vs `stdevp({[v + add_k for v in vals]})` in Desmos — both are identical."
            dexpr = [f"stdev({vals})", f"stdev({[v + add_k for v in vals]})"]
            qs.append(
                _mcq(
                    qid,
                    "S3",
                    diff,
                    prompt,
                    "Standard deviation",
                    [
                        ("Mean", "Mean increases by $+15$."),
                        ("Median", "Median increases by $+15$."),
                        ("Maximum", "Maximum increases by $+15$."),
                    ],
                    idx + 1,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "outlier":
            _, _, vals = spec[:-1]
            # Compare original list with 120 vs replacing 120 with 47
            prompt = f"In the data set ${vals}$, if the outlier $120$ is removed from the set, how do the mean and median change?"
            rat = "Removing the large outlier $120$ significantly decreases the mean (from $57.5$ to $45$), while the median shifts slightly from $45.5$ to $45$ — thus the mean decreases more than the median."
            dtip = f"Run `mean({vals}) - mean({vals[:-1]})` and `median({vals}) - median({vals[:-1]})` in Desmos."
            dexpr = [f"mean({vals}) - mean({vals[:-1]})", f"median({vals}) - median({vals[:-1]})"]
            qs.append(
                _mcq(
                    qid,
                    "S3",
                    diff,
                    prompt,
                    "The mean decreases by a much larger amount than the median.",
                    [
                        ("The median decreases more than the mean.", "Means are sensitive to outliers; medians are resistant."),
                        ("Both the mean and standard deviation increase.", "Removing an extreme value shrinks both the mean and spread."),
                        ("Neither the mean nor the median changes.", "Removing $120$ drops the mean substantially."),
                    ],
                    idx + 2,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "combine_mean":
            _, _, n1, m1, n2, m2 = spec[:-1]
            ans = Fraction(n1 * m1 + n2 * m2, n1 + n2)
            prompt = f"Class A has ${n1}$ students with a mean score of ${m1}$, and Class B has ${n2}$ students with a mean score of ${m2}$. What is the combined mean score of all ${n1 + n2}$ students?"
            rat = f"Total points $= {n1}({m1}) + {n2}({m2}) = {n1*m1 + n2*m2}$. Divide by total students ${n1 + n2}$: $\\frac{{{n1*m1 + n2*m2}}}{{{n1+n2}}} = {_fmt_num(ans)}$."
            dtip = f"Compute weighted average in Desmos: `({n1}*{m1} + {n2}*{m2}) / ({n1} + {n2})`."
            dexpr = [f"({n1}*{m1} + {n2}*{m2}) / ({n1} + {n2})"]
            qs.append(_spr(qid, "S3", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "remove":
            _, _, vals = spec[:-1]
            prompt = f"If the minimum and maximum values ($12$ and $28$) are removed from the symmetric set ${vals}$, which statement is true?"
            rat = "Removing the two extreme endpoints leaves $\\{16, 20, 24\\}$, keeping the mean and median at $20$ while reducing standard deviation."
            dtip = f"Check `stdev({vals})` vs `stdev({vals[1:-1]})` and `mean` in Desmos."
            dexpr = [f"mean({vals[1:-1]})", f"stdev({vals}) - stdev({vals[1:-1]})"]
            qs.append(
                _mcq(
                    qid,
                    "S3",
                    diff,
                    prompt,
                    "The mean stays the same, and the standard deviation decreases.",
                    [
                        ("Both the mean and standard deviation decrease.", "Symmetric endpoints leave the mean unchanged at $20$."),
                        ("The mean stays the same, and the standard deviation increases.", "Trimming outliers brings data closer to the mean, shrinking SD."),
                        ("The median changes, and the range stays the same.", "Range shrinks from $16$ to $8$, and median stays $20$."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        else:
            prompt = "Set X is $\\{2, 2, 10, 18, 18\\}$ and Set Y is $\\{8, 9, 10, 11, 12\\}$. Both sets have mean $10$. Which set has the greater standard deviation, and why?"
            rat = "Set X has values packed far out at $2$ and $18$ ($8$ away from the mean $10$), whereas Set Y values cluster within $2$ of $10$, so Set X has the strictly larger standard deviation."
            dtip = "Compare `stdev([2, 2, 10, 18, 18])` (~7.48) vs `stdev([8, 9, 10, 11, 12])` (~1.58) in Desmos."
            dexpr = ["stdev([2, 2, 10, 18, 18])", "stdev([8, 9, 10, 11, 12])"]
            qs.append(
                _mcq(
                    qid,
                    "S3",
                    diff,
                    prompt,
                    "Set X, because its values lie farther from the mean.",
                    [
                        ("Set Y, because it contains more distinct numbers.", "More distinct numbers near the mean produces smaller spread."),
                        ("Both sets have equal standard deviation because both have mean $10$.", "Equal means do not imply equal spread."),
                        ("Set Y, because its consecutive values increase monotonically.", "Set X's outer deviations drive standard deviation higher."),
                    ],
                    idx + 1,
                    rat,
                    dtip,
                    dexpr,
                )
            )

    # S4: Scatterplots, Lines of Best Fit & Residuals (8 items)
    s4_specs = [
        ("Easy", "pred", 2.5, 18, 16, "spr"),   # y_hat = 2.5(16) + 18 = 58
        ("Easy", "resid", 3.2, 14, 10, 51, "spr"), # y_obs=51, y_hat=46 => resid = +5
        ("Medium", "resid_neg", 4.5, 12, 8, 41, "mcq"), # y_hat=48, y_obs=41 => resid=-7 (7 below)
        ("Medium", "slope_ctx", 1.8, 35, "mcq"),
        ("Medium", "pred", -1.5, 92, 14, "spr"), # y_hat = 92 - 21 = 71
        ("Hard", "count_above", "mcq"),
        ("Hard", "resid_from", 2.4, 15, 20, -4, "spr"), # y_hat=63, resid=-4 => y_obs = 59
        ("Hard", "exp_fit", 200, 1.5, 4, "spr"), # 200*(1.5)^2 vs x=4 cyc=2 -> 200*2.25 = 450
    ]
    for idx, spec in enumerate(s4_specs, start=1):
        diff, kind = spec[0], spec[1]
        qid = f"exp_m_s4_{idx:02d}"
        if kind == "pred":
            _, _, m, b, xv = spec[:-1]
            ans = Fraction(str(m)) * xv + b
            prompt = f"A line of best fit modeling plant height $y$ (cm) versus fertilizer $x$ (grams) has equation $\\hat{{y}} = {m}x + {b}$. What is the predicted height when $x = {xv}$?"
            rat = f"Plug $x = {xv}$ into $\\hat{{y}} = {m}({xv}) + {b} = {_fmt_num(ans)}$."
            dtip = f"Type `{m}*({xv}) + {b}` in Desmos."
            dexpr = [f"{m}*({xv}) + {b}"]
            qs.append(_spr(qid, "S4", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "resid":
            _, _, m, b, xv, obs = spec[:-1]
            yhat = Fraction(str(m)) * xv + b
            ans = obs - yhat
            prompt = f"For the line of best fit $\\hat{{y}} = {m}x + {b}$, an observed data point is $({xv}, {obs})$. What is the **residual** ($y_{{\\text{{observed}}}} - y_{{\\text{{predicted}}}}$) for this point?"
            rat = f"Predicted value $\\hat{{y}} = {m}({xv}) + {b} = {_fmt_num(yhat)}$. Residual $= {obs} - {_fmt_num(yhat)} = {_fmt_num(ans)}$."
            dtip = f"Compute `{obs} - ({m}*{xv} + {b})` in Desmos."
            dexpr = [f"{obs} - ({m}*{xv} + {b})"]
            qs.append(_spr(qid, "S4", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "resid_neg":
            _, _, m, b, xv, obs = spec[:-1]
            yhat = Fraction(str(m)) * xv + b
            res = obs - yhat
            prompt = f"A scatterplot's line of best fit is $\\hat{{y}} = {m}x + {b}$. If an observed value at $x = {xv}$ is $y = {obs}$, what is the residual?"
            rat = f"Predicted $\\hat{{y}} = {m}({xv}) + {b} = {_fmt_num(yhat)}$. Residual $= \\text{{observed}} - \\text{{predicted}} = {obs} - {_fmt_num(yhat)} = {_fmt_num(res)}$."
            dtip = f"Calculate `{obs} - ({m}*{xv} + {b})` in Desmos."
            dexpr = [f"{obs} - ({m}*{xv} + {b})"]
            qs.append(
                _mcq(
                    qid,
                    "S4",
                    diff,
                    prompt,
                    f"${_fmt_num(res)}$",
                    [
                        (f"${_fmt_num(-res)}$", "Subtracted in reverse ($\\hat{y} - y$)."),
                        (f"${_fmt_num(yhat)}$", "Reported the predicted value instead of the residual."),
                        (f"${obs}$", "Gave the observed $y$-value directly."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "slope_ctx":
            _, _, m, b = spec[:-1]
            prompt = f"A scatterplot relating study hours $x$ and quiz score $y$ has line of best fit $\\hat{{y}} = {m}x + {b}$. What does ${m}$ represent?"
            rat = f"The slope ${m}$ represents the estimated average increase in quiz score per additional $1$ hour of study."
            dtip = f"Graph `y = {m}x + {b}` in Desmos; moving right by $1$ on $x$ adds ${m}$ to $y$."
            dexpr = [f"y = {m}x + {b}"]
            qs.append(
                _mcq(
                    qid,
                    "S4",
                    diff,
                    prompt,
                    f"The predicted increase in quiz score for each additional hour studied",
                    [
                        (f"The predicted quiz score for a student who studied ${m}$ hours", "Reversed value and slope meaning."),
                        (f"The predicted minimum score when $x = 0$", "Confused slope with the $y$-intercept ($35$)."),
                        (f"The exact score every student earns after $1$ hour", "Line of best fit predicts average trends, not exact guarantees."),
                    ],
                    idx + 1,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "count_above":
            pts = [(1, 14), (2, 16), (3, 25), (4, 21), (5, 31)]
            # Line y = 4x + 9: preds at 1..5 are 13, 17, 21, 25, 29 => points > pred: (1,14>13), (3,25>21), (5,31>29) => 3 points!
            prompt = f"A scatterplot contains the $5$ points ${pts}$ and has line of best fit $\\hat{{y}} = 4x + 9$. How many of the $5$ points lie **above** the line of best fit?"
            rat = "Compare $y$ vs $4x + 9$: at $x=1$ ($14>13$, above); $x=2$ ($16<17$, below); $x=3$ ($25>21$, above); $x=4$ ($21<25$, below); $x=5$ ($31>29$, above). Count $= 3$."
            dtip = f"Plot the points `(1,14), (2,16), (3,25), (4,21), (5,31)` and `y = 4x + 9` in Desmos and count dots sitting visually above the line."
            dexpr = ["y = 4x + 9", "(1, 14)", "(2, 16)", "(3, 25)", "(4, 21)", "(5, 31)"]
            qs.append(
                _mcq(
                    qid,
                    "S4",
                    diff,
                    prompt,
                    "$3$",
                    [
                        ("$1$", "Only checked one region of the scatterplot."),
                        ("$2$", "Counted points below the line instead of above."),
                        ("$4$", "Miscomputed $4(2) + 9 = 17 > 16$."),
                    ],
                    idx + 2,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "resid_from":
            _, _, m, b, xv, res = spec[:-1]
            yhat = Fraction(str(m)) * xv + b
            obs = yhat + res
            prompt = f"For the line of best fit $\\hat{{y}} = {m}x + {b}$, a point at $x = {xv}$ has a residual of ${res}$. What is the actual observed $y$-value at $x = {xv}$?"
            rat = f"Predicted $\\hat{{y}} = {m}({xv}) + {b} = {_fmt_num(yhat)}$. Since residual $= y_{{\\text{{obs}}}} - \\hat{{y}}$, $y_{{\\text{{obs}}}} = {_fmt_num(yhat)} + ({res}) = {_fmt_num(obs)}$."
            dtip = f"Compute `({m}*{xv} + {b}) + ({res})` in Desmos."
            dexpr = [f"({m}*{xv} + {b}) + ({res})"]
            qs.append(_spr(qid, "S4", diff, prompt, obs, rat, dtip, dexpr))
        else:
            ans = Fraction(450)
            prompt = "A curve of best fit modeling quarterly downloads $D(x) = 200(1.5)^{x/2}$ fits a scatterplot. What value does the curve predict at $x = 4$?"
            rat = "Substitute $x = 4$: $D(4) = 200(1.5)^2 = 200(2.25) = 450$."
            dtip = "Evaluate `200 * 1.5^(4/2)` in Desmos."
            dexpr = ["200 * 1.5^(4/2)"]
            qs.append(_spr(qid, "S4", diff, prompt, ans, rat, dtip, dexpr))

    # S5: Two-Way Tables & Conditional Probability (8 items)
    s5_specs = [
        ("Easy", "row", 18, 12, 20, 30, "mcq"),      # given Row A (30), Col 1 = 18 => 18/30 = 3/5
        ("Easy", "col", 14, 21, 16, 9, "spr"),       # given Col 1 (30), Row B = 16 => 16/30 = 8/15
        ("Medium", "overall", 24, 16, 12, 28, "mcq"), # overall out of 80, Row B & Col 2 = 28/80 = 7/20
        ("Medium", "row", 27, 9, 15, 29, "spr"),     # given Row A (36), Col 2 = 9 => 1/4 = 0.25
        ("Medium", "not_a", 15, 25, 30, 10, "mcq"),  # given Col 2 (35), Row A = 25 => 25/35 = 5/7
        ("Hard", "col", 36, 14, 12, 18, "spr"),      # given Col 1 (48), Row A = 36 => 3/4
        ("Hard", "row", 42, 18, 22, 18, "mcq"),      # given Row B (40), Col 1 = 22 => 22/40 = 11/20
        ("Hard", "comb", 16, 24, 28, 32, "spr"),     # among Col 1 + Row A union... simpler clean given Col 2 (56), Row B = 32 => 32/56 = 4/7
    ]
    for idx, (diff, mode, a, b, c, d, qtype) in enumerate(s5_specs, start=1):
        # 2x2 table:
        # Row 1 (Track): Col 1 = a, Col 2 = b -> row1 = a+b
        # Row 2 (Swim):  Col 1 = c, Col 2 = d -> row2 = c+d
        r1, r2 = a + b, c + d
        c1, c2 = a + c, b + d
        tot = r1 + r2
        tbl = (
            "\n\n| Activity | Morning | Afternoon | Total |\n"
            "| :--- | :---: | :---: | :---: |\n"
            f"| Track | {a} | {b} | {r1} |\n"
            f"| Swim | {c} | {d} | {r2} |\n"
            f"| **Total** | **{c1}** | **{c2}** | **{tot}** |"
        )
        if mode == "row":
            if idx == 7:
                ans = Fraction(c, r2)
                q_ask = "If a student selected at random participates in **Swim**, what is the probability they attend the **Morning** session?"
                rat = f"Restrict the denominator to Swim students (${r2}$). Among those, ${c}$ attend Morning: $\\frac{{{c}}}{{{r2}}} = {_fmt_num(ans)}$."
                dtip = f"Compute `{c} / {r2}` in Desmos and toggle fraction view."
                dexpr = [f"{c} / {r2}"]
            else:
                ans = Fraction(a if idx == 1 else b, r1)
                col_n = "Morning" if idx == 1 else "Afternoon"
                num = a if idx == 1 else b
                q_ask = f"If a student selected at random participates in **Track**, what is the probability they attend the **{col_n}** session?"
                rat = f"Restrict the denominator to Track students (${r1}$). ${num}$ attend {col_n}, giving $\\frac{{{num}}}{{{r1}}} = {_fmt_num(ans)}$."
                dtip = f"Compute `{num} / {r1}` in Desmos."
                dexpr = [f"{num} / {r1}"]
        elif mode == "col":
            num = c if idx == 2 else a
            rname = "Swim" if idx == 2 else "Track"
            ans = Fraction(num, c1)
            q_ask = f"Given that a randomly selected student attends the **Morning** session, what is the probability the student participates in **{rname}**?"
            rat = f"Restrict the denominator to Morning attendees (${c1}$). Of those, ${num}$ are in {rname}, so $\\frac{{{num}}}{{{c1}}} = {_fmt_num(ans)}$."
            dtip = f"Compute `{num} / {c1}` in Desmos."
            dexpr = [f"{num} / {c1}"]
        elif mode == "overall":
            ans = Fraction(d, tot)
            q_ask = "If one student is selected at random from the **entire** group, what is the probability they are in **Swim** and attend in the **Afternoon**?"
            rat = f"Out of all ${tot}$ students, ${d}$ are in Swim & Afternoon: $\\frac{{{d}}}{{{tot}}} = {_fmt_num(ans)}$."
            dtip = f"Compute `{d} / {tot}` in Desmos."
            dexpr = [f"{d} / {tot}"]
        elif mode == "not_a":
            ans = Fraction(b, c2)
            q_ask = "If a student who attends the **Afternoon** session is chosen at random, what is the probability they participate in **Track**?"
            rat = f"The 'Afternoon' subgroup has ${c2}$ students; ${b}$ are in Track, giving $\\frac{{{b}}}{{{c2}}} = {_fmt_num(ans)}$."
            dtip = f"Compute `{b} / {c2}` in Desmos."
            dexpr = [f"{b} / {c2}"]
        else:
            ans = Fraction(d, c2)
            q_ask = "Given a randomly chosen **Afternoon** participant, what is the probability the student participates in **Swim**?"
            rat = f"Conditioned on Afternoon (${c2}$), Swim count is ${d}$: $\\frac{{{d}}}{{{c2}}} = {_fmt_num(ans)}$."
            dtip = f"Compute `{d} / {c2}` in Desmos."
            dexpr = [f"{d} / {c2}"]

        prompt = f"The table summarizes the schedule of ${tot}$ club members:{tbl}\n\n{q_ask}"
        qid = f"exp_m_s5_{idx:02d}"
        if qtype == "spr":
            qs.append(_spr(qid, "S5", diff, prompt, ans, rat, dtip, dexpr))
        else:
            w1 = Fraction(ans.numerator, tot)
            w2 = Fraction(ans.numerator, c1 if ans.denominator != c1 else r1)
            w3 = 1 - ans
            if len({ans, w1, w2, w3}) < 4:
                w2 = ans + Fraction(1, 10)
                w3 = Fraction(a, tot)
            qs.append(
                _mcq(
                    qid,
                    "S5",
                    diff,
                    prompt,
                    f"${_fmt_num(ans)}$",
                    [
                        (f"${_fmt_num(w1)}$", "Divided by the grand total instead of the 'given' subgroup total."),
                        (f"${_fmt_num(w2)}$", "Conditioned on the wrong row/column total."),
                        (f"${_fmt_num(w3)}$", "Computed the complement probability."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )

    # S6: Margin of Error & Population Estimates (8 items)
    s6_specs = [
        ("Easy", "interval", 58, 4, "mcq"),       # [54, 62]
        ("Easy", "pop", 24000, 35, 3, "mcq"),     # 35% +- 3% -> point est 8400
        ("Medium", "not_plausible", 47, 5, "mcq"),# [42, 52] -> 54 is outside
        ("Medium", "pop_min", 12000, 62, 4, "spr"), # lowest plausible = 58% of 12000 = 6960
        ("Medium", "sample_n", 4, 16, "mcq"),     # quadrupling sample cuts ME by 1/2
        ("Hard", "pop_range", 8000, 74, 3, "spr"), # width = 2*3% of 8000 = 480
        ("Hard", "mid_me", 44, 56, "spr"),        # interval [44%, 56%] => ME = 6
        ("Hard", "not_plausible", 68, 3, "mcq"),  # [65, 71]
    ]
    for idx, spec in enumerate(s6_specs, start=1):
        diff, kind = spec[0], spec[1]
        qid = f"exp_m_s6_{idx:02d}"
        if kind == "interval":
            _, _, est, me = spec[:-1]
            lo, hi = est - me, est + me
            prompt = f"A random poll of $900$ voters estimates that ${est}\\%$ support a transit bond, with an associated margin of error of ${me}\\%$. Which value is **plausible** for the true percentage of all voters supporting the bond?"
            rat = f"The plausible interval is ${est}\\% \\pm {me}\\% = [{lo}\\%, {hi}\\%]$. Only ${est - 2}\\%$ sits cleanly inside."
            dtip = f"Check `[{est} - {me}, {est} + {me}]` (`[{lo}, {hi}]`) in Desmos."
            dexpr = [f"{est} - {me}", f"{est} + {me}"]
            qs.append(
                _mcq(
                    qid,
                    "S6",
                    diff,
                    prompt,
                    f"${est - 2}\\%$",
                    [
                        (f"${lo - 3}\\%$", "Below the lower margin-of-error bound."),
                        (f"${hi + 4}\\%$", "Above the upper margin-of-error bound."),
                        (f"${me}\\%$", "Confused the margin of error itself with the estimate."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "pop":
            _, _, pop, est, me = spec[:-1]
            lo, hi = pop * (est - me) // 100, pop * (est + me) // 100
            mid = pop * est // 100
            prompt = f"From a random sample of a town of ${pop:,}$ residents, ${est}\\%$ favor extending library hours with a margin of error of ${me}\\%$. Which is the best estimate range for total supporters in the town?"
            rat = f"Plausible percentages span $[{est - me}\\%, {est + me}\\%]$. Multiplying by ${pop:,}$ gives $[{lo:,}, {hi:,}]$."
            dtip = f"Compute `{pop} * ({est} - {me})/100` and `{pop} * ({est} + {me})/100` in Desmos."
            dexpr = [f"{pop} * ({est - me} / 100)", f"{pop} * ({est + me} / 100)"]
            qs.append(
                _mcq(
                    qid,
                    "S6",
                    diff,
                    prompt,
                    f"Between ${lo:,}$ and ${hi:,}$",
                    [
                        (f"Exactly ${mid:,}$", "Ignored the margin of error."),
                        (f"Between ${pop * me // 100:,}$ and ${mid:,}$", "Used the margin of error as the lower bound."),
                        (f"Less than ${lo:,}$", "Misread the confidence interval direction."),
                    ],
                    idx + 1,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "not_plausible":
            _, _, est, me = spec[:-1]
            lo, hi = est - me, est + me
            bad = hi + 3
            prompt = f"A sample survey found ${est}\\%$ of students prefer morning labs, with margin of error ${me}\\%$. Which value is **NOT** a plausible percent for the whole student population?"
            rat = f"Plausible interval is $[{lo}\\%, {hi}\\%]$. ${bad}\\%$ falls outside this interval."
            dtip = f"Check bounds `{est} - {me}` and `{est} + {me}` in Desmos."
            dexpr = [f"{est} - {me}", f"{est} + {me}"]
            qs.append(
                _mcq(
                    qid,
                    "S6",
                    diff,
                    prompt,
                    f"${bad}\\%$",
                    [
                        (f"${lo + 1}\\%$", "Inside $[lo, hi]$."),
                        (f"${est}\\%$", "Inside $[lo, hi]$."),
                        (f"${hi - 1}\\%$", "Inside $[lo, hi]$."),
                    ],
                    idx + 2,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "pop_min":
            _, _, pop, est, me = spec[:-1]
            ans = Fraction(pop * (est - me), 100)
            prompt = f"In a city of ${pop:,}$ households, a random poll finds ${est}\\%$ recycle weekly, with margin of error ${me}\\%$. Based on this interval, what is the **smallest** plausible number of recycling households?"
            rat = f"Minimum plausible percent is ${est}\\% - {me}\\% = {est - me}\\%$. Multiply by ${pop:,}$: ${pop} \\times {(est-me)/100:.2f} = {_fmt_num(ans)}$."
            dtip = f"Evaluate `{pop} * ({est} - {me}) / 100` in Desmos."
            dexpr = [f"{pop} * ({est} - {me}) / 100"]
            qs.append(_spr(qid, "S6", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "sample_n":
            prompt = "A researcher repeats a random survey using a sample size $4$ times as large as the first survey, with the same population and confidence level. How does the margin of error change?"
            rat = "Margin of error is proportional to $1/\\sqrt{n}$. Multiplying $n$ by $4$ divides margin of error by $\\sqrt{4} = 2$, cutting it in half."
            dtip = "Check `1 / sqrt(4) = 0.5` in Desmos."
            dexpr = ["1 / \\sqrt{4}"]
            qs.append(
                _mcq(
                    qid,
                    "S6",
                    diff,
                    prompt,
                    "It is cut in half.",
                    [
                        ("It is reduced to one-fourth its original size.", "Forgot the square root $\\sqrt{n}$ in the denominator."),
                        ("It doubles.", "Larger samples decrease margin of error."),
                        ("It stays the same.", "Sample size directly narrows sampling error."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "pop_range":
            _, _, pop, est, me = spec[:-1]
            ans = Fraction(pop * (2 * me), 100)
            prompt = f"A survey of a district with ${pop:,}$ residents estimates ${est}\\%$ approval $\\pm {me}\\%$. What is the difference between the **greatest** and **least** plausible numbers of approving residents?"
            rat = f"Total width spans $({est}+{me})\\% - ({est}-{me})\\% = {2*me}\\%$ of ${pop:,}$, which equals ${pop} \\times {2*me/100:.2f} = {_fmt_num(ans)}$."
            dtip = f"Compute `{pop} * (2 * {me}) / 100` in Desmos."
            dexpr = [f"{pop} * (2 * {me}) / 100"]
            qs.append(_spr(qid, "S6", diff, prompt, ans, rat, dtip, dexpr))
        else:
            _, _, lo, hi = spec[:-1]
            ans = Fraction(hi - lo, 2)
            prompt = f"A poll reports a plausible interval of ${lo}\\%$ to ${hi}\\%$ for population support. What is the margin of error, in percentage points?"
            rat = f"Margin of error equals half the interval width: $\\frac{{{hi} - {lo}}}{{2}} = {_fmt_num(ans)}$ percentage points."
            dtip = f"Compute `({hi} - {lo}) / 2` in Desmos."
            dexpr = [f"({hi} - {lo}) / 2"]
            qs.append(_spr(qid, "S6", diff, prompt, ans, rat, dtip, dexpr))

    # S7: Random Sampling vs. Random Assignment (Causation) (8 items)
    s7_scenarios = [
        ("Easy", "To study whether background music improves algebra quiz scores at North High, a teacher randomly assigns $60$ North High volunteers into two equal rooms: one plays quiet classical music and one is silent.", "It can support a cause-and-effect conclusion for students similar to the volunteers, but not generalize to all high school students nationwide.", ["Cause-and-effect can be generalized to all high school students nationwide.", "No cause-and-effect can be inferred because the sample was not randomly chosen from the entire state.", "Only an association holds; random assignment cannot establish causation."]),
        ("Easy", "A nutritionist surveys a random sample of $1,200$ adults across Texas and finds that people who drink green tea report lower stress than non-drinkers.", "An association between green tea and lower stress generalizes to all Texas adults, but causation cannot be concluded.", ["Drinking green tea is proven to cause lower stress in all Texas adults.", "The results cannot even generalize to Texas adults because there was no control group.", "Cause-and-effect holds nationwide since $1,200$ is a large sample."]),
        ("Medium", "Researchers randomly select $400$ oaks from a city park and randomly assign half to receive a slow-release mineral treatment and half to receive plain water.", "Both generalization to all park oaks and a causal link between the treatment and growth rate are justified.", ["Causation is justified, but the result applies only to those $400$ trees because selection was non-random.", "Generalization to all park oaks holds, but causation fails without nationwide sampling.", "Neither generalization nor causation is supported."]),
        ("Medium", "An app developer tracks voluntary users for six months and sees that users who open daily reminders finish courses $40\\%$ more often.", "No causal claim and no broad population generalization can be made safely because participation was voluntary and unrandomized.", ["Daily reminders definitively cause higher completion rates for all online learners.", "Random sample rules apply since the user base is large.", "Causal inference holds for existing app users."]),
        ("Medium", "A principal randomly selects $150$ tenth-graders out of all tenth-graders in the school and finds $64\\%$ favor starting clubs after school.", "The $64\\%$ estimate generalizes to all tenth-graders at that school, not to ninth-graders or other schools.", ["Only applies to the $150$ polled tenth-graders.", "Shows starting clubs after school causes better grades.", "Generalizes cleanly to every high schooler in the district."]),
        ("Hard", "In a clinical trial, $80$ volunteer patients at one sleep clinic are randomly assigned either a blue-light filter or a sham clear lens; sleep onset improves by $18$ minutes in the filter group.", "Cause-and-effect holds for patients similar to the clinic volunteers, without broadly generalizing to every adult.", ["No causation holds because patients volunteered.", "Results prove every adult worldwide sleeps $18$ minutes faster with filters.", "Random assignment only tests association."]),
        ("Hard", "A museum polls every 5th person exiting its modern-art wing on Tuesday morning and observes that visitors over age 40 stay longer than younger visitors.", "Because only Tuesday-morning visitors leaving one wing were sampled, the finding should not be generalized to all museum visitors.", ["Cause-and-effect holds: turning 40 causes visitors to stay longer.", "Systematically picking every 5th person guarantees broad nationwide generalization.", "Random assignment eliminates selection bias here."]),
        ("Hard", "A botanist randomly selects $100$ plots across a state forest and randomly assigns fertilizer Type A vs Type B to $50$ plots each.", "Both a causal difference between fertilizers and generalization across the state forest are valid.", ["Causation fails because plots were in the same state forest.", "Generalization holds only for those $100$ plots.", "Observational confounding prevents comparing Type A and Type B."]),
    ]
    for idx, (diff, setup, good_txt, bads) in enumerate(s7_scenarios, start=1):
        prompt = f"{setup} Which conclusion is valid?"
        rat = (
            "**Rule:** Random **sampling** from a population justifies **generalizing** to that population; "
            "**random assignment** to treatment vs control justifies **cause-and-effect**. Apply both checks independently!"
        )
        qs.append(
            _mcq(
                f"exp_m_s7_{idx:02d}",
                "S7",
                diff,
                prompt,
                good_txt,
                [
                    (bads[0], "Confused random sampling (generalization) with random assignment (causation)."),
                    (bads[1], "Overclaimed or missed population boundary."),
                    (bads[2], "Misapplied observational/experimental logic."),
                ],
                idx,
                rat,
                "Statistical design rule (no calculation needed): Random Selection -> Generalize to Sampled Group; Random Assignment -> Cause-and-Effect.",
                ["1/2"],
            )
        )

    return qs


def _build_geometry() -> list[dict[str, Any]]:
    qs: list[dict[str, Any]] = []

    # G1: Area, Surface Area & Volume of Solids (7 items)
    g1_specs = [
        ("Easy", "cyl", 5, 8, "mcq"),      # V = pi * 25 * 8 = 200*pi -> coeff 200
        ("Easy", "rect_prism", 6, 4, 9, "spr"), # SA = 2(24+54+36) = 228
        ("Medium", "cone", 6, 10, "spr"),   # V = (1/3)*pi*36*10 = 120*pi -> ask coeff V/pi = 120
        ("Medium", "sphere", 6, "mcq"),     # V = (4/3)*pi*216 = 288*pi
        ("Hard", "pyr", 12, 10, "spr"),     # square pyramid base edge 12, height 10 => V = (1/3)*144*10 = 480
        ("Hard", "cyl_sa", 4, 7, "mcq"),    # Total SA = 2*pi*16 + 2*pi*4*7 = 88*pi
        ("Hard", "cube_diag", 6, "spr"),    # cube edge s -> SA = 6s^2 = 216
    ]
    for idx, spec in enumerate(g1_specs, start=1):
        diff, kind = spec[0], spec[1]
        qid = f"exp_m_g1_{idx:02d}"
        if kind == "cyl":
            _, _, r, h = spec[:-1]
            c = r * r * h
            prompt = f"A right circular cylinder has radius ${r}$ and height ${h}$. What is its volume?"
            rat = f"$V = \\pi r^2 h = \\pi ({r})^2({h}) = {c}\\pi$."
            dtip = f"Evaluate `{r}^2 * {h}` = `{c}` in Desmos and attach `pi`."
            dexpr = [f"{r}^2 * {h}"]
            qs.append(
                _mcq(
                    qid,
                    "G1",
                    diff,
                    prompt,
                    f"${c}\\pi$",
                    [
                        (f"${2*r*h}\\pi$", "Used circumference $2\\pi r h$ instead of $\\pi r^2 h$."),
                        (f"${r*h}\\pi$", "Forgot to square the radius."),
                        (f"${c // 3}\\pi$", "Used the cone factor $1/3$ for a cylinder."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "rect_prism":
            _, _, l, w, h = spec[:-1]
            ans = Fraction(2 * (l * w + w * h + l * h))
            prompt = f"A closed rectangular box measures ${l}$ cm by ${w}$ cm by ${h}$ cm. What is its total surface area, in square centimeters?"
            rat = f"Total surface area $= 2(lw + wh + lh) = 2({l*w} + {w*h} + {l*h}) = {_fmt_num(ans)}$."
            dtip = f"Compute `2*({l}*{w} + {w}*{h} + {l}*{h})` in Desmos."
            dexpr = [f"2*({l}*{w} + {w}*{h} + {l}*{h})"]
            qs.append(_spr(qid, "G1", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "cone":
            _, _, r, h = spec[:-1]
            ans = Fraction(r * r * h, 3)
            prompt = f"A right circular cone has base radius ${r}$ and height ${h}$. Its volume is $k\\pi$. What is the value of $k$?"
            rat = f"$V = \\frac{{1}}{{3}}\\pi r^2 h = \\frac{{1}}{{3}}\\pi ({r})^2({h}) = {_fmt_num(ans)}\\pi$, so $k = {_fmt_num(ans)}$."
            dtip = f"Compute `(1/3) * {r}^2 * {h}` in Desmos."
            dexpr = [f"(1/3) * {r}^2 * {h}"]
            qs.append(_spr(qid, "G1", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "sphere":
            _, _, r = spec[:-1]
            c = Fraction(4 * r ** 3, 3)
            prompt = f"A solid sphere has radius ${r}$. What is its volume?"
            rat = f"$V = \\frac{{4}}{{3}}\\pi r^3 = \\frac{{4}}{{3}}\\pi ({r})^3 = {_fmt_num(c)}\\pi$."
            dtip = f"Evaluate `(4/3) * {r}^3` = `{_fmt_num(c)}` in Desmos."
            dexpr = [f"(4/3) * {r}^3"]
            qs.append(
                _mcq(
                    qid,
                    "G1",
                    diff,
                    prompt,
                    f"${_fmt_num(c)}\\pi$",
                    [
                        (f"${4 * r * r}\\pi$", "Used sphere surface area $4\\pi r^2$ instead of volume."),
                        (f"${r**3}\\pi$", "Dropped the $\\frac{4}{3}$ factor."),
                        (f"${Fraction(c * 2, 3)}\\pi$", "Arithmetic error with $\\frac{4}{3} r^3$."),
                    ],
                    idx + 1,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "pyr":
            _, _, s, h = spec[:-1]
            ans = Fraction(s * s * h, 3)
            prompt = f"A right square pyramid has base side length ${s}$ inches and height ${h}$ inches. What is its volume, in cubic inches?"
            rat = f"$V = \\frac{{1}}{{3}}Bh = \\frac{{1}}{{3}}({s}^2)({h}) = {_fmt_num(ans)}$."
            dtip = f"Evaluate `(1/3) * {s}^2 * {h}` in Desmos."
            dexpr = [f"(1/3) * {s}^2 * {h}"]
            qs.append(_spr(qid, "G1", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "cyl_sa":
            _, _, r, h = spec[:-1]
            c = 2 * r * r + 2 * r * h
            prompt = f"A closed right circular cylinder has radius ${r}$ and height ${h}$. What is its **total** surface area (including both circular bases)?"
            rat = f"Total SA $= 2\\pi r^2 + 2\\pi r h = 2\\pi({r}^2) + 2\\pi({r})({h}) = {2*r*r}\\pi + {2*r*h}\\pi = {c}\\pi$."
            dtip = f"Compute `2*{r}^2 + 2*{r}*{h}` in Desmos."
            dexpr = [f"2*{r}^2 + 2*{r}*{h}"]
            qs.append(
                _mcq(
                    qid,
                    "G1",
                    diff,
                    prompt,
                    f"${c}\\pi$",
                    [
                        (f"${2*r*h}\\pi$", "Only computed lateral area and omitted both bases."),
                        (f"${r*r + 2*r*h}\\pi$", "Only added one circular base instead of two."),
                        (f"${r*r*h}\\pi$", "Computed volume $\\pi r^2 h$ instead of surface area."),
                    ],
                    idx + 2,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        else:
            _, _, s = spec[:-1]
            ans = Fraction(6 * s * s)
            prompt = f"A cube has a volume of ${s**3}$ cubic centimeters. What is the **total surface area** of the cube, in square centimeters?"
            rat = f"Edge $s = \\sqrt[3]{{{s**3}}} = {s}$. Total surface area $= 6s^2 = 6({s}^2) = {_fmt_num(ans)}$."
            dtip = f"Compute `6 * ({s**3}^(1/3))^2` in Desmos."
            dexpr = [f"6 * ({s**3}^(1/3))^2"]
            qs.append(_spr(qid, "G1", diff, prompt, ans, rat, dtip, dexpr))

    # G2: 2D/3D Scaling (k, k^2, k^3) & Inscribed Shapes (7 items)
    g2_specs = [
        ("Easy", "area_k", 18, 4, "spr"),     # similar triangle area 18, scale k=4 => 18*16 = 288
        ("Easy", "vol_k", 12, 3, "mcq"),      # similar prism vol 12, scale k=3 => 12*27 = 324
        ("Medium", "inscribed", 8, "spr"),    # circle radius 8 -> inscribed square diagonal 16 -> side 16/sqrt(2) -> area = 128
        ("Medium", "k_from_vol", 81, 3, "spr"), # V ratio = 27 => linear ratio = 3 -> SA ratio = 9 => 9*6 = 54
        ("Hard", "inscribed_rev", 10, "mcq"), # square side 10 inscribed in circle -> r = 5*sqrt(2) -> area = 50*pi
        ("Hard", "pct_side", 20, "spr"),      # square side +20% => area factor 1.2^2 = 1.44 => +44%
        ("Hard", "prism_ratio", 25, 4, "mcq"), # SA ratio 16 -> k = 4 -> vol scale = 64 -> vol 5 * 64 = 320
    ]
    for idx, spec in enumerate(g2_specs, start=1):
        diff, kind = spec[0], spec[1]
        qid = f"exp_m_g2_{idx:02d}"
        if kind == "area_k":
            _, _, a, k = spec[:-1]
            ans = Fraction(a * k * k)
            prompt = f"Polygon $P$ has area ${a}$ square inches. Polygon $Q$ is similar to $P$, and each side of $Q$ is ${k}$ times as long as the corresponding side of $P$. What is the area of Polygon $Q$?"
            rat = f"Similar areas scale by $k^2 = {k}^2 = {k*k}$, so $\\text{{Area}}(Q) = {a} \\times {k*k} = {_fmt_num(ans)}$."
            dtip = f"Compute `{a} * {k}^2` in Desmos."
            dexpr = [f"{a} * {k}^2"]
            qs.append(_spr(qid, "G2", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "vol_k":
            _, _, v, k = spec[:-1]
            ans = Fraction(v * (k ** 3))
            prompt = f"Solid A has a volume of ${v}$ cubic feet. Solid B is similar to Solid A with every linear dimension multiplied by ${k}$. What is the volume of Solid B?"
            rat = f"Similar 3D volumes scale by $k^3 = {k}^3 = {k**3}$, giving ${v} \\times {k**3} = {_fmt_num(ans)}$."
            dtip = f"Compute `{v} * {k}^3` in Desmos."
            dexpr = [f"{v} * {k}^3"]
            qs.append(
                _mcq(
                    qid,
                    "G2",
                    diff,
                    prompt,
                    f"${_fmt_num(ans)}$",
                    [
                        (f"${v * k}$", "Used linear ratio $k$ instead of $k^3$."),
                        (f"${v * k * k}$", "Used area ratio $k^2$ instead of volume ratio $k^3$."),
                        (f"${v * 2 * k}$", "Confused linear doubling with $k^3$ scaling."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "inscribed":
            _, _, r = spec[:-1]
            ans = Fraction(2 * r * r)
            prompt = f"A square is inscribed inside a circle of radius ${r}$. What is the **area** of the square?"
            rat = f"The square's diagonal equals the circle's diameter $d = 2({r}) = {2*r}$. Area of a square from diagonal $d$ is $\\frac{{d^2}}{{2}} = \\frac{{{4*r*r}}}{{2}} = {_fmt_num(ans)}$."
            dtip = f"Compute `(2 * {r})^2 / 2` directly in Desmos."
            dexpr = [f"(2 * {r})^2 / 2"]
            qs.append(_spr(qid, "G2", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "k_from_vol":
            ans = Fraction(54)
            prompt = "Two similar spheres have volumes $V_1 = 8$ and $V_2 = 216$. If the surface area of the smaller sphere is $6$, what is the surface area of the larger sphere?"
            rat = "Volume ratio is $\\frac{216}{8} = 27 = k^3$, so linear scale $k = 3$. Surface area scales by $k^2 = 9$: $6 \\times 9 = 54$."
            dtip = "Compute `6 * ((216 / 8)^(1/3))^2` in Desmos."
            dexpr = ["6 * ((216 / 8)^(1/3))^2"]
            qs.append(_spr(qid, "G2", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "inscribed_rev":
            _, _, s = spec[:-1]
            c = s * s // 2
            prompt = f"A square with side length ${s}$ is inscribed in a circle so all four corners lie on the circle. What is the **area of the circle**?"
            rat = f"Diameter $d = {s}\\sqrt{{2}}$, so $r = \\frac{{{s}\\sqrt{{2}}}}{{2}} = 5\\sqrt{{2}}$. Area $= \\pi r^2 = \\pi(50) = {c}\\pi$."
            dtip = f"Compute `(({s} * sqrt(2)) / 2)^2` = `{c}` in Desmos and attach `pi`."
            dexpr = [f"(({s} * \\sqrt{{2}}) / 2)^2"]
            qs.append(
                _mcq(
                    qid,
                    "G2",
                    diff,
                    prompt,
                    f"${c}\\pi$",
                    [
                        (f"${s*s}\\pi$", "Used side length $10$ as the radius ($10^2\\pi$)."),
                        (f"${s*s // 4}\\pi$", "Treated $10$ as the diameter ($r=5$) — that is an *inscribed circle*, not circumscribed."),
                        (f"${2*s*s}\\pi$", "Used diameter instead of radius in $\\pi r^2$."),
                    ],
                    idx + 1,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "pct_side":
            _, _, pct = spec[:-1]
            ans = Fraction(44)
            prompt = f"If each side of a rectangle increases by ${pct}\\%$, by what percent does its area increase?"
            rat = f"Both length and width scale by $1.20$: area factor $= (1.20)^2 = 1.44$, a $44\\%$ increase."
            dtip = "Compute `(1.20^2 - 1) * 100` in Desmos."
            dexpr = ["(1.20^2 - 1) * 100"]
            qs.append(_spr(qid, "G2", diff, prompt, ans, rat, dtip, dexpr))
        else:
            ans = Fraction(320)
            prompt = "Right prism $A$ has surface area $9$ and volume $5$. Similar right prism $B$ has surface area $144$. What is the volume of prism $B$?"
            rat = "Surface area ratio $= \\frac{144}{9} = 16 = k^2 \\implies k = 4$. Volume scales by $k^3 = 64$: $5 \\times 64 = 320$."
            dtip = "Evaluate `5 * (sqrt(144 / 9))^3` in Desmos."
            dexpr = ["5 * (\\sqrt{144 / 9})^3"]
            qs.append(
                _mcq(
                    qid,
                    "G2",
                    diff,
                    prompt,
                    f"${_fmt_num(ans)}$",
                    [
                        ("$80$", "Multiplied volume by $k^2 = 16$ instead of $k^3 = 64$."),
                        ("$20$", "Multiplied volume by linear scale $k = 4$."),
                        ("$640$", "Doubled final volume."),
                    ],
                    idx + 2,
                    rat,
                    dtip,
                    dexpr,
                )
            )

    # G3: Parallel Lines, Transversals & Exterior Angles (7 items)
    g3_specs = [
        ("Easy", "par_supp", 4, 20, "spr"),     # (4x + 20) + (x + 10) = 180 => x = 30
        ("Easy", "ext", 42, 65, "mcq"),         # ext = 42 + 65 = 107
        ("Medium", "par_corr", 5, -15, 2, 48, "spr"), # 5x - 15 = 2x + 48 => x = 21
        ("Medium", "ext_alg", 3, 25, 1, 15, "mcq"),   # ext (3x+25) = remote1 (x+15) + remote2 (70) => 2x = 60 => x = 30
        ("Hard", "poly_int", 7, "spr"),         # sum of interior angles of heptagon: 180*(7-2) = 900
        ("Hard", "reg_ext", 12, "mcq"),         # exterior angle of regular 12-gon = 30 -> interior = 150
        ("Hard", "par_z", 52, 68, "spr"),       # alternate interior angle bridge -> 180 - (52 + 68) = 60
    ]
    for idx, spec in enumerate(g3_specs, start=1):
        diff, kind = spec[0], spec[1]
        qid = f"exp_m_g3_{idx:02d}"
        if kind == "par_supp":
            ans = Fraction(30)
            prompt = "Two parallel lines are cut by a transversal, forming a pair of same-side interior angles measuring $(4x + 20)^\\circ$ and $(x + 10)^\\circ$. What is the value of $x$?"
            rat = "Same-side interior angles between parallel lines are supplementary ($180^\\circ$): $(4x + 20) + (x + 10) = 180 \\implies 5x = 150 \\implies x = 30$."
            dtip = "Enter `(4x + 20) + (x + 10) = 180` in Desmos to see `x = 30`."
            dexpr = ["(4x + 20) + (x + 10) = 180"]
            qs.append(_spr(qid, "G3", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "ext":
            _, _, a, b = spec[:-1]
            ans = Fraction(a + b)
            prompt = f"In a triangle, two interior angles measure ${a}^\\circ$ and ${b}^\\circ$. What is the measure, in degrees, of the **exterior angle** at the third vertex?"
            rat = f"By the Exterior Angle Theorem, the exterior angle equals the sum of the two remote interior angles: ${a}^\\circ + {b}^\\circ = {a+b}^\\circ$."
            dtip = f"Compute `{a} + {b}` in Desmos."
            dexpr = [f"{a} + {b}"]
            qs.append(
                _mcq(
                    qid,
                    "G3",
                    diff,
                    prompt,
                    f"${a+b}^\\circ$",
                    [
                        (f"${180 - a - b}^\\circ$", "Found the third interior angle instead of its exterior supplement."),
                        (f"${180 - a}^\\circ$", "Used only one interior angle."),
                        (f"${abs(b - a)}^\\circ$", "Subtracted the angles instead of adding."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "par_corr":
            _, _, m1, b1, m2, b2 = spec[:-1]
            ans = Fraction(b2 - b1, m1 - m2)
            prompt = f"Parallel lines $\\ell$ and $m$ are intersected by a transversal creating corresponding angles of $({m1}x - {abs(b1)})^\\circ$ and $({m2}x + {b2})^\\circ$. What is the value of $x$?"
            rat = f"Corresponding angles on parallel lines are equal: ${m1}x - {abs(b1)} = {m2}x + {b2} \\implies {m1-m2}x = {b2-b1} \\implies x = {_fmt_num(ans)}$."
            dtip = f"Solve `{m1}x - {abs(b1)} = {m2}x + {b2}` directly in Desmos."
            dexpr = [f"{m1}x - {abs(b1)} = {m2}x + {b2}"]
            qs.append(_spr(qid, "G3", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "ext_alg":
            ans = Fraction(30)
            prompt = "One exterior angle of a triangle measures $(3x + 25)^\\circ$, and its two non-adjacent (remote) interior angles measure $(x + 15)^\\circ$ and $70^\\circ$. What is $x$?"
            rat = "Exterior angle equals sum of remote interiors: $3x + 25 = (x + 15) + 70 = x + 85 \\implies 2x = 60 \\implies x = 30$."
            dtip = "Plot `3x + 25 = (x + 15) + 70` in Desmos to see `x = 30`."
            dexpr = ["3x + 25 = x + 85"]
            qs.append(
                _mcq(
                    qid,
                    "G3",
                    diff,
                    prompt,
                    "$30$",
                    [
                        ("$17.5$", "Set all three listed expressions equal to $180$ instead of applying Exterior Angle Theorem."),
                        ("$15$", "Forgot $+25$ when grouping constants."),
                        ("$45$", "Solved using $180 - 70$ incorrectly."),
                    ],
                    idx + 1,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "poly_int":
            _, _, n = spec[:-1]
            ans = Fraction(180 * (n - 2))
            prompt = f"What is the **sum** of the interior angles, in degrees, of a convex ${n}$-sided polygon?"
            rat = f"Use $(n - 2) \\times 180^\\circ = ({n} - 2) \\times 180^\\circ = {_fmt_num(ans)}^\\circ$."
            dtip = f"Compute `({n} - 2) * 180` in Desmos."
            dexpr = [f"({n} - 2) * 180"]
            qs.append(_spr(qid, "G3", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "reg_ext":
            _, _, n = spec[:-1]
            ans = Fraction(180 - 360 // n)
            prompt = f"What is the measure, in degrees, of **one interior angle** of a regular ${n}$-sided polygon?"
            rat = f"Each exterior angle is $\\frac{{360^\\circ}}{{{n}}} = {360 // n}^\\circ$, so each interior angle is $180^\\circ - {360 // n}^\\circ = {_fmt_num(ans)}^\\circ$."
            dtip = f"Compute `180 - 360/{n}` in Desmos."
            dexpr = [f"180 - 360/{n}"]
            qs.append(
                _mcq(
                    qid,
                    "G3",
                    diff,
                    prompt,
                    f"${_fmt_num(ans)}^\\circ$",
                    [
                        (f"${360 // n}^\\circ$", "Found one exterior angle instead of interior angle."),
                        (f"${180 * (n - 2)}^\\circ$", "Found the total sum instead of a single angle."),
                        (f"${_fmt_num(ans - 15)}^\\circ$", "Used wrong polygon side count."),
                    ],
                    idx + 2,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        else:
            _, _, a1, a2 = spec[:-1]
            ans = Fraction(180 - a1 - a2)
            prompt = f"Parallel horizontal rays point right from vertices $A$ and $C$, with a zigzag segment $AB$ meeting $BC$ at vertex $B$. If $\\angle A = {a1}^\\circ$ and $\\angle C = {a2}^\\circ$ open inside the same side toward $B$, what is the measure of the triangle-adjacent angle $180^\\circ - (\\angle A + \\angle C)$?"
            rat = f"Alternate interior angles split the turning angle cleanly, leaving $180^\\circ - ({a1}^\\circ + {a2}^\\circ) = {_fmt_num(ans)}^\\circ$."
            dtip = f"Compute `180 - ({a1} + {a2})` in Desmos."
            dexpr = [f"180 - ({a1} + {a2})"]
            qs.append(_spr(qid, "G3", diff, prompt, ans, rat, dtip, dexpr))

    # G4: Similar Triangles & Vertex Correspondence (7 items)
    g4_specs = [
        ("Easy", 8, 12, 10, "spr"),     # 8->12 (k=1.5), 10 -> 15
        ("Easy", 9, 15, 12, "mcq"),     # 9->15 (k=5/3), 12 -> 20
        ("Medium", 6, 15, 10, "spr"),   # DE parallel to BC: small top seg 6, full side 15? Better top 6, bot 9 => full 15, base DE=10 => BC = 10*(15/6) = 25
        ("Medium", 10, 14, 15, "mcq"),  # vertex order check: ABC ~ DEF: AB=10, DE=15 (k=1.5), BC=14 => EF=21
        ("Hard", 12, 8, 18, "spr"),     # parallel mid-cut: top=12, total=18 -> k=18/12=1.5; small base=8 -> large base=12
        ("Hard", 9, 12, 6, "mcq"),      # right triangles altitude / shadow: pole h vs 6ft=shadow4? keep ratio 9/6 = h/12 => 18
        ("Hard", 15, 10, 12, "spr"),    # Area ratio = (15/10)^2 = 9/4 -> area 12 * 9/4 = 27
    ]
    for idx, (diff, a, b, c, qtype) in enumerate(g4_specs, start=1):
        qid = f"exp_m_g4_{idx:02d}"
        if idx in (1, 2):
            # Side ratio a -> b, c -> ans
            ans = Fraction(c * b, a)
            prompt = f"Triangles $ABC$ and $DEF$ are similar, with $A, B, C$ corresponding to $D, E, F$ respectively. If $AB = {a}$, $DE = {b}$, and $BC = {c}$, what is $EF$?"
            rat = f"Scale factor $\\frac{{DE}}{{AB}} = \\frac{{{b}}}{{{a}}}$. Thus $EF = {c} \\times \\frac{{{b}}}{{{a}}} = {_fmt_num(ans)}$."
            dtip = f"Evaluate `{c} * ({b} / {a})` in Desmos."
            dexpr = [f"{c} * ({b} / {a})"]
        elif idx == 3:
            # Small top side a=6, bottom extension b=9 (full=15), base c=10 => large base = 25
            ans = Fraction(c * (a + 9), a)
            prompt = f"In $\\triangle PQR$, point $S$ lies on $PQ$ and point $T$ lies on $PR$ with $\\overline{{ST}} \\parallel \\overline{{QR}}$. If $PS = 6$, $SQ = 9$, and $ST = 10$, what is $QR$?"
            rat = f"Total side $PQ = PS + SQ = 6 + 9 = 15$, NOT $9$. Since $\\triangle PST \\sim \\triangle PQR$, $QR = 10 \\times \\frac{{15}}{{6}} = 25$."
            dtip = "Remember to add `6 + 9 = 15` for full side in Desmos: `10 * ((6 + 9) / 6)`."
            dexpr = ["10 * ((6 + 9) / 6)"]
        elif idx == 4:
            ans = Fraction(b * c, a)
            prompt = f"If $\\triangle XYZ \\sim \\triangle MNP$ (with vertices corresponding in order), $XY = {a}$, $MN = {c}$, and $YZ = {b}$, what is $NP$?"
            rat = f"$\\frac{{NP}}{{YZ}} = \\frac{{MN}}{{XY}} \\implies NP = {b} \\times \\frac{{{c}}}{{{a}}} = {_fmt_num(ans)}$."
            dtip = f"Compute `{b} * ({c} / {a})` in Desmos."
            dexpr = [f"{b} * ({c} / {a})"]
        elif idx == 5:
            ans = Fraction(b * c, a)
            prompt = f"A horizontal beam cuts across a triangular truss parallel to the ground. If the upper leg is ${a}$ m, the entire leg from apex to ground is ${c}$ m, and the upper beam is ${b}$ m wide, what is the width of the ground base?"
            rat = f"By AA similarity, $\\text{{base}} = {b} \\times \\frac{{{c}}}{{{a}}} = {_fmt_num(ans)}$ m."
            dtip = f"Compute `{b} * ({c} / {a})` in Desmos."
            dexpr = [f"{b} * ({c} / {a})"]
        elif idx == 6:
            ans = Fraction(a * b, c)
            prompt = f"A ${a}$-foot sculpture casts a ${c}$-foot shadow at the exact moment a nearby clock tower casts a ${b}$-foot shadow. How tall, in feet, is the clock tower?"
            rat = f"Similar sun-ray right triangles give $\\frac{{h}}{{{b}}} = \\frac{{{a}}}{{{c}}} \\implies h = {a} \\times \\frac{{{b}}}{{{c}}} = {_fmt_num(ans)}$ feet."
            dtip = f"Evaluate `{a} * ({b} / {c})` in Desmos."
            dexpr = [f"{a} * ({b} / {c})"]
        else:
            ans = Fraction(c * a * a, b * b)
            prompt = f"Triangles $ABC$ and $DEF$ are similar with corresponding sides $AB = {b}$ and $DE = {a}$. If the area of $\\triangle ABC$ is ${c}$, what is the area of $\\triangle DEF$?"
            rat = f"Linear ratio $k = \\frac{{{a}}}{{{b}}} = \\frac{{3}}{{2}}$. Area scales by $k^2 = \\frac{{9}}{{4}}$, so area $= {c} \\times \\frac{{9}}{{4}} = {_fmt_num(ans)}$."
            dtip = f"Compute `{c} * ({a}/{b})^2` in Desmos."
            dexpr = [f"{c} * ({a}/{b})^2"]

        if qtype == "spr":
            qs.append(_spr(qid, "G4", diff, prompt, ans, rat, dtip, dexpr))
        else:
            qs.append(
                _mcq(
                    qid,
                    "G4",
                    diff,
                    prompt,
                    f"${_fmt_num(ans)}$",
                    [
                        (f"${_fmt_num(ans - 3)}$", "Misaligned corresponding vertices."),
                        (f"${_fmt_num(Fraction(ans.numerator, 1) + 4)}$", "Added difference instead of multiplying by scale factor."),
                        (f"${_fmt_num(ans * Fraction(2, 3))}$", "Inverted the scale ratio."),
                    ],
                    idx + 1,
                    rat,
                    dtip,
                    dexpr,
                )
            )

    # G5: Right Triangles, Triples & Special Triangles (30-60-90 / 45-45-90) (7 items)
    g5_specs = [
        ("Easy", "triple", 9, 15, 12, "spr"),    # 3-4-5 x3: leg=9, hyp=15 -> other leg 12
        ("Easy", "triple", 5, 13, 12, "mcq"),    # 5-12-13
        ("Medium", "triple", 16, 20, 12, "spr"), # 12-16-20
        ("Medium", "4545", 7, "mcq"),            # 45-45-90 leg 7 => hyp = 7*sqrt(2)
        ("Hard", "3060", 14, "mcq"),             # hyp 14 => short 7, long 7*sqrt(3) -> area = (49/2)*sqrt(3) -> ask perimeter 21 + 7*sqrt(3) or long leg 7*sqrt(3)
        ("Hard", "triple_alt", 15, 25, 20, "spr"), # 15-20-25 -> perim = 60
        ("Hard", "3060_rev", 10, "spr"),         # 30-60-90 long leg = 10*sqrt(3) => hyp = 20
    ]
    for idx, spec in enumerate(g5_specs, start=1):
        diff, kind = spec[0], spec[1]
        qid = f"exp_m_g5_{idx:02d}"
        if kind == "triple":
            _, _, l1, hyp, ans_v = spec[:-1]
            ans = Fraction(ans_v)
            prompt = f"A right triangle has one leg of length ${l1}$ and a hypotenuse of length ${hyp}$. What is the length of the other leg?"
            rat = f"Recognize the scaled Pythagorean triple (or compute $\\sqrt{{{hyp}^2 - {l1}^2}} = \\sqrt{{{hyp*hyp - l1*l1}}} = {ans_v}$)."
            dtip = f"Compute `\\sqrt{{{hyp}^2 - {l1}^2}}` in Desmos."
            dexpr = [f"\\sqrt{{{hyp}^2 - {l1}^2}}"]
            if spec[-1] == "spr":
                qs.append(_spr(qid, "G5", diff, prompt, ans, rat, dtip, dexpr))
            else:
                qs.append(
                    _mcq(
                        qid,
                        "G5",
                        diff,
                        prompt,
                        f"${ans_v}$",
                        [
                            (f"${hyp + l1}$", "Added sides linearly."),
                            (f"${hyp - l1}$", "Subtracted leg from hypotenuse instead of squaring."),
                            (f"$\\sqrt{{{hyp*hyp + l1*l1}}}$", "Added squares as if finding the hypotenuse."),
                        ],
                        idx,
                        rat,
                        dtip,
                        dexpr,
                    )
                )
        elif kind == "4545":
            _, _, s = spec[:-1]
            prompt = f"A square has area ${s*s}$. What is the length of one of its diagonals?"
            rat = f"Side length is $\\sqrt{{{s*s}}} = {s}$. Diagonal splits the square into two $45^\\circ\\text{{-}}45^\\circ\\text{{-}}90^\\circ$ triangles, giving ${s}\\sqrt{{2}}$."
            dtip = f"Verify `{s}*\\sqrt{{2}}` (~{s*1.414:.2f}) equals `\\sqrt{{{s}^2 + {s}^2}}` in Desmos."
            dexpr = [f"{s}*\\sqrt{{2}}"]
            qs.append(
                _mcq(
                    qid,
                    "G5",
                    diff,
                    prompt,
                    f"${s}\\sqrt{{2}}$",
                    [
                        (f"${s}$", "Gave the side length instead of the diagonal."),
                        (f"${2*s}$", "Doubled the side instead of multiplying by $\\sqrt{2}$."),
                        (f"${s}\\sqrt{{3}}$", "Confused $45\\text{-}45\\text{-}90$ with $30\\text{-}60\\text{-}90$ ratio $\\sqrt{3}$."),
                    ],
                    idx + 1,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "3060":
            _, _, hyp = spec[:-1]
            short = hyp // 2
            prompt = f"In a $30^\\circ\\text{{-}}60^\\circ\\text{{-}}90^\\circ$ right triangle, the hypotenuse has length ${hyp}$. What is the length of the side opposite the $60^\\circ$ angle?"
            rat = f"Short leg (opposite $30^\\circ$) is $\\frac{{{hyp}}}{{2}} = {short}$. Side opposite $60^\\circ$ is $\\text{{short}} \\times \\sqrt{{3}} = {short}\\sqrt{{3}}$."
            dtip = f"Check `{short}*\\sqrt{{3}}` equals `{hyp}*\\sin(60)` in Degree mode in Desmos."
            dexpr = [f"{short}*\\sqrt{{3}}"]
            qs.append(
                _mcq(
                    qid,
                    "G5",
                    diff,
                    prompt,
                    f"${short}\\sqrt{{3}}$",
                    [
                        (f"${short}$", "Found the side opposite $30^\\circ$ instead of $60^\\circ$."),
                        (f"${short}\\sqrt{{2}}$", "Used the $45\\text{-}45\\text{-}90$ multiplier."),
                        (f"${hyp}\\sqrt{{3}}$", "Multiplied hypotenuse by $\\sqrt{3}$ instead of the short leg."),
                    ],
                    idx + 2,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "triple_alt":
            _, _, l1, hyp, l2 = spec[:-1]
            ans = Fraction(l1 + l2 + hyp)
            prompt = f"A right triangle has legs in the ratio $3:4$ and a hypotenuse of length ${hyp}$. What is the **perimeter** of the triangle?"
            rat = f"Sides follow $3k, 4k, 5k$ with $5k = {hyp} \\implies k = {hyp // 5}$, so legs are ${l1}$ and ${l2}$. Perimeter $= {l1} + {l2} + {hyp} = {_fmt_num(ans)}$."
            dtip = f"Compute `3*({hyp}/5) + 4*({hyp}/5) + {hyp}` in Desmos."
            dexpr = [f"3*({hyp}/5) + 4*({hyp}/5) + {hyp}"]
            qs.append(_spr(qid, "G5", diff, prompt, ans, rat, dtip, dexpr))
        else:
            _, _, short = spec[:-1]
            ans = Fraction(2 * short)
            prompt = f"In a $30^\\circ\\text{{-}}60^\\circ\\text{{-}}90^\\circ$ right triangle, the leg opposite the $60^\\circ$ angle has length ${short}\\sqrt{{3}}$. What is the length of the **hypotenuse**?"
            rat = f"Short leg $= \\frac{{{short}\\sqrt{{3}}}}{{\\sqrt{{3}}}} = {short}$, so hypotenuse $= 2({short}) = {2*short}$."
            dtip = f"Compute `2 * (({short}*\\sqrt{{3}}) / \\sqrt{{3}})` in Desmos."
            dexpr = [f"2 * {short}"]
            qs.append(_spr(qid, "G5", diff, prompt, ans, rat, dtip, dexpr))

    # G6: SOH-CAH-TOA & Complementary sin(x) = cos(90 - x) (7 items)
    g6_specs = [
        ("Easy", "comp_val", "spr"),    # sin(A) = 7/25 in right tri -> cos(B) = 7/25 = 0.28
        ("Easy", "soh", 8, 15, 17, "mcq"), # opp=8, adj=15, hyp=17 => tan = 8/15
        ("Medium", "comp_deg", 38, "spr"), # sin(3x - 6) = cos(38) => 3x - 6 + 38 = 90 => 3x = 58 -> wait integer: cos(39) => 3x-6+39=90 => 3x=57 => x=19!
        ("Medium", "id_trig", 12, 13, 5, "mcq"), # if sin(x)=12/13, acute -> cos(x) = 5/13
        ("Hard", "comp_expr", "mcq"),     # right tri ABC right at C -> sin(A) - cos(B) = 0
        ("Hard", "tan_comp", 9, 40, 41, "spr"), # sin(A) = 9/41 -> cos(A) = 40/41 -> tan(B) = 40/9
        ("Hard", "comp_deg2", 24, "spr"), # sin(2k) = cos(k + 24) => 3k + 24 = 90 => k = 22
    ]
    for idx, spec in enumerate(g6_specs, start=1):
        diff, kind = spec[0], spec[1]
        qid = f"exp_m_g6_{idx:02d}"
        if kind == "comp_val":
            ans = Fraction(7, 25)
            prompt = "In right triangle $ABC$, $\\angle C = 90^\\circ$ and $\\sin(A) = \\frac{7}{25}$. What is the value of $\\cos(B)$?"
            rat = "Since $\\angle A + \\angle B = 90^\\circ$, $\\cos(B) = \\sin(90^\\circ - B) = \\sin(A) = \\frac{7}{25}$ ($0.28$)."
            dtip = "Enter `7 / 25` in Desmos (`0.28`). Complementary acute angles always share $\\sin(A) = \\cos(B)$."
            dexpr = ["7 / 25"]
            qs.append(_spr(qid, "G6", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "soh":
            _, _, opp, adj, hyp = spec[:-1]
            ans = Fraction(opp, adj)
            prompt = f"In a right triangle, the side opposite acute angle $\\theta$ has length ${opp}$ and the hypotenuse has length ${hyp}$. What is $\\tan(\\theta)$?"
            rat = f"Adjacent side $= \\sqrt{{{hyp}^2 - {opp}^2}} = {adj}$. Therefore $\\tan(\\theta) = \\frac{{\\text{{opp}}}}{{\\text{{adj}}}} = \\frac{{{opp}}}{{{adj}}}$."
            dtip = f"Find adjacent side `\\sqrt{{{hyp}^2 - {opp}^2}}` then `{opp} / {adj}` in Desmos."
            dexpr = [f"\\sqrt{{{hyp}^2 - {opp}^2}}", f"{opp} / {adj}"]
            qs.append(
                _mcq(
                    qid,
                    "G6",
                    diff,
                    prompt,
                    f"$\\frac{{{opp}}}{{{adj}}}$",
                    [
                        (f"$\\frac{{{opp}}}{{{hyp}}}$", "Computed $\\sin(\\theta)$ instead of $\\tan(\\theta)$."),
                        (f"$\\frac{{{adj}}}{{{hyp}}}$", "Computed $\\cos(\\theta)$ instead of $\\tan(\\theta)$."),
                        (f"$\\frac{{{adj}}}{{{opp}}}$", "Inverted tangent ratio (adj/opp)."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "comp_deg":
            ans = Fraction(19)
            prompt = "If $\\sin(3x - 6)^\\circ = \\cos(39)^\\circ$ for an acute angle $(3x - 6)^\\circ$, what is the value of $x$?"
            rat = "Complementary trig identity gives $(3x - 6) + 39 = 90 \\implies 3x + 33 = 90 \\implies 3x = 57 \\implies x = 19$."
            dtip = "Set Desmos wrench to Degrees, graph `y = sin(3x - 6)` and `y = cos(39)`, and click the first positive intersection `x = 19`."
            dexpr = ["\\sin(3x - 6) = \\cos(39)"]
            qs.append(_spr(qid, "G6", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "id_trig":
            _, _, opp, hyp, adj = spec[:-1]
            ans = Fraction(adj, hyp)
            prompt = f"If angle $\\alpha$ is acute and $\\sin(\\alpha) = \\frac{{{opp}}}{{{hyp}}}$, what is the value of $\\cos(\\alpha)$?"
            rat = f"Build the $5\\text{{-}}12\\text{{-}}13$ right triangle: adjacent side $= \\sqrt{{{hyp}^2 - {opp}^2}} = {adj}$, so $\\cos(\\alpha) = \\frac{{{adj}}}{{{hyp}}}$."
            dtip = f"Evaluate `\\sqrt{{1 - ({opp}/{hyp})^2}}` in Desmos and toggle to fraction `{adj}/{hyp}`."
            dexpr = [f"\\sqrt{{1 - ({opp}/{hyp})^2}}"]
            qs.append(
                _mcq(
                    qid,
                    "G6",
                    diff,
                    prompt,
                    f"$\\frac{{{adj}}}{{{hyp}}}$",
                    [
                        (f"$\\frac{{{adj}}}{{{opp}}}$", "Divided adjacent by opposite instead of hypotenuse."),
                        (f"$\\frac{{{opp}}}{{{adj}}}$", "Computed $\\tan(\\alpha)$."),
                        (f"$\\frac{{1}}{{{hyp}}}$", "Used $13 - 12 = 1$ without squaring in Pythagorean identity."),
                    ],
                    idx + 1,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "comp_expr":
            prompt = "In right triangle $PQR$ where $\\angle R = 90^\\circ$, what is the value of $\\sin(P) - \\cos(Q)$?"
            rat = "Since $P + Q = 90^\\circ$, $\\sin(P) = \\cos(Q)$ identically, so $\\sin(P) - \\cos(Q) = 0$."
            dtip = "Test any complementary pair like `sin(37) - cos(53)` in Desmos Degree mode: `0`."
            dexpr = ["\\sin(37) - \\cos(53)"]
            qs.append(
                _mcq(
                    qid,
                    "G6",
                    diff,
                    prompt,
                    "$0$",
                    [
                        ("$1$", "Confused with $\\sin^2(P) + \\cos^2(P) = 1$."),
                        ("$2\\sin(P)$", "Added instead of subtracting complementary equal ratios."),
                        ("Cannot be determined without side lengths", "Complementary identity holds regardless of side scale."),
                    ],
                    idx + 2,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "tan_comp":
            _, _, a, b, c = spec[:-1]
            ans = Fraction(b, a)
            prompt = f"In right triangle $ABC$, $\\angle C = 90^\\circ$ and $\\sin(A) = \\frac{{{a}}}{{{c}}}$. What is $\\tan(B)$?"
            rat = f"Opposite $A$ is $a={a}$, hypotenuse is $c={c}$, so side opposite $B$ is $b = \\sqrt{{{c}^2 - {a}^2}} = {b}$. Thus $\\tan(B) = \\frac{{b}}{{a}} = \\frac{{{b}}}{{{a}}}$."
            dtip = f"Compute `\\sqrt{{{c}^2 - {a}^2}} / {a}` in Desmos."
            dexpr = [f"\\sqrt{{{c}^2 - {a}^2}} / {a}"]
            qs.append(_spr(qid, "G6", diff, prompt, ans, rat, dtip, dexpr))
        else:
            ans = Fraction(22)
            prompt = "For an acute angle measure, $\\sin(2k^\\circ) = \\cos((k + 24)^\\circ)$. What is the value of $k$?"
            rat = "Set the angles to sum to $90^\\circ$: $2k + (k + 24) = 90 \\implies 3k = 66 \\implies k = 22$."
            dtip = "In Desmos Degree mode, check `sin(2*22)` vs `cos(22 + 24)` (`0.6946...` match)."
            dexpr = ["2k + (k + 24) = 90"]
            qs.append(_spr(qid, "G6", diff, prompt, ans, rat, dtip, dexpr))

    # G7: Circle Equations (Standard Form & Completing Square) (7 items)
    g7_specs = [
        ("Easy", "center", -4, 7, 5, "mcq"),      # (x+4)^2 + (y-7)^2 = 25 -> center (-4, 7)
        ("Easy", "radius", 3, -5, 11, "spr"),     # (x-3)^2 + (y+5)^2 = 121 -> r = 11
        ("Medium", "comp_r", -6, 4, 3, "spr"),    # x^2 - 6x + y^2 + 4y = 3 -> (x-3)^2 + (y+2)^2 = 3+9+4 = 16 -> r = 4
        ("Medium", "comp_c", 8, -10, -5, "mcq"),  # x^2 + 8x + y^2 - 10y = -5 -> (-4, 5)
        ("Hard", "comp_r2", -12, 16, -51, "spr"), # (x-6)^2 + (y+8)^2 = -51+36+64 = 49 -> r = 7
        ("Hard", "diam_to_eq", 1, 2, 7, 10, "mcq"), # endpoints (1,2) & (7,10) -> center (4,6), r=5 => (x-4)^2+(y-6)^2=25
        ("Hard", "tan_axis", 5, -9, "spr"),       # center (5, -9) tangent to y-axis => radius = |x_center| = 5
    ]
    for idx, spec in enumerate(g7_specs, start=1):
        diff, kind = spec[0], spec[1]
        qid = f"exp_m_g7_{idx:02d}"
        if kind == "center":
            _, _, h, k, r = spec[:-1]
            eq = f"(x {'-' if h >= 0 else '+'} {abs(h)})^2 + (y {'-' if k >= 0 else '+'} {abs(k)})^2 = {r*r}"
            prompt = f"In the $xy$-plane, a circle is defined by ${eq}$. What are the coordinates of its center?"
            rat = f"Compare with $(x - h)^2 + (y - k)^2 = r^2$: $(h, k) = ({h}, {k})$."
            dtip = f"Graph `{eq}` in Desmos and check midpoint of its widest points at `({h}, {k})`."
            dexpr = [eq, f"({h}, {k})"]
            qs.append(
                _mcq(
                    qid,
                    "G7",
                    diff,
                    prompt,
                    f"$({h}, {k})$",
                    [
                        (f"$({-h}, {-k})$", "Copied signs straight from $(x+4)$ without flipping $(x - h)$."),
                        (f"$({h}, {-k})$", "Flipped sign on $y$-coordinate."),
                        (f"$({-h}, {k})$", "Flipped sign on $x$-coordinate."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "radius":
            _, _, h, k, r = spec[:-1]
            eq = f"(x {'-' if h >= 0 else '+'} {abs(h)})^2 + (y {'-' if k >= 0 else '+'} {abs(k)})^2 = {r*r}"
            prompt = f"What is the **radius** of the circle given by ${eq}$?"
            rat = f"$r^2 = {r*r}$, so $r = \\sqrt{{{r*r}}} = {r}$."
            dtip = f"Graph `{eq}` in Desmos and subtract left-to-right diameters `/ 2` -> `{r}`."
            dexpr = [eq]
            qs.append(_spr(qid, "G7", diff, prompt, Fraction(r), rat, dtip, dexpr))
        elif kind == "comp_r":
            _, _, dx, dy, rhs = spec[:-1]
            hx, hy = dx // 2, dy // 2
            r2 = rhs + hx * hx + hy * hy
            r = round(math.sqrt(r2))
            assert r * r == r2
            eq = f"x^2 {'+' if dx >= 0 else '-'} {abs(dx)}x + y^2 {'+' if dy >= 0 else '-'} {abs(dy)}y = {rhs}"
            prompt = f"The equation ${eq}$ defines a circle in the $xy$-plane. What is its radius?"
            rat = (
                f"Complete both squares by adding $({hx})^2 = {hx*hx}$ and $({hy})^2 = {hy*hy}$ to both sides: "
                f"$(x {'+' if hx >= 0 else '-'} {abs(hx)})^2 + (y {'+' if hy >= 0 else '-'} {abs(hy)})^2 = {rhs} + {hx*hx} + {hy*hy} = {r2}$. "
                f"Radius $r = \\sqrt{{{r2}}} = {r}$."
            )
            dtip = f"Graph `{eq}` directly in Desmos! Read top minus bottom y-coordinates divided by 2."
            dexpr = [eq]
            qs.append(_spr(qid, "G7", diff, prompt, Fraction(r), rat, dtip, dexpr))
        elif kind == "comp_c":
            _, _, dx, dy, rhs = spec[:-1]
            h, k = -dx // 2, -dy // 2
            eq = f"x^2 {'+' if dx >= 0 else '-'} {abs(dx)}x + y^2 {'+' if dy >= 0 else '-'} {abs(dy)}y = {rhs}"
            prompt = f"What is the center $(h, k)$ of the circle given by ${eq}$?"
            rat = f"Halve and flip the linear coefficients: $h = -\\frac{{{dx}}}{{2}} = {h}$ and $k = -\\frac{{{dy}}}{{2}} = {k}$."
            dtip = f"Graph `{eq}` in Desmos and verify `({h}, {k})` sits directly at the middle."
            dexpr = [eq, f"({h}, {k})"]
            qs.append(
                _mcq(
                    qid,
                    "G7",
                    diff,
                    prompt,
                    f"$({h}, {k})$",
                    [
                        (f"$({-h}, {-k})$", "Halved correctly but forgot to flip signs for $(x-h)^2+(y-k)^2$."),
                        (f"$({dx}, {dy})$", "Forgot to halve the linear coefficients."),
                        (f"$({-dx}, {-dy})$", "Did not divide by $2$ when completing the square."),
                    ],
                    idx + 1,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "comp_r2":
            _, _, dx, dy, rhs = spec[:-1]
            hx, hy = dx // 2, dy // 2
            r2 = rhs + hx * hx + hy * hy
            r = round(math.sqrt(r2))
            assert r * r == r2
            eq = f"x^2 {'+' if dx >= 0 else '-'} {abs(dx)}x + y^2 {'+' if dy >= 0 else '-'} {abs(dy)}y = {rhs}"
            prompt = f"In the $xy$-plane, what is the **diameter** of the circle ${eq}$?"
            rat = f"Completing the square gives $r^2 = {rhs} + {hx*hx} + {hy*hy} = {r2}$, so $r = {r}$ and diameter $d = 2({r}) = {2*r}$."
            dtip = f"Graph `{eq}` in Desmos and read the span across the circle directly (`{2*r}`)."
            dexpr = [eq]
            qs.append(_spr(qid, "G7", diff, prompt, Fraction(2 * r), rat, dtip, dexpr))
        elif kind == "diam_to_eq":
            _, _, x1, y1, x2, y2 = spec[:-1]
            h, k = (x1 + x2) // 2, (y1 + y2) // 2
            r2 = (x2 - h) ** 2 + (y2 - k) ** 2
            good = f"$(x - {h})^2 + (y - {k})^2 = {r2}$"
            prompt = f"A circle has a diameter with endpoints $({x1}, {y1})$ and $({x2}, {y2})$. Which equation represents this circle?"
            rat = f"Center is midpoint $\\left(\\frac{{{x1}+{x2}}}{{2}}, \\frac{{{y1}+{y2}}}{{2}}\\right) = ({h}, {k})$. Radius squared is $({x2}-{h})^2 + ({y2}-{k})^2 = {r2}$."
            dtip = f"Plot `({x1},{y1})` and `({x2},{y2})` plus `{good[1:-1]}` in Desmos to confirm both dots sit on the circle edges."
            dexpr = [good[1:-1], f"({x1}, {y1})", f"({x2}, {y2})"]
            qs.append(
                _mcq(
                    qid,
                    "G7",
                    diff,
                    prompt,
                    good,
                    [
                        (f"$(x - {h})^2 + (y - {k})^2 = {4*r2}$", "Used $d^2 = 100$ instead of $r^2 = 25$."),
                        (f"$(x + {h})^2 + (y + {k})^2 = {r2}$", "Wrong signs in $(x-h)$ and $(y-k)$."),
                        (f"$(x - {h})^2 + (y - {k})^2 = {round(math.sqrt(r2))}$", "Put $r$ instead of $r^2$ on the right side."),
                    ],
                    idx + 2,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        else:
            _, _, cx, cy = spec[:-1]
            ans = Fraction(abs(cx))
            prompt = f"A circle in the $xy$-plane has center $({cx}, {cy})$ and is **tangent to the $y$-axis**. What is its radius?"
            rat = f"Distance from center $({cx}, {cy})$ to the $y$-axis ($x = 0$) is $|{cx}| = {abs(cx)}$."
            dtip = f"Graph `(x - ({cx}))^2 + (y - ({cy}))^2 = {cx}^2` in Desmos to confirm it kisses `x = 0` at `(0, {cy})`."
            dexpr = [f"(x - ({cx}))^2 + (y - ({cy}))^2 = {cx}^2"]
            qs.append(_spr(qid, "G7", diff, prompt, ans, rat, dtip, dexpr))

    # G8: Arc Length, Radians & Sector Area (7 items)
    g8_specs = [
        ("Easy", "deg_to_rad", 135, "mcq"),   # 3*pi/4
        ("Easy", "arc", 12, 60, "mcq"),        # 60/360 * 24*pi = 4*pi
        ("Medium", "sector", 9, 80, "spr"),    # (80/360) * pi * 81 = 18*pi -> ask coeff 18
        ("Medium", "rad_to_deg", 5, 6, "spr"), # 5pi/6 = 150 deg
        ("Hard", "arc_rad", 10, 4, 5, "spr"),  # s = r*theta = 10 * (4/5 pi)? Use numeric 0.6 rad -> 6! Or pi: let theta = 2*pi/5 => 4pi, ask coeff 4
        ("Hard", "rev_rad", 18, 6, "mcq"),     # arc = 6*pi, circ = 36*pi => angle = 60 deg = pi/3
        ("Hard", "sec_ratio", 3, 2, "spr"),    # central angle is 3pi/4 -> fraction of circle 3/8 -> total area 64 => sector = 24
    ]
    for idx, spec in enumerate(g8_specs, start=1):
        diff, kind = spec[0], spec[1]
        qid = f"exp_m_g8_{idx:02d}"
        if kind == "deg_to_rad":
            _, _, deg = spec[:-1]
            fr = Fraction(deg, 180)
            prompt = f"An angle measures ${deg}^\\circ$. What is its measure in **radians**?"
            good = f"$\\frac{{{fr.numerator}\\pi}}{{{fr.denominator}}}$"
            rat = f"Multiply by $\\frac{{\\pi}}{{180^\\circ}}$: ${deg} \\times \\frac{{\\pi}}{{180}} = {good[1:-1]}$."
            dtip = f"Reduce `{deg} / 180` as a fraction in Desmos -> `{fr.numerator}/{fr.denominator}`."
            dexpr = [f"{deg} / 180"]
            qs.append(
                _mcq(
                    qid,
                    "G8",
                    diff,
                    prompt,
                    good,
                    [
                        (f"$\\frac{{{fr.denominator}\\pi}}{{{fr.numerator}}}$", "Divided $180$ by $135$ upside down."),
                        (f"$\\frac{{{fr.numerator}\\pi}}{{{fr.denominator * 2}}}$", "Multiplied by $\\frac{\\pi}{360}$ instead of $\\frac{\\pi}{180}$."),
                        (f"$\\frac{{2\\pi}}{{{fr.denominator}}}$", "Simplified numerator inaccurately."),
                    ],
                    idx,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "arc":
            _, _, r, deg = spec[:-1]
            c = Fraction(deg * 2 * r, 360)
            prompt = f"A circle has radius ${r}$. What is the length of an arc intercepted by a central angle of ${deg}^\\circ$?"
            rat = f"Arc length $= \\frac{{{deg}^\\circ}}{{360^\\circ}} \\cdot 2\\pi({r}) = {_fmt_num(c)}\\pi$."
            dtip = f"Compute `({deg}/360) * 2 * {r}` in Desmos and attach `pi`."
            dexpr = [f"({deg}/360) * 2 * {r}"]
            qs.append(
                _mcq(
                    qid,
                    "G8",
                    diff,
                    prompt,
                    f"${_fmt_num(c)}\\pi$",
                    [
                        (f"${_fmt_num(Fraction(deg * r * r, 360))}\\pi$", "Computed sector area instead of arc length."),
                        (f"${_fmt_num(c * 2)}\\pi$", "Divided by $180$ instead of $360$."),
                        (f"${_fmt_num(Fraction(c.numerator, 2))}\\pi$", "Used radius instead of diameter $2r$."),
                    ],
                    idx + 1,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        elif kind == "sector":
            _, _, r, deg = spec[:-1]
            ans = Fraction(deg * r * r, 360)
            prompt = f"A sector of a circle of radius ${r}$ has a central angle of ${deg}^\\circ$. The area of the sector is $k\\pi$. What is $k$?"
            rat = f"Sector area $= \\frac{{{deg}^\\circ}}{{360^\\circ}} \\pi ({r})^2 = {_fmt_num(ans)}\\pi$, so $k = {_fmt_num(ans)}$."
            dtip = f"Compute `({deg}/360) * {r}^2` cleanly in Desmos."
            dexpr = [f"({deg}/360) * {r}^2"]
            qs.append(_spr(qid, "G8", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "rad_to_deg":
            _, _, num, den = spec[:-1]
            ans = Fraction(num * 180, den)
            prompt = f"An arc on a circle measures $\\frac{{{num}\\pi}}{{{den}}}$ radians. What is the measure of the central angle, in **degrees**?"
            rat = f"Replace $\\pi$ with $180^\\circ$: $\\frac{{{num}(180^\\circ)}}{{{den}}} = {_fmt_num(ans)}^\\circ$."
            dtip = f"Compute `({num} * 180) / {den}` in Desmos."
            dexpr = [f"({num} * 180) / {den}"]
            qs.append(_spr(qid, "G8", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "arc_rad":
            ans = Fraction(4)
            prompt = "A circle has radius $10$. A central angle of $\\frac{2\\pi}{5}$ radians intercepts an arc of length $k\\pi$. What is $k$?"
            rat = "In radians, arc length $s = r\\theta = 10 \\cdot \\frac{2\\pi}{5} = 4\\pi$, so $k = 4$."
            dtip = "Evaluate `10 * (2/5)` directly in Desmos."
            dexpr = ["10 * (2/5)"]
            qs.append(_spr(qid, "G8", diff, prompt, ans, rat, dtip, dexpr))
        elif kind == "rev_rad":
            _, _, r, arc_k = spec[:-1]
            fr = Fraction(arc_k, r)
            good = f"$\\frac{{\\pi}}{{{fr.denominator}}}$" if fr.numerator == 1 else f"$\\frac{{{fr.numerator}\\pi}}{{{fr.denominator}}}$"
            prompt = f"On a circle of radius ${r}$, an arc has length ${arc_k}\\pi$. What is the radian measure of the corresponding central angle?"
            rat = f"Using $s = r\\theta$: $\\theta = \\frac{{s}}{{r}} = \\frac{{{arc_k}\\pi}}{{{r}}} = {good[1:-1]}$ radians."
            dtip = f"Reduce `{arc_k} / {r}` in Desmos (`1/3`), then multiply by `pi`."
            dexpr = [f"{arc_k} / {r}"]
            qs.append(
                _mcq(
                    qid,
                    "G8",
                    diff,
                    prompt,
                    good,
                    [
                        ("$\\frac{2\\pi}{3}$", "Used fraction out of $\\pi r$ instead of circumference $2\\pi r$."),
                        ("$\\frac{\\pi}{6}$", "Divided circumference fraction by $2$ incorrectly."),
                        ("$60$", "Reported degrees instead of radians."),
                    ],
                    idx + 2,
                    rat,
                    dtip,
                    dexpr,
                )
            )
        else:
            ans = Fraction(24)
            prompt = "A sector of a circle with total area $64$ is bounded by a central angle of $\\frac{3\\pi}{4}$ radians. What is the area of the sector?"
            rat = "A full circle is $2\\pi$ radians, so the sector covers $\\frac{3\\pi/4}{2\\pi} = \\frac{3}{8}$ of the circle: $\\frac{3}{8} \\times 64 = 24$."
            dtip = "Compute `((3/4) / 2) * 64` in Desmos."
            dexpr = ["((3/4) / 2) * 64"]
            qs.append(_spr(qid, "G8", diff, prompt, ans, rat, dtip, dexpr))

    return qs


EXPANDED_MATH_QUESTIONS: list[dict[str, Any]] = [
    *_build_algebra(),
    *_build_advanced_math(),
    *_build_psda(),
    *_build_geometry(),
]

assert len(EXPANDED_MATH_QUESTIONS) == 240, f"Expected 240 expanded math Qs, got {len(EXPANDED_MATH_QUESTIONS)}"
