"""Structured importer for JSON, CSV, and pasted Gemini Web Markdown/JSON question blocks."""

from __future__ import annotations

import csv
import hashlib
import io
import json
import re
import sqlite3
from typing import Any

from backend.database import now_iso, upsert_question
from backend.taxonomy import (
    normalize_difficulty,
    normalize_domain,
    normalize_section,
    normalize_skill,
)

FENCED_JSON_RE = re.compile(r"```(?:json)?\s*([\s\S]*?)\s*```", re.IGNORECASE)


def _normalize_choices(raw_choices: Any) -> list[dict[str, str]]:
    if not raw_choices:
        return []
    out: list[dict[str, str]] = []
    if isinstance(raw_choices, dict):
        for lbl in ("A", "B", "C", "D"):
            if lbl in raw_choices:
                out.append({"label": lbl, "text": str(raw_choices[lbl]).strip()})
        return out
    if isinstance(raw_choices, list):
        for idx, item in enumerate(raw_choices):
            default_lbl = chr(ord("A") + idx) if idx < 4 else str(idx + 1)
            if isinstance(item, dict):
                lbl = str(item.get("label") or item.get("letter") or default_lbl).strip().upper()[:1]
                txt = str(item.get("text") or item.get("body") or item.get("value") or "").strip()
                if txt:
                    out.append({"label": lbl, "text": txt})
            else:
                txt = str(item).strip()
                m = re.match(r"^([A-D])\s*[\.\)]\s*(.+)$", txt)
                if m:
                    out.append({"label": m.group(1), "text": m.group(2).strip()})
                elif txt:
                    out.append({"label": default_lbl, "text": txt})
    return out


def _normalize_item(raw: dict[str, Any], default_source: str = "custom_import") -> dict[str, Any] | None:
    prompt = str(
        raw.get("prompt")
        or raw.get("question")
        or raw.get("stem")
        or raw.get("question_text")
        or ""
    ).strip()
    if not prompt:
        return None

    passage = str(raw.get("passage") or raw.get("stimulus") or raw.get("context") or "").strip()
    combined = f"{passage}\n{prompt}"

    domain_hint = str(raw.get("domain_id") or raw.get("domain") or raw.get("category") or "")
    domain_id = normalize_domain(domain_hint, combined)
    section = normalize_section(str(raw.get("section") or raw.get("test") or ""), domain_id)
    skill = normalize_skill(str(raw.get("skill") or raw.get("topic") or ""), domain_id, combined)
    difficulty = normalize_difficulty(str(raw.get("difficulty") or "Medium"))

    choices = _normalize_choices(raw.get("choices") or raw.get("options"))
    qtype = str(raw.get("question_type") or raw.get("type") or ("mcq" if len(choices) >= 2 else "spr")).lower()
    if qtype not in ("mcq", "spr"):
        qtype = "mcq" if len(choices) >= 2 else "spr"

    correct = str(raw.get("correct_answer") or raw.get("answer") or "").strip()
    accepted = raw.get("accepted_answers") or ([correct] if correct else [])
    if isinstance(accepted, str):
        accepted = [x.strip() for x in re.split(r"[;,]", accepted) if x.strip()]

    raw_id = str(raw.get("id") or raw.get("question_id") or "").strip()
    if not raw_id:
        digest = hashlib.sha1(f"{domain_id}:{prompt}:{correct}".encode("utf-8")).hexdigest()[:10]
        prefix = "gem" if "gemini" in default_source else "imp"
        raw_id = f"{prefix}_{digest}"

    trap = raw.get("trap_analysis") or {}
    if not isinstance(trap, dict):
        trap = {}

    desmos_expr = raw.get("desmos_expressions") or []
    if isinstance(desmos_expr, str):
        desmos_expr = [x.strip() for x in desmos_expr.splitlines() if x.strip()]

    return {
        "id": raw_id,
        "source": str(raw.get("source") or default_source),
        "assessment": str(raw.get("assessment") or "SAT"),
        "section": section,
        "domain_id": domain_id,
        "skill": skill,
        "archetype_code": str(raw.get("archetype_code") or "").strip().upper(),
        "difficulty": difficulty,
        "question_type": qtype,
        "passage": passage,
        "prompt": prompt,
        "choices": choices,
        "correct_answer": correct.upper() if qtype == "mcq" and len(correct) == 1 else correct,
        "accepted_answers": accepted,
        "rationale": str(raw.get("rationale") or raw.get("explanation") or "").strip(),
        "trap_analysis": trap,
        "desmos_tip": str(raw.get("desmos_tip") or raw.get("desmos") or "").strip(),
        "desmos_expressions": desmos_expr,
        "rule_tag": str(raw.get("rule_tag") or skill).strip(),
        "has_visual": 0,
        "image_path": "",
        "rationale_image_path": "",
        "source_pdf": str(raw.get("source_pdf") or ""),
        "source_pages": [],
        "is_bluebook_active": 1 if raw.get("is_bluebook_active") else 0,
    }


