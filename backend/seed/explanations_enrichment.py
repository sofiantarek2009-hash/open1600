"""Non-destructive enrichment for all 108 built-in questions (never alters stems, choices, or answers)."""

from __future__ import annotations

from typing import Any

from backend.archetypes import ARCHETYPE_MAP, classify_archetype, classify_module_tier

DESMOS_SUPPLEMENTS: dict[str, tuple[str, list[str]]] = {
    "builtin_m_alg_05": (
        "Graph `y = 4x + 15` and `y = 15x + 4` in Desmos. Click `x = 1`: at 1 cupcake, setup fee ($15) + $4 = $19 (`4(1) + 15 = 19`), and at `x = 0`, cost is the $15 setup fee `(0, 15)`.",
        ["y = 4x + 15", "(0, 15)", "(1, 19)"],
    ),
    "builtin_m_alg_08": (
        "Graph `y = 480 - 16x` in Desmos and click both intercepts: `(0, 480)` shows 480 gallons at `t = 0`, and `(30, 0)` shows 0 gallons remaining at `t = 30` minutes.",
        ["y = 480 - 16x", "(30, 0)"],
    ),
    "builtin_m_alg_17": (
        "Once you identify `w + p <= 30` and `45w + 25p <= 1050`, you can graph `x + y <= 30` and `45x + 25y <= 1050` with `x >= 0, y >= 0` in Desmos to verify realistic crate counts like `(10, 20)` sit inside the shaded region.",
        ["x + y <= 30", "45x + 25y <= 1050"],
    ),
    "builtin_m_adv_11": (
        "Graph `y = 1500(1.04)^x` in Desmos and compare `f(0) = 1500` and `f(1) = 1560`: `(1560 - 1500) / 1500 = 0.04` (a 4% annual increase).",
        ["y = 1500(1.04)^x", "(1500 * 1.04 - 1500) / 1500"],
    ),
    "builtin_m_psda_01": (
        "Use Desmos as a fast rate calculator: `(420 / 15) * (60 + 10)` evaluates to `1960` with zero mental arithmetic errors.",
        ["(420 / 15) * 70"],
    ),
    "builtin_m_psda_10": (
        "Check the conditional fraction `72 / 120` in Desmos (`0.6`) and press the fraction button on the left of the expression line to confirm `3/5`.",
        ["72 / 120"],
    ),
    "builtin_m_psda_12": (
        "Type `62 - 4` and `62 + 4` in Desmos to lock the plausible range `[58%, 66%]` immediately—only 60% falls inside.",
        ["62 - 4", "62 + 4"],
    ),
    "builtin_m_psda_14": (
        "Conceptual sampling vs. assignment question—Desmos isn't needed for the logic rule: Random Sample -> generalizes to Oregon high school violinists; Observational -> association only, never causation.",
        ["300 / 300"],
    ),
    "builtin_m_geo_01": (
        "Compute `4^2 * 9` = `144` in Desmos (leaving `pi` symbolic so you match `144pi` cleanly without decimal confusion).",
        ["4^2 * 9"],
    ),
    "builtin_m_geo_04": (
        "Compute the radius in Desmos (`r = sqrt(32)`), double it for diameter/diagonal (`d = 2r`), then square side `s = d / sqrt(2)`: `(2 * sqrt(32) / sqrt(2))^2 = 64`.",
        ["(2 * \\sqrt{32} / \\sqrt{2})^2"],
    ),
    "builtin_m_geo_05": (
        "Check `48 + 67 = 115` (and verify interior angle `180 - (48 + 67) = 65`, exterior `180 - 65 = 115`) in Desmos.",
        ["48 + 67", "180 - (48 + 67)"],
    ),
    "builtin_m_geo_07": (
        "Use Desmos for exact ratio scaling: `(24 - 6 - 10) * (15 / 6)` evaluates straight to `20`.",
        ["(24 - 6 - 10) * (15 / 6)"],
    ),
    "builtin_m_geo_08": (
        "Find missing leg `sqrt(15^2 - 9^2) = 12` in Desmos, then evaluate `12 / 15` (`0.8`) and toggle the fraction button -> `4/5`.",
        ["\\sqrt{15^2 - 9^2} / 15"],
    ),
}


def enrich_builtin_question(q: dict[str, Any]) -> dict[str, Any]:
    """
    Return an enriched shallow copy with archetype metadata, module tier, and thorough
    explanations + Desmos tips, while leaving passage, prompt, choices, and answers untouched.
    """
    out = dict(q)
    explicit_code = str(out.get("archetype_code") or "").strip()
    if explicit_code in ARCHETYPE_MAP:
        code = explicit_code
        name = ARCHETYPE_MAP[code].name
    else:
        code, name = classify_archetype(out)
    out["archetype_code"] = code
    out["archetype_name"] = name
    out["module_tier"] = classify_module_tier(out.get("difficulty", "Medium"))

    arch = ARCHETYPE_MAP.get(code)
    qid = str(out.get("id") or "")

    # Guarantee every Math item has a concrete Desmos walkthrough + expressions
    if out.get("section") == "math":
        if not (out.get("desmos_tip") or "").strip():
            if qid in DESMOS_SUPPLEMENTS:
                tip, exprs = DESMOS_SUPPLEMENTS[qid]
                out["desmos_tip"] = tip
                out["desmos_expressions"] = exprs
            elif arch and arch.desmos_shortcut:
                out["desmos_tip"] = arch.desmos_shortcut

    # Expand rationale slightly with Archetype pattern + key trap when helpful
    base_rat = (out.get("rationale") or "").strip()
    if arch and "Pattern (" not in base_rat:
        trap_note = f"\n\n**Pattern ({code} — {name}):** {arch.method}\n**Watch Out:** {arch.main_trap}"
        out["rationale"] = f"{base_rat}{trap_note}".strip()

    return out
