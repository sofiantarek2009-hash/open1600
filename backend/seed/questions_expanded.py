"""Aggregates all 392 expanded built-in Math & Reading/Writing questions (totaling 500 built-in active items)."""

from __future__ import annotations

from typing import Any

from backend.archetypes import ARCHETYPE_MAP, classify_module_tier
from backend.seed.expanded_math import EXPANDED_MATH_QUESTIONS
from backend.seed.expanded_rw_conventions_expr import EXPANDED_RW_CONVENTIONS_EXPR
from backend.seed.expanded_rw_reading import EXPANDED_RW_READING


def _normalize_expanded(raw: dict[str, Any]) -> dict[str, Any]:
    out = dict(raw)
    arch_code = str(out.get("archetype_code") or "").strip()
    assert arch_code in ARCHETYPE_MAP, f"{out.get('id')}: invalid archetype {arch_code}"
    arch = ARCHETYPE_MAP[arch_code]
    out["source"] = "builtin"
    out["archetype_name"] = arch.name
    out["module_tier"] = out.get("module_tier") or classify_module_tier(str(out.get("difficulty", "Medium")))
    out["accepted_answers"] = [str(x) for x in (out.get("accepted_answers") or [out.get("correct_answer", "")])]
    out["trap_analysis"] = dict(out.get("trap_analysis") or {})
    out["desmos_expressions"] = list(out.get("desmos_expressions") or [])
    out["is_bluebook_active"] = False
    return out


EXPANDED_BUILTIN_QUESTIONS: list[dict[str, Any]] = [
    _normalize_expanded(q)
    for q in [*EXPANDED_MATH_QUESTIONS, *EXPANDED_RW_CONVENTIONS_EXPR, *EXPANDED_RW_READING]
]

assert len(EXPANDED_BUILTIN_QUESTIONS) == 392, f"Expected 392 expanded items, got {len(EXPANDED_BUILTIN_QUESTIONS)}"