def _extract_json_objects_from_text(text: str) -> list[dict[str, Any]]:
    """Extract question dicts from raw JSON or Gemini Markdown containing fenced ```json blocks."""
    candidates: list[str] = []
    fences = FENCED_JSON_RE.findall(text)
    if fences:
        candidates.extend(fences)
    else:
        candidates.append(text.strip())

    items: list[dict[str, Any]] = []
    for chunk in candidates:
        chunk_s = chunk.strip()
        if not chunk_s:
            continue
        # Try direct JSON parse
        parsed: Any = None
        try:
            parsed = json.loads(chunk_s)
        except json.JSONDecodeError:
            # Try locating outer [ ... ] or { ... }
            arr_m = re.search(r"(\[[\s\S]*\])", chunk_s)
            obj_m = re.search(r"(\{[\s\S]*\})", chunk_s)
            for candidate_m in (arr_m, obj_m):
                if candidate_m:
                    try:
                        parsed = json.loads(candidate_m.group(1))
                        break
                    except json.JSONDecodeError:
                        continue
        if isinstance(parsed, list):
            items.extend(x for x in parsed if isinstance(x, dict))
        elif isinstance(parsed, dict):
            if isinstance(parsed.get("questions"), list):
                items.extend(x for x in parsed["questions"] if isinstance(x, dict))
            else:
                items.append(parsed)
    return items


def import_structured_payload(
    raw_text: str,
    file_type: str,
    conn: sqlite3.Connection,
    filename: str = "pasted_input",
    default_source: str = "custom_import",
) -> dict[str, Any]:
    warnings: list[str] = []
    raw_items: list[dict[str, Any]] = []
    ft = file_type.lower().strip()

    if ft == "csv":
        reader = csv.DictReader(io.StringIO(raw_text))
        for row in reader:
            choices = []
            for lbl in ("A", "B", "C", "D"):
                val = row.get(f"choice_{lbl.lower()}") or row.get(lbl) or ""
                if val.strip():
                    choices.append({"label": lbl, "text": val.strip()})
            row_dict = dict(row)
            if choices and "choices" not in row_dict:
                row_dict["choices"] = choices
            raw_items.append(row_dict)
    else:
        raw_items = _extract_json_objects_from_text(raw_text)

    if not raw_items:
        warnings.append("No valid question objects found in input.")

    added = 0
    updated = 0
    skipped = 0
    ids: list[str] = []

    for idx, raw_item in enumerate(raw_items):
        norm = _normalize_item(raw_item, default_source=default_source)
        if not norm:
            skipped += 1
            warnings.append(f"Item #{idx + 1} skipped: missing prompt.")
            continue
        status = upsert_question(conn, norm, merge_only_missing=True)
        if status == "added":
            added += 1
        elif status == "updated":
            updated += 1
        else:
            skipped += 1
        ids.append(norm["id"])

    conn.execute(
        """
        INSERT INTO import_logs (filename, file_type, questions_added, questions_updated, questions_skipped, warnings_json, imported_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (filename, ft, added, updated, skipped, json.dumps(warnings), now_iso()),
    )

    return {
        "filename": filename,
        "format": ft,
        "total_parsed": len(raw_items),
        "added": added,
        "updated": updated,
        "skipped": skipped,
        "warnings": warnings,
        "question_ids": ids,
    }
