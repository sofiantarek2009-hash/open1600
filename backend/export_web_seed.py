"""Export static JSON seed bundle for Open1600 Vercel/browser-only mode."""

from __future__ import annotations

from dataclasses import asdict
import json
from pathlib import Path
from typing import Any

from backend.archetypes import ARCHETYPES
from backend.database import ROOT_DIR
from backend.seed.curriculum_data import DESMOS_TRICKS, PLAYBOOKS, VOCAB_CARDS
from backend.seed.explanations_enrichment import enrich_builtin_question
from backend.seed.questions_community_hard import COMMUNITY_HARD_QUESTIONS
from backend.seed.questions_expanded import EXPANDED_BUILTIN_QUESTIONS
from backend.seed.questions_math import MATH_QUESTIONS
from backend.seed.questions_rw import RW_QUESTIONS
from backend.seed.seven_day_plan import SEVEN_DAY_PLAN
from backend.taxonomy import DOMAINS, DOMAIN_MAP


def _normalize_web_question(raw_q: dict[str, Any]) -> dict[str, Any]:
    q = enrich_builtin_question(raw_q)
    dom = DOMAIN_MAP.get(q["domain_id"])
    return {
        "id": q["id"],
        "source": q.get("source", "builtin"),
        "assessment": q.get("assessment", "SAT"),
        "section": q["section"],
        "domain_id": q["domain_id"],
        "domain_name": dom.name if dom else q["domain_id"],
        "skill": q["skill"],
        "archetype_code": q.get("archetype_code", ""),
        "archetype_name": q.get("archetype_name", ""),
        "module_tier": q.get("module_tier", "both"),
        "is_non_official": q.get("source") == "community_hard",
        "difficulty": q.get("difficulty", "Medium"),
        "question_type": q.get("question_type", "mcq"),
        "passage": q.get("passage", ""),
        "prompt": q.get("prompt", ""),
        "choices": q.get("choices", []),
        "correct_answer": str(q.get("correct_answer", "")),
        "accepted_answers": [str(x) for x in (q.get("accepted_answers") or [])],
        "rationale": q.get("rationale", ""),
        "trap_analysis": q.get("trap_analysis", {}),
        "desmos_tip": q.get("desmos_tip", ""),
        "desmos_expressions": q.get("desmos_expressions", []),
        "rule_tag": q.get("rule_tag", ""),
        "has_visual": bool(q.get("has_visual", False)),
        "image_path": q.get("image_path", ""),
        "rationale_image_path": q.get("rationale_image_path", ""),
        "source_pdf": q.get("source_pdf", ""),
        "is_bluebook_active": bool(q.get("is_bluebook_active", False)),
        "bookmarked": False,
        "user_notes": "",
        "gemini_notes": "",
    }


def build_web_seed_payload() -> dict[str, Any]:
    builtin = [
        _normalize_web_question({**q, "source": "builtin"})
        for q in [*MATH_QUESTIONS, *RW_QUESTIONS, *EXPANDED_BUILTIN_QUESTIONS]
    ]
    community = [_normalize_web_question(q) for q in COMMUNITY_HARD_QUESTIONS]
    domains = [
        {
            "id": d.id,
            "section": d.section,
            "name": d.name,
            "weight_pct": d.weight_pct,
            "question_range": d.question_range,
            "baseline_bars": d.baseline_bars,
            "skills": list(d.skills),
        }
        for d in DOMAINS
    ]
    archetypes = [
        {
            **asdict(a),
            "domain_name": DOMAIN_MAP[a.domain_id].name,
        }
        for a in ARCHETYPES
    ]
    return {
        "version": 4,
        "builtin_questions": builtin,
        "community_hard_questions": community,
        "domains": domains,
        "archetypes": archetypes,
        "desmos_tricks": DESMOS_TRICKS,
        "playbooks": PLAYBOOKS,
        "vocab": VOCAB_CARDS,
        "seven_day_plan": SEVEN_DAY_PLAN,
    }


def export_web_seed(out_path: Path | None = None) -> Path:
    dest = out_path or (ROOT_DIR / "frontend" / "src" / "engine" / "seedData.json")
    dest.parent.mkdir(parents=True, exist_ok=True)
    payload = build_web_seed_payload()
    dest.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return dest


if __name__ == "__main__":
    p = export_web_seed()
    data = json.loads(p.read_text(encoding="utf-8"))
    print(
        f"Exported web seed to {p}: "
        f"{len(data['builtin_questions'])} builtin, "
        f"{len(data['community_hard_questions'])} non-official hard, "
        f"{len(data['archetypes'])} archetypes ({p.stat().st_size // 1024} KB)"
    )
