"""FastAPI application for SAT 1600 — unified backend & static frontend server."""

from __future__ import annotations

from contextlib import asynccontextmanager
from datetime import datetime, timezone
import json
from pathlib import Path
import random
import re
import sqlite3
from typing import Any
import urllib.error
import urllib.parse
import urllib.request
import uuid

from fastapi import FastAPI, File, Header, HTTPException, Query, Request, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from backend.archetypes import ARCHETYPE_MAP, ARCHETYPES
from backend.database import (
    ROOT_DIR,
    get_conn,
    get_media_dir,
    get_raw_pdfs_dir,
    get_settings,
    init_db,
    now_iso,
    row_to_question,
)
from backend.gemini.pack_exporter import build_domain_packs_zip_bytes, build_drill_pack_pdf_bytes
from backend.gemini.prompt_engine import (
    build_custom_gemini_quiz_prompt,
    build_master_coach_prompt,
    build_plan_block_prompt,
    build_question_prompt,
    build_session_debrief_prompt,
)
from backend.gemini.skill_exporter import build_gemini_skill_zip_bytes
from backend.ingest.cb_pdf_parser import ingest_pdf_file
from backend.ingest.structured_importer import _extract_json_objects_from_text, import_structured_payload
from backend.scoring import (
    compute_adaptive_sat_score,
    compute_domain_mastery,
    compute_projected_sat_scores,
    compute_sm2_next_review,
    grade_question,
)
from backend.seed.curriculum_data import DESMOS_TRICKS, PLAYBOOKS, VOCAB_CARDS
from backend.seed.seven_day_plan import SEVEN_DAY_PLAN
from backend.taxonomy import DOMAINS, DOMAIN_MAP, difficulty_for_bars


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(title="Open1600 API", version="3.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^(https?://(localhost|127\.0\.0\.1)(:\d+)?|https://gemini\.google\.com|https://chatgpt\.com|https://claude\.ai|chrome-extension://.*)$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(), geolocation=(), microphone=()")
    response.headers.setdefault("Cross-Origin-Opener-Policy", "same-origin-allow-popups")
    return response


# -------------------- Request Models --------------------


class DiagnosticUpdate(BaseModel):
    domains: dict[str, int] | None = None
    baseline_score: int | None = None
    baseline_correct: int | None = None
    baseline_total: int | None = None
    target_score: int | None = None
    test_date: str | None = None
    exclude_bluebook: bool | None = None
    include_non_official: bool | None = None
    practice_test_name: str | None = None


class QuestionPatch(BaseModel):
    bookmarked: bool | None = None
    user_notes: str | None = None
    gemini_notes: str | None = None
    is_bluebook_active: bool | None = None


class SessionCreate(BaseModel):
    mode: str = "practice"  # practice | exam | adaptive_mock | module_1 | module_2_hard | module_2_easy | rapid_drill | archetype_drill | domain_drill | skill_drill | mistake_review
    title: str | None = None
    section: str | None = None
    question_ids: list[str] = Field(default_factory=list)
    domain_ids: list[str] = Field(default_factory=list)
    skills: list[str] = Field(default_factory=list)
    archetype_codes: list[str] = Field(default_factory=list)
    difficulties: list[str] = Field(default_factory=list)
    sources: list[str] = Field(default_factory=list)
    exclude_bluebook: bool = True
    include_non_official: bool | None = None
    only_missed: bool = False
    only_unseen: bool = False
    bookmarked: bool = False
    official_cb_only: bool = False
    time_pressure: float = 1.0
    survival_lives: int | None = None
    limit: int = 15
    mock_scale: str = "compact"


class AnswerSubmit(BaseModel):
    question_id: str
    user_answer: str = ""
    time_spent_sec: int = 0
    eliminated: list[str] = Field(default_factory=list)
    flagged: bool = False
    mistake_reason: str = ""
    self_graded_correct: bool | None = None


class MistakeReviewReq(BaseModel):
    quality: int | None = None
    mistake_reason: str | None = None
    resolved: bool | None = None


class PlanTaskPatch(BaseModel):
    completed: bool | None = None
    notes: str | None = None


class VocabReviewReq(BaseModel):
    rating: str


class StructuredImportReq(BaseModel):
    raw_text: str
    file_type: str = "json"
    filename: str = "pasted_questions"
    source: str = "gemini_generated"


class GeminiPromptReq(BaseModel):
    kind: str = "question"  # master_coach | question | session_debrief | plan_task
    question_id: str | None = None
    mode: str = "explain"  # hint | explain | harder_questions | concept (+ legacy aliases)
    user_answer: str | None = None
    session_id: str | None = None
    task_id: str | None = None


class GeminiQuizPromptReq(BaseModel):
    archetype_codes: list[str] = Field(default_factory=list)
    section: str | None = None
    module_mode: str = "custom"  # custom | module_1 | module_2_hard | module_2_easy
    difficulties: list[str] = Field(default_factory=list)
    goal: str = "drill"
    count: int = 10


class GeminiSyncReq(BaseModel):
    raw_text: str | None = None
    title: str | None = None
    results: list[dict[str, Any]] | None = None


class GeminiNoteReq(BaseModel):
    question_id: str | None = None
    content: str
    import_questions_if_json: bool = True


class DrillPackExportReq(BaseModel):
    title: str = "SAT 1600 Practice Pack"
    section: str | None = None
    question_ids: list[str] = Field(default_factory=list)
    domain_ids: list[str] = Field(default_factory=list)
    skills: list[str] = Field(default_factory=list)
    archetype_codes: list[str] = Field(default_factory=list)
    difficulties: list[str] = Field(default_factory=list)
    only_missed: bool = False
    only_unseen: bool = False
    exclude_bluebook: bool = True
    include_non_official: bool | None = None
    include_answers: bool = True
    limit: int = 20


# -------------------- Core Computations --------------------


def compute_dashboard_payload(conn: sqlite3.Connection) -> dict[str, Any]:
    settings = get_settings(conn)
    include_non_official = settings.get("include_non_official", "false") == "true"
    exclude_bb = settings.get("exclude_bluebook", "true") == "true"

    prof_rows = {
        r["domain_id"]: dict(r)
        for r in conn.execute("SELECT * FROM diagnostic_profile").fetchall()
    }

    att_rows = conn.execute(
        """
        SELECT a.question_id, a.is_correct, a.time_spent_sec, a.attempted_at,
               q.domain_id, q.difficulty, q.archetype_code, q.section
        FROM attempts a
        JOIN questions q ON q.id = a.question_id
        ORDER BY a.attempted_at ASC
        """
    ).fetchall()
    attempts_by_domain: dict[str, list[dict[str, Any]]] = {d.id: [] for d in DOMAINS}
    attempts_by_arch: dict[str, list[dict[str, Any]]] = {a.code: [] for a in ARCHETYPES}
    rw_times: list[int] = []
    math_times: list[int] = []

    for r in att_rows:
        rd = dict(r)
        attempts_by_domain.setdefault(r["domain_id"], []).append(rd)
        if r["archetype_code"]:
            attempts_by_arch.setdefault(r["archetype_code"], []).append(rd)
        t = int(r["time_spent_sec"] or 0)
        if 0 < t <= 600:
            if r["section"] == "reading_writing":
                rw_times.append(t)
            else:
                math_times.append(t)

    active_filter_clauses = ["1=1"]
    if exclude_bb:
        active_filter_clauses.append("is_bluebook_active = 0")
    if not include_non_official:
        active_filter_clauses.append("source != 'community_hard'")
    active_where = " AND ".join(active_filter_clauses)

    q_counts_rows = conn.execute(
        f"""
        SELECT domain_id,
               COUNT(*) as total_cnt,
               SUM(CASE WHEN source IN ('college_board_qb', 'college_board_linear') THEN 1 ELSE 0 END) as imported_cnt
        FROM questions
        WHERE {active_where}
        GROUP BY domain_id
        """
    ).fetchall()
    q_counts = {
        r["domain_id"]: {"total": int(r["total_cnt"]), "imported": int(r["imported_cnt"] or 0)}
        for r in q_counts_rows
    }

    arch_counts_rows = conn.execute(
        f"""
        SELECT archetype_code, COUNT(*) as cnt
        FROM questions
        WHERE {active_where}
        GROUP BY archetype_code
        """
    ).fetchall()
    arch_counts = {r["archetype_code"]: int(r["cnt"]) for r in arch_counts_rows}

    domain_masteries: dict[str, dict[str, Any]] = {}
    domains_list: list[dict[str, Any]] = []

    for d in DOMAINS:
        base_bars = int(prof_rows.get(d.id, {}).get("baseline_bars", d.baseline_bars))
        mastery = compute_domain_mastery(base_bars, attempts_by_domain.get(d.id, []))
        domain_masteries[d.id] = mastery
        counts = q_counts.get(d.id, {"total": 0, "imported": 0})
        dom_archs = [
            {
                "code": a.code,
                "name": a.name,
                "question_count": arch_counts.get(a.code, 0),
                "attempts_count": len(attempts_by_arch.get(a.code, [])),
            }
            for a in ARCHETYPES
            if a.domain_id == d.id
        ]
        domains_list.append(
            {
                "id": d.id,
                "section": d.section,
                "name": d.name,
                "weight_pct": d.weight_pct,
                "question_range": d.question_range,
                "skills": list(d.skills),
                "archetypes": dom_archs,
                "question_count": counts["total"],
                "imported_count": counts["imported"],
                **mastery,
            }
        )

    baseline_total = int(settings.get("baseline_score", "0") or 0)
    scores = compute_projected_sat_scores(domain_masteries, baseline_total=baseline_total)

    # Archetype stats & pacing
    archetype_stats: list[dict[str, Any]] = []
    for a in ARCHETYPES:
        atts = attempts_by_arch.get(a.code, [])
        att_cnt = len(atts)
        corr_cnt = sum(1 for x in atts if x["is_correct"])
        valid_ts = [int(x["time_spent_sec"]) for x in atts if 0 < int(x["time_spent_sec"] or 0) <= 600]
        avg_t = round(sum(valid_ts) / len(valid_ts), 1) if valid_ts else None
        acc_pct = round((corr_cnt / att_cnt) * 100, 1) if att_cnt else None
        dom = DOMAIN_MAP[a.domain_id]
        archetype_stats.append(
            {
                "code": a.code,
                "domain_id": a.domain_id,
                "domain_name": dom.name,
                "section": a.section,
                "skill": a.skill,
                "name": a.name,
                "question_count": arch_counts.get(a.code, 0),
                "attempts_count": att_cnt,
                "correct_count": corr_cnt,
                "accuracy_pct": acc_pct,
                "avg_time_sec": avg_t,
            }
        )

    slowest_archetypes = sorted(
        [s for s in archetype_stats if s["avg_time_sec"] is not None],
        key=lambda x: float(x["avg_time_sec"] or 0),
        reverse=True,
    )[:4]

    pacing_summary = {
        "rw_avg_sec": round(sum(rw_times) / len(rw_times), 1) if rw_times else None,
        "rw_target_sec": 71,
        "math_avg_sec": round(sum(math_times) / len(math_times), 1) if math_times else None,
        "math_target_sec": 95,
        "slowest_archetypes": slowest_archetypes,
    }

    plan_rows = conn.execute("SELECT task_id, day_number, completed FROM plan_progress").fetchall()
    total_tasks = len(plan_rows)
    completed_tasks = sum(1 for r in plan_rows if r["completed"])
    current_day = 7
    by_day: dict[int, list[int]] = {}
    for r in plan_rows:
        by_day.setdefault(int(r["day_number"]), []).append(int(r["completed"]))
    for day_num in sorted(by_day):
        if not all(by_day[day_num]):
            current_day = day_num
            break

    now_str = now_iso()
    due_count = int(
        conn.execute(
            "SELECT COUNT(*) FROM srs_cards WHERE resolved = 0 AND next_review_at <= ?",
            (now_str,),
        ).fetchone()[0]
    )
    unresolved_count = int(
        conn.execute("SELECT COUNT(*) FROM srs_cards WHERE resolved = 0").fetchone()[0]
    )

    # Breakdown by source
    src_counts = {
        r["source"]: int(r["cnt"])
        for r in conn.execute("SELECT source, COUNT(*) as cnt FROM questions GROUP BY source").fetchall()
    }
    total_active = int(conn.execute(f"SELECT COUNT(*) FROM questions WHERE {active_where}").fetchone()[0])
    official_cb_imported = src_counts.get("college_board_qb", 0) + src_counts.get("college_board_linear", 0)
    builtin_q = src_counts.get("builtin", 0)
    community_hard_q = src_counts.get("community_hard", 0)
    gemini_gen_q = src_counts.get("gemini_generated", 0) + src_counts.get("custom_import", 0)

    roi_sorted = sorted(
        domains_list,
        key=lambda x: ((7 - x["bars"]) * x["weight_pct"], -x["bars"]),
        reverse=True,
    )
    top_roi = [
        {
            "domain_id": d["id"],
            "domain_name": d["name"],
            "bars": d["bars"],
            "weight_pct": d["weight_pct"],
            "reason": f"{d['name']} makes up {d['weight_pct']}% of its section and is currently at {d['bars']}/7 bars ({d['difficulty_label']}).",
        }
        for d in roi_sorted[:3]
    ]

    last_export = settings.get("last_skill_export_at", "")
    if last_export:
        att_since = int(
            conn.execute("SELECT COUNT(*) FROM attempts WHERE attempted_at > ?", (last_export,)).fetchone()[0]
        )
        q_since = int(
            conn.execute("SELECT COUNT(*) FROM questions WHERE created_at > ?", (last_export,)).fetchone()[0]
        )
    else:
        att_since = len(att_rows)
        q_since = total_active

    live_total = len(att_rows)
    live_correct = sum(1 for r in att_rows if r["is_correct"])
    recent_sessions = [
        dict(r)
        for r in conn.execute(
            "SELECT id, mode, title, status, started_at, completed_at, total_questions, correct_count, projected_rw, projected_math, projected_total FROM sessions ORDER BY started_at DESC LIMIT 10"
        ).fetchall()
    ]

    return {
        "scores": scores,
        "baseline": {
            "score": baseline_total,
            "correct": int(settings.get("baseline_correct", "70") or 70),
            "total": int(settings.get("baseline_total", "98") or 98),
            "practice_test_name": settings.get("practice_test_name", "Fresh Start"),
        },
        "target_score": int(settings.get("target_score", "1590") or 1590),
        "test_date": settings.get("test_date", ""),
        "exclude_bluebook": exclude_bb,
        "include_non_official": include_non_official,
        "domains": domains_list,
        "archetype_stats": archetype_stats,
        "pacing_summary": pacing_summary,
        "plan_summary": {
            "current_day": current_day,
            "completed_tasks": completed_tasks,
            "total_tasks": total_tasks,
        },
        "mistakes_summary": {
            "due_now": due_count,
            "total_unresolved": unresolved_count,
        },
        "bank_summary": {
            "total_questions": total_active,
            "total_active_questions": total_active,
            "imported_questions": official_cb_imported,
            "official_cb_imported": official_cb_imported,
            "builtin_questions": builtin_q,
            "community_hard_questions": community_hard_q,
            "gemini_generated_questions": gemini_gen_q,
        },
        "skill_sync_status": {
            "last_exported_at": last_export,
            "attempts_since_export": att_since,
            "questions_since_export": q_since,
        },
        "live_stats": {
            "total_attempts": live_total,
            "correct_attempts": live_correct,
            "incorrect_attempts": live_total - live_correct,
        },
        "top_roi": top_roi,
        "recent_sessions": recent_sessions,
    }


def _resolve_include_non_official(conn: sqlite3.Connection, explicit: bool | None) -> bool:
    if explicit is not None:
        return bool(explicit)
    return get_settings(conn).get("include_non_official", "false") == "true"


def _select_questions(
    conn: sqlite3.Connection,
    *,
    section: str | None = None,
    question_ids: list[str] | None = None,
    domain_ids: list[str] | None = None,
    skills: list[str] | None = None,
    archetype_codes: list[str] | None = None,
    difficulties: list[str] | None = None,
    sources: list[str] | None = None,
    exclude_bluebook: bool = True,
    include_non_official: bool | None = None,
    only_missed: bool = False,
    only_unseen: bool = False,
    bookmarked: bool = False,
    exclude_ids: set[str] | None = None,
    limit: int = 20,
    prefer_imported: bool = False,
) -> list[dict[str, Any]]:
    allow_non_off = _resolve_include_non_official(conn, include_non_official)
    clauses: list[str] = ["1=1"]
    params: list[Any] = []

    if section:
        clauses.append("q.section = ?")
        params.append(section)
    if question_ids:
        ph = ",".join("?" for _ in question_ids)
        clauses.append(f"q.id IN ({ph})")
        params.extend(question_ids)
    if domain_ids:
        ph = ",".join("?" for _ in domain_ids)
        clauses.append(f"q.domain_id IN ({ph})")
        params.extend(domain_ids)
    if skills:
        ph = ",".join("?" for _ in skills)
        clauses.append(f"q.skill IN ({ph})")
        params.extend(skills)
    if archetype_codes:
        ph = ",".join("?" for _ in archetype_codes)
        clauses.append(f"q.archetype_code IN ({ph})")
        params.extend(archetype_codes)
    if difficulties:
        ph = ",".join("?" for _ in difficulties)
        clauses.append(f"q.difficulty IN ({ph})")
        params.extend(difficulties)
    if sources:
        ph = ",".join("?" for _ in sources)
        clauses.append(f"q.source IN ({ph})")
        params.extend(sources)
    if exclude_bluebook:
        clauses.append("q.is_bluebook_active = 0")
    if not allow_non_off:
        clauses.append("q.source != 'community_hard'")
    if bookmarked:
        clauses.append("q.bookmarked = 1")
    if only_missed:
        clauses.append("EXISTS (SELECT 1 FROM srs_cards s WHERE s.question_id = q.id AND s.resolved = 0)")
    if only_unseen:
        clauses.append("NOT EXISTS (SELECT 1 FROM attempts a WHERE a.question_id = q.id)")

    where_sql = " AND ".join(clauses)
    rows = conn.execute(f"SELECT q.* FROM questions q WHERE {where_sql}", params).fetchall()
    items = [row_to_question(r) for r in rows]
    if exclude_ids:
        items = [x for x in items if x["id"] not in exclude_ids]

    attempted_ids = {
        r[0] for r in conn.execute("SELECT DISTINCT question_id FROM attempts").fetchall()
    }
    diff_rank = {"Easy": 0, "Medium": 1, "Hard": 2}
    random.shuffle(items)
    items.sort(
        key=lambda x: (
            0 if x["id"] not in attempted_ids else 1,
            0 if (prefer_imported and x["source"] in ("college_board_qb", "college_board_linear")) else 1,
            diff_rank.get(x["difficulty"], 1),
        )
    )
    return items[: max(1, limit)]


def _select_module_mix(
    conn: sqlite3.Connection,
    *,
    section: str,
    target_mode: str,  # module_1 | module_2_hard | module_2_easy
    exclude_bluebook: bool,
    include_non_official: bool,
    limit: int,
    sources: list[str] | None = None,
) -> list[dict[str, Any]]:
    pool = _select_questions(
        conn,
        section=section,
        sources=sources,
        exclude_bluebook=exclude_bluebook,
        include_non_official=include_non_official,
        limit=500,
    )
    easy = [q for q in pool if q["difficulty"] == "Easy"]
    med = [q for q in pool if q["difficulty"] == "Medium"]
    hard = [q for q in pool if q["difficulty"] == "Hard"]

    if target_mode == "module_1":
        want = [("Easy", 0.35), ("Medium", 0.45), ("Hard", 0.20)]
    elif target_mode == "module_2_hard":
        want = [("Hard", 0.70), ("Medium", 0.30), ("Easy", 0.0)]
    else:
        want = [("Easy", 0.65), ("Medium", 0.35), ("Hard", 0.0)]

    buckets = {"Easy": easy, "Medium": med, "Hard": hard}
    picked: list[dict[str, Any]] = []
    used: set[str] = set()
    for diff, ratio in want:
        cnt = round(limit * ratio)
        for q in buckets[diff]:
            if len(picked) >= limit or cnt <= 0:
                break
            if q["id"] not in used:
                picked.append(q)
                used.add(q["id"])
                cnt -= 1

    # Fill remainder from remaining pool honoring difficulty preference
    order = (
        hard + med + easy
        if target_mode == "module_2_hard"
        else (easy + med + hard if target_mode == "module_2_easy" else med + easy + hard)
    )
    for q in order:
        if len(picked) >= limit:
            break
        if q["id"] not in used:
            picked.append(q)
            used.add(q["id"])

    # Order Easy -> Medium -> Hard like real Digital SAT modules
    diff_rank = {"Easy": 0, "Medium": 1, "Hard": 2}
    picked.sort(key=lambda x: diff_rank.get(x["difficulty"], 1))
    return picked[:limit]


# -------------------- Health, Dashboard & Archetypes --------------------


@app.get("/api/health")
def health() -> dict[str, Any]:
    with get_conn() as conn:
        cnt = int(conn.execute("SELECT COUNT(*) FROM questions WHERE source != 'community_hard'").fetchone()[0])
    return {"status": "ok", "version": "2.0.0", "question_count": cnt}


@app.get("/api/dashboard")
def get_dashboard() -> dict[str, Any]:
    with get_conn() as conn:
        return compute_dashboard_payload(conn)


@app.get("/api/archetypes")
def list_archetypes() -> dict[str, Any]:
    with get_conn() as conn:
        dash = compute_dashboard_payload(conn)
        stats_by_code = {s["code"]: s for s in dash["archetype_stats"]}
    out = []
    for a in ARCHETYPES:
        st = stats_by_code.get(a.code, {})
        out.append(
            {
                "code": a.code,
                "domain_id": a.domain_id,
                "domain_name": DOMAIN_MAP[a.domain_id].name,
                "section": a.section,
                "skill": a.skill,
                "name": a.name,
                "how_to_spot": a.how_to_spot,
                "method": a.method,
                "desmos_shortcut": a.desmos_shortcut,
                "main_trap": a.main_trap,
                "worked_example": a.worked_example,
                "question_count": st.get("question_count", 0),
                "attempts_count": st.get("attempts_count", 0),
                "accuracy_pct": st.get("accuracy_pct"),
                "avg_time_sec": st.get("avg_time_sec"),
            }
        )
    return {"archetypes": out}


@app.put("/api/diagnostic")
def update_diagnostic(req: DiagnosticUpdate) -> dict[str, Any]:
    ts = now_iso()
    with get_conn() as conn:
        if req.domains:
            for dom_id, bars in req.domains.items():
                if dom_id not in DOMAIN_MAP:
                    raise HTTPException(status_code=400, detail=f"Unknown domain_id: {dom_id}")
                b = max(0, min(7, int(bars)))
                conn.execute(
                    """
                    INSERT INTO diagnostic_profile (domain_id, baseline_bars, baseline_label, target_bars, updated_at)
                    VALUES (?, ?, ?, 7, ?)
                    ON CONFLICT(domain_id) DO UPDATE SET
                        baseline_bars = excluded.baseline_bars,
                        baseline_label = excluded.baseline_label,
                        updated_at = excluded.updated_at
                    """,
                    (dom_id, b, difficulty_for_bars(b), ts),
                )
        kv = {
            "baseline_score": str(req.baseline_score) if req.baseline_score is not None else None,
            "baseline_correct": str(req.baseline_correct) if req.baseline_correct is not None else None,
            "baseline_total": str(req.baseline_total) if req.baseline_total is not None else None,
            "target_score": str(req.target_score) if req.target_score is not None else None,
            "test_date": req.test_date,
            "exclude_bluebook": ("true" if req.exclude_bluebook else "false") if req.exclude_bluebook is not None else None,
            "include_non_official": ("true" if req.include_non_official else "false") if req.include_non_official is not None else None,
            "practice_test_name": req.practice_test_name,
        }
        for k, v in kv.items():
            if v is not None:
                conn.execute(
                    "INSERT INTO student_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                    (k, v),
                )
        return compute_dashboard_payload(conn)


# -------------------- Question Bank & Media --------------------


@app.get("/api/questions")
def list_questions(
    section: str | None = None,
    domain_id: str | None = None,
    skill: str | None = None,
    archetype_code: str | None = None,
    difficulty: str | None = None,
    source: str | None = None,
    exclude_bluebook: bool = True,
    include_non_official: bool | None = None,
    only_missed: bool = False,
    only_unseen: bool = False,
    bookmarked: bool = False,
    has_visual: bool | None = None,
    search: str | None = None,
    limit: int = Query(50, ge=1, le=1000),
    offset: int = Query(0, ge=0),
) -> dict[str, Any]:
    with get_conn() as conn:
        allow_non_off = _resolve_include_non_official(conn, include_non_official)
        clauses = ["1=1"]
        params: list[Any] = []
        if section:
            clauses.append("q.section = ?")
            params.append(section)
        if domain_id:
            clauses.append("q.domain_id = ?")
            params.append(domain_id)
        if skill:
            clauses.append("q.skill = ?")
            params.append(skill)
        if archetype_code:
            clauses.append("q.archetype_code = ?")
            params.append(archetype_code.upper())
        if difficulty:
            clauses.append("q.difficulty = ?")
            params.append(difficulty)
        if source:
            clauses.append("q.source = ?")
            params.append(source)
        if not allow_non_off:
            clauses.append("q.source != 'community_hard'")
        if exclude_bluebook:
            clauses.append("q.is_bluebook_active = 0")
        if only_missed:
            clauses.append("EXISTS (SELECT 1 FROM srs_cards s WHERE s.question_id = q.id AND s.resolved = 0)")
        if only_unseen:
            clauses.append("NOT EXISTS (SELECT 1 FROM attempts a WHERE a.question_id = q.id)")
        if bookmarked:
            clauses.append("q.bookmarked = 1")
        if has_visual is True:
            clauses.append("q.has_visual = 1")
        if search:
            clauses.append("(q.id LIKE ? OR q.prompt LIKE ? OR q.passage LIKE ? OR q.skill LIKE ? OR q.archetype_name LIKE ? OR q.archetype_code LIKE ?)")
            like = f"%{search.strip()}%"
            params.extend([like, like, like, like, like, like])

        where_sql = " AND ".join(clauses)
        total = int(conn.execute(f"SELECT COUNT(*) FROM questions q WHERE {where_sql}", params).fetchone()[0])
        rows = conn.execute(
            f"SELECT q.* FROM questions q WHERE {where_sql} ORDER BY q.created_at DESC, q.id ASC LIMIT ? OFFSET ?",
            [*params, limit, offset],
        ).fetchall()
        items = [row_to_question(r) for r in rows]
    return {"total": total, "limit": limit, "offset": offset, "items": items}


@app.get("/api/questions/{question_id}")
def get_question_detail(question_id: str) -> dict[str, Any]:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM questions WHERE id = ?", (question_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Question not found")
        q = row_to_question(row)
        att = [
            dict(r)
            for r in conn.execute(
                "SELECT * FROM attempts WHERE question_id = ? ORDER BY attempted_at DESC",
                (question_id,),
            ).fetchall()
        ]
        srs = conn.execute("SELECT * FROM srs_cards WHERE question_id = ?", (question_id,)).fetchone()
        q["attempts"] = att
        q["srs"] = dict(srs) if srs else None
        return q


@app.patch("/api/questions/{question_id}")
def patch_question(question_id: str, req: QuestionPatch) -> dict[str, Any]:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM questions WHERE id = ?", (question_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Question not found")
        updates: dict[str, Any] = {}
        if req.bookmarked is not None:
            updates["bookmarked"] = 1 if req.bookmarked else 0
        if req.user_notes is not None:
            updates["user_notes"] = req.user_notes
        if req.gemini_notes is not None:
            updates["gemini_notes"] = req.gemini_notes
        if req.is_bluebook_active is not None:
            updates["is_bluebook_active"] = 1 if req.is_bluebook_active else 0
        if updates:
            set_sql = ", ".join(f"{k} = ?" for k in updates)
            conn.execute(f"UPDATE questions SET {set_sql} WHERE id = ?", [*updates.values(), question_id])
        updated = conn.execute("SELECT * FROM questions WHERE id = ?", (question_id,)).fetchone()
        return row_to_question(updated)


@app.get("/api/media/{filename}")
def get_media_file(filename: str) -> FileResponse:
    if not filename or "/" in filename or "\\" in filename or ".." in filename:
        raise HTTPException(status_code=400, detail="Invalid filename")
    media_dir = get_media_dir().resolve()
    target = (media_dir / filename).resolve()
    if target.parent != media_dir or not target.is_file():
        raise HTTPException(status_code=404, detail="Media file not found")
    return FileResponse(str(target), media_type="image/png")


# -------------------- Sessions, Module 1/2 Drills & Adaptive Engine --------------------


def _load_session_payload(conn: sqlite3.Connection, session_id: str) -> dict[str, Any]:
    s_row = conn.execute("SELECT * FROM sessions WHERE id = ?", (session_id,)).fetchone()
    if not s_row:
        raise HTTPException(status_code=404, detail="Session not found")
    s_dict = dict(s_row)
    cfg = json.loads(s_dict.pop("config_json", "{}") or "{}")
    q_ids: list[str] = cfg.get("question_ids", [])

    questions: list[dict[str, Any]] = []
    if q_ids:
        ph = ",".join("?" for _ in q_ids)
        q_rows = conn.execute(f"SELECT * FROM questions WHERE id IN ({ph})", q_ids).fetchall()
        by_id = {r["id"]: row_to_question(r) for r in q_rows}
        is_completed = s_dict["status"] == "completed"
        is_exam_hidden = s_dict["mode"] in ("exam", "adaptive_mock", "module_1", "module_2_hard", "module_2_easy") and not is_completed

        for qid in q_ids:
            if qid not in by_id:
                continue
            item = by_id[qid]
            if is_exam_hidden:
                item = {**item, "correct_answer": "", "accepted_answers": [], "rationale": "", "trap_analysis": {}}
            questions.append(item)

    att_rows = conn.execute(
        "SELECT * FROM attempts WHERE session_id = ? ORDER BY id ASC",
        (session_id,),
    ).fetchall()
    attempts_by_qid: dict[str, dict[str, Any]] = {}
    for a in att_rows:
        ad = dict(a)
        ad["eliminated"] = json.loads(ad.pop("eliminated_json", "[]") or "[]")
        ad["is_correct"] = bool(ad["is_correct"])
        ad["flagged"] = bool(ad["flagged"])
        attempts_by_qid[ad["question_id"]] = ad

    return {
        **s_dict,
        "config": cfg,
        "questions": questions,
        "attempts": attempts_by_qid,
    }


@app.get("/api/sessions")
def list_sessions() -> list[dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM sessions ORDER BY started_at DESC LIMIT 30").fetchall()
        out = []
        for r in rows:
            d = dict(r)
            d["config"] = json.loads(d.pop("config_json", "{}") or "{}")
            out.append(d)
        return out


@app.post("/api/sessions")
def create_session(req: SessionCreate) -> dict[str, Any]:
    sid = f"sess_{uuid.uuid4().hex[:10]}"
    ts = now_iso()

    with get_conn() as conn:
        eff_sources = (
            ["college_board_qb", "college_board_linear"]
            if req.official_cb_only
            else (req.sources or None)
        )
        allow_non_off = False if req.official_cb_only else _resolve_include_non_official(conn, req.include_non_official)
        tp = max(0.5, min(1.5, float(req.time_pressure or 1.0)))

        if req.mode == "adaptive_mock":
            rw_per_mod = 27 if req.mock_scale == "full" else 10
            math_per_mod = 22 if req.mock_scale == "full" else 8
            rw_m1_qs = _select_module_mix(
                conn,
                section="reading_writing",
                target_mode="module_1",
                exclude_bluebook=req.exclude_bluebook,
                include_non_official=allow_non_off,
                limit=rw_per_mod,
                sources=eff_sources,
            )
            if not rw_m1_qs:
                raise HTTPException(status_code=400, detail="No questions available for R&W Module 1.")
            rw_m1_ids = [q["id"] for q in rw_m1_qs]
            cfg = {
                "stage": "rw_m1",
                "mock_scale": req.mock_scale,
                "rw_per_mod": rw_per_mod,
                "math_per_mod": math_per_mod,
                "exclude_bluebook": req.exclude_bluebook,
                "include_non_official": allow_non_off,
                "official_cb_only": req.official_cb_only,
                "sources": eff_sources or [],
                "time_pressure": tp,
                "stages": {"rw_m1": rw_m1_ids, "rw_m2": [], "math_m1": [], "math_m2": []},
                "question_ids": rw_m1_ids,
                "rw_m2_hard": None,
                "math_m2_hard": None,
                "time_limit_sec": round(((32 * 60) if req.mock_scale == "full" else (12 * 60)) * tp),
            }
            title = req.title or ("Full Adaptive SAT Practice Test" if req.mock_scale == "full" else "Compact Adaptive SAT Test")
            total_q = len(rw_m1_ids)

        elif req.mode in ("module_1", "module_2_hard", "module_2_easy"):
            sec = req.section or "math"
            default_cnt = 27 if sec == "reading_writing" else 22
            want_cnt = req.limit if req.limit and req.limit != 15 else default_cnt
            qs = _select_module_mix(
                conn,
                section=sec,
                target_mode=req.mode,
                exclude_bluebook=req.exclude_bluebook,
                include_non_official=allow_non_off,
                limit=want_cnt,
                sources=eff_sources,
            )
            if not qs:
                raise HTTPException(status_code=400, detail="No questions available for this module.")
            q_ids = [q["id"] for q in qs]
            sec_label = "R&W" if sec == "reading_writing" else "Math"
            mod_label = {
                "module_1": "Module 1",
                "module_2_hard": "Module 2 (Hard)",
                "module_2_easy": "Module 2 (Standard)",
            }[req.mode]
            time_sec = (32 * 60) if sec == "reading_writing" else (35 * 60)
            if len(q_ids) < default_cnt:
                time_sec = len(q_ids) * (71 if sec == "reading_writing" else 95)
            cfg = {
                "stage": req.mode,
                "section": sec,
                "question_ids": q_ids,
                "official_cb_only": req.official_cb_only,
                "sources": eff_sources or [],
                "time_pressure": tp,
                "time_limit_sec": round(time_sec * tp),
            }
            title = req.title or f"{sec_label} {mod_label} ({len(q_ids)} Qs)"
            total_q = len(q_ids)

        else:
            diffs = req.difficulties or (["Hard"] if req.mode == "gauntlet" else None)
            only_missed_mode = bool(req.only_missed or req.mode == "mistake_review")
            explicit_ids = req.question_ids or None
            wrong_active_ids = {
                r[0] for r in conn.execute("SELECT question_id FROM srs_cards WHERE resolved = 0").fetchall()
            }
            should_weave_wrong = (
                req.mode not in ("exam", "adaptive_mock")
                and not only_missed_mode
                and not req.only_unseen
                and not explicit_ids
                and req.limit >= 4
                and len(wrong_active_ids) > 0
            )
            retry_qs: list[dict[str, Any]] = []
            if should_weave_wrong:
                retry_target = min(3, max(1, req.limit // 5))
                retry_qs = _select_questions(
                    conn,
                    section=req.section,
                    domain_ids=req.domain_ids or None,
                    skills=req.skills or None,
                    archetype_codes=req.archetype_codes or None,
                    difficulties=diffs,
                    sources=eff_sources,
                    exclude_bluebook=req.exclude_bluebook,
                    include_non_official=allow_non_off,
                    only_missed=True,
                    bookmarked=req.bookmarked,
                    limit=retry_target,
                )

            retry_id_set = {q["id"] for q in retry_qs}
            qs = _select_questions(
                conn,
                section=req.section,
                question_ids=explicit_ids,
                domain_ids=req.domain_ids or None,
                skills=req.skills or None,
                archetype_codes=req.archetype_codes or None,
                difficulties=diffs,
                sources=eff_sources,
                exclude_bluebook=req.exclude_bluebook,
                include_non_official=allow_non_off,
                only_missed=only_missed_mode,
                only_unseen=req.only_unseen,
                bookmarked=req.bookmarked,
                exclude_ids=retry_id_set or None,
                limit=max(1, req.limit - len(retry_qs)) if retry_qs else req.limit,
            )
            if not qs and req.only_unseen and not only_missed_mode and not req.official_cb_only:
                qs = _select_questions(
                    conn,
                    section=req.section,
                    question_ids=explicit_ids,
                    domain_ids=req.domain_ids or None,
                    skills=req.skills or None,
                    archetype_codes=req.archetype_codes or None,
                    difficulties=diffs,
                    sources=eff_sources,
                    exclude_bluebook=req.exclude_bluebook,
                    include_non_official=allow_non_off,
                    bookmarked=req.bookmarked,
                    exclude_ids=retry_id_set or None,
                    limit=max(1, req.limit - len(retry_qs)) if retry_qs else req.limit,
                )

            if retry_qs and qs:
                interleaved: list[dict[str, Any]] = []
                r_idx = 0
                step = max(2, len(qs) // len(retry_qs))
                for i, item in enumerate(qs):
                    interleaved.append(item)
                    if r_idx < len(retry_qs) and (i + 1) % step == 0:
                        interleaved.append(retry_qs[r_idx])
                        r_idx += 1
                while r_idx < len(retry_qs) and len(interleaved) < req.limit:
                    interleaved.append(retry_qs[r_idx])
                    r_idx += 1
                qs = interleaved[: req.limit]
            elif retry_qs and not qs:
                qs = retry_qs[: req.limit]

            if not qs:
                msg = (
                    "No wrong-pool questions match those filters right now."
                    if only_missed_mode
                    else "No questions match your selected filters."
                )
                raise HTTPException(status_code=400, detail=msg)

            q_ids = [q["id"] for q in qs]
            wrong_pool_retry_ids = [qid for qid in q_ids if qid in wrong_active_ids]
            repeated_meta: dict[str, dict[str, Any]] = {}
            if q_ids:
                ph_meta = ",".join("?" for _ in q_ids)
                hist_rows = conn.execute(
                    f"""
                    SELECT question_id, user_answer, is_correct
                    FROM attempts
                    WHERE question_id IN ({ph_meta}) AND trim(COALESCE(user_answer, '')) != ''
                    ORDER BY id ASC
                    """,
                    q_ids,
                ).fetchall()
                for hr in hist_rows:
                    qid_h = hr["question_id"]
                    prev_h = repeated_meta.get(qid_h, {"seen_count": 0, "last_correct": False, "last_answer": ""})
                    repeated_meta[qid_h] = {
                        "seen_count": int(prev_h["seen_count"]) + 1,
                        "last_correct": bool(hr["is_correct"]),
                        "last_answer": hr["user_answer"] or "",
                    }

            if req.title:
                title = req.title
            elif req.mode == "mistake_review":
                title = "Mistake Review Drill"
            elif req.mode == "rapid_drill":
                title = "Rapid Drill"
            elif req.archetype_codes and len(req.archetype_codes) == 1 and req.archetype_codes[0] in ARCHETYPE_MAP:
                a = ARCHETYPE_MAP[req.archetype_codes[0]]
                title = f"{a.code}: {a.name}"
            elif req.domain_ids and len(req.domain_ids) == 1 and req.domain_ids[0] in DOMAIN_MAP:
                title = f"{DOMAIN_MAP[req.domain_ids[0]].name} Drill"
            elif req.section == "math":
                title = "Math Drill"
            elif req.section == "reading_writing":
                title = "Reading & Writing Drill"
            else:
                title = "Custom Drill"

            time_per_q = 71 if req.section == "reading_writing" else 95
            is_timed = req.mode in ("exam", "gauntlet") or tp < 1.0
            cfg = {
                "stage": "gauntlet" if req.mode == "gauntlet" else "single",
                "section": req.section,
                "question_ids": q_ids,
                "official_cb_only": req.official_cb_only,
                "sources": eff_sources or [],
                "time_pressure": tp,
                "survival_lives": req.survival_lives,
                "time_limit_sec": max(30, round(len(q_ids) * time_per_q * tp)) if is_timed else None,
                "wrong_pool_retry_ids": wrong_pool_retry_ids,
                "repeated_meta": repeated_meta,
                "filter_snapshot": {
                    "section": req.section,
                    "domain_ids": req.domain_ids,
                    "skills": req.skills,
                    "archetype_codes": req.archetype_codes,
                    "difficulties": req.difficulties,
                    "official_cb_only": req.official_cb_only,
                    "only_missed": only_missed_mode,
                    "only_unseen": req.only_unseen,
                    "mode": req.mode,
                },
            }
            total_q = len(q_ids)

        conn.execute(
            """
            INSERT INTO sessions (id, mode, title, config_json, status, started_at, total_questions)
            VALUES (?, ?, ?, ?, 'in_progress', ?, ?)
            """,
            (sid, req.mode, title, json.dumps(cfg), ts, total_q),
        )
        return _load_session_payload(conn, sid)


@app.get("/api/sessions/{session_id}")
def get_session(session_id: str) -> dict[str, Any]:
    with get_conn() as conn:
        return _load_session_payload(conn, session_id)


@app.post("/api/sessions/{session_id}/answer")
def submit_answer(session_id: str, req: AnswerSubmit) -> dict[str, Any]:
    ts = now_iso()
    with get_conn() as conn:
        s_row = conn.execute("SELECT * FROM sessions WHERE id = ?", (session_id,)).fetchone()
        if not s_row:
            raise HTTPException(status_code=404, detail="Session not found")
        q_row = conn.execute("SELECT * FROM questions WHERE id = ?", (req.question_id,)).fetchone()
        if not q_row:
            raise HTTPException(status_code=404, detail="Question not found")
        q = row_to_question(q_row)

        if req.self_graded_correct is not None:
            is_ok = bool(req.self_graded_correct)
        else:
            is_ok = grade_question(q, req.user_answer) if req.user_answer.strip() else False
        existing_att = conn.execute(
            "SELECT id, is_correct FROM attempts WHERE session_id = ? AND question_id = ?",
            (session_id, req.question_id),
        ).fetchone()

        elim_json = json.dumps(req.eliminated)
        if existing_att:
            conn.execute(
                """
                UPDATE attempts
                SET user_answer = ?, is_correct = ?, time_spent_sec = ?, eliminated_json = ?, flagged = ?, mistake_reason = ?, attempted_at = ?
                WHERE id = ?
                """,
                (
                    req.user_answer,
                    1 if is_ok else 0,
                    req.time_spent_sec,
                    elim_json,
                    1 if req.flagged else 0,
                    req.mistake_reason,
                    ts,
                    existing_att["id"],
                ),
            )
        else:
            conn.execute(
                """
                INSERT INTO attempts (session_id, question_id, user_answer, is_correct, time_spent_sec, eliminated_json, flagged, mistake_reason, attempted_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    session_id,
                    req.question_id,
                    req.user_answer,
                    1 if is_ok else 0,
                    req.time_spent_sec,
                    elim_json,
                    1 if req.flagged else 0,
                    req.mistake_reason,
                    ts,
                ),
            )

        corr_cnt = int(
            conn.execute(
                "SELECT COUNT(*) FROM attempts WHERE session_id = ? AND is_correct = 1",
                (session_id,),
            ).fetchone()[0]
        )
        conn.execute("UPDATE sessions SET correct_count = ? WHERE id = ?", (corr_cnt, session_id))

        cleared_from_wrong_pool = False
        if req.user_answer.strip() or req.self_graded_correct is not None:
            srs_row = conn.execute("SELECT * FROM srs_cards WHERE question_id = ?", (req.question_id,)).fetchone()
            if not is_ok:
                if srs_row:
                    ease, ivl, reps, nxt = compute_sm2_next_review(srs_row["ease"], srs_row["interval_hours"], srs_row["repetitions"], 1)
                    conn.execute(
                        """
                        UPDATE srs_cards
                        SET ease = ?, interval_hours = ?, repetitions = ?, next_review_at = ?, last_quality = 1,
                            times_missed = times_missed + ?, resolved = 0
                        WHERE question_id = ?
                        """,
                        (ease, ivl, reps, nxt, 0 if existing_att else 1, req.question_id),
                    )
                else:
                    ease, ivl, reps, nxt = compute_sm2_next_review(2.3, 2.0, 0, 1)
                    conn.execute(
                        """
                        INSERT INTO srs_cards (question_id, ease, interval_hours, repetitions, next_review_at, last_quality, times_missed, resolved)
                        VALUES (?, ?, ?, ?, ?, 1, 1, 0)
                        """,
                        (req.question_id, ease, ivl, reps, nxt),
                    )
            elif srs_row and not srs_row["resolved"]:
                ease, ivl, reps, nxt = compute_sm2_next_review(srs_row["ease"], srs_row["interval_hours"], srs_row["repetitions"], 4)
                cleared_from_wrong_pool = True
                conn.execute(
                    """
                    UPDATE srs_cards
                    SET ease = ?, interval_hours = ?, repetitions = ?, next_review_at = ?, last_quality = 4, resolved = 1
                    WHERE question_id = ?
                    """,
                    (ease, ivl, reps, nxt, req.question_id),
                )

        if s_row["mode"] in ("exam", "adaptive_mock", "module_1", "module_2_hard", "module_2_easy"):
            return {"saved": True, "question_id": req.question_id}

        return {
            "saved": True,
            "question_id": req.question_id,
            "is_correct": is_ok,
            "cleared_from_wrong_pool": cleared_from_wrong_pool,
            "correct_answer": q["correct_answer"],
            "accepted_answers": q["accepted_answers"],
            "rationale": q["rationale"],
            "trap_analysis": q["trap_analysis"],
            "desmos_tip": q["desmos_tip"],
            "desmos_expressions": q["desmos_expressions"],
            "rule_tag": q["rule_tag"],
        }


@app.post("/api/sessions/{session_id}/advance-module")
def advance_adaptive_module(session_id: str) -> dict[str, Any]:
    with get_conn() as conn:
        s_row = conn.execute("SELECT * FROM sessions WHERE id = ?", (session_id,)).fetchone()
        if not s_row:
            raise HTTPException(status_code=404, detail="Session not found")
        if s_row["mode"] != "adaptive_mock":
            raise HTTPException(status_code=400, detail="Only adaptive_mock sessions have multiple modules")

        cfg = json.loads(s_row["config_json"] or "{}")
        stage = cfg.get("stage", "rw_m1")
        stages: dict[str, list[str]] = cfg.get("stages", {})
        already_used = set(cfg.get("question_ids", []))
        excl_bb = bool(cfg.get("exclude_bluebook", True))
        allow_non_off = bool(cfg.get("include_non_official", False))
        eff_sources: list[str] | None = cfg.get("sources") or None
        rw_per_mod = int(cfg.get("rw_per_mod", 10))
        math_per_mod = int(cfg.get("math_per_mod", 8))
        routing_message = ""

        def _stage_score(qids: list[str]) -> tuple[int, int]:
            if not qids:
                return 0, 0
            ph = ",".join("?" for _ in qids)
            ok = int(
                conn.execute(
                    f"SELECT COUNT(*) FROM attempts WHERE session_id = ? AND is_correct = 1 AND question_id IN ({ph})",
                    [session_id, *qids],
                ).fetchone()[0]
            )
            return ok, len(qids)

        if stage == "rw_m1":
            ok, tot = _stage_score(stages.get("rw_m1", []))
            hard = (ok / tot) >= 0.56 if tot > 0 else False
            diffs = ["Medium", "Hard"] if hard else ["Easy", "Medium"]
            next_qs = _select_questions(
                conn,
                section="reading_writing",
                difficulties=diffs,
                sources=eff_sources,
                exclude_bluebook=excl_bb,
                include_non_official=allow_non_off,
                exclude_ids=already_used,
                limit=rw_per_mod,
            )
            if len(next_qs) < rw_per_mod:
                extra = _select_questions(
                    conn,
                    section="reading_writing",
                    sources=eff_sources,
                    exclude_bluebook=excl_bb,
                    include_non_official=allow_non_off,
                    exclude_ids=already_used | {q["id"] for q in next_qs},
                    limit=rw_per_mod - len(next_qs),
                )
                next_qs.extend(extra)
            next_ids = [q["id"] for q in next_qs]
            stages["rw_m2"] = next_ids
            cfg["rw_m2_hard"] = hard
            cfg["stage"] = "rw_m2"
            cfg["question_ids"] = [*cfg["question_ids"], *next_ids]
            routing_message = (
                f"R&W Module 1: {ok}/{tot}. "
                + ("You qualified for Hard Module 2 (score ceiling 800)." if hard else "Routed to Standard Module 2.")
            )
        elif stage == "rw_m2":
            next_qs = _select_module_mix(
                conn,
                section="math",
                target_mode="module_1",
                exclude_bluebook=excl_bb,
                include_non_official=allow_non_off,
                limit=math_per_mod,
                sources=eff_sources,
            )
            # Ensure no repeats
            next_qs = [q for q in next_qs if q["id"] not in already_used]
            next_ids = [q["id"] for q in next_qs]
            stages["math_m1"] = next_ids
            cfg["stage"] = "math_m1"
            cfg["question_ids"] = [*cfg["question_ids"], *next_ids]
            cfg["time_limit_sec"] = (35 * 60) if cfg.get("mock_scale") == "full" else (14 * 60)
            routing_message = "Starting Math Module 1 — remember Bluebook Desmos defaults to Degrees."
        elif stage == "math_m1":
            ok, tot = _stage_score(stages.get("math_m1", []))
            hard = (ok / tot) >= 0.58 if tot > 0 else False
            diffs = ["Medium", "Hard"] if hard else ["Easy", "Medium"]
            next_qs = _select_questions(
                conn,
                section="math",
                difficulties=diffs,
                sources=eff_sources,
                exclude_bluebook=excl_bb,
                include_non_official=allow_non_off,
                exclude_ids=already_used,
                limit=math_per_mod,
            )
            if len(next_qs) < math_per_mod:
                extra = _select_questions(
                    conn,
                    section="math",
                    sources=eff_sources,
                    exclude_bluebook=excl_bb,
                    include_non_official=allow_non_off,
                    exclude_ids=already_used | {q["id"] for q in next_qs},
                    limit=math_per_mod - len(next_qs),
                )
                next_qs.extend(extra)
            next_ids = [q["id"] for q in next_qs]
            stages["math_m2"] = next_ids
            cfg["math_m2_hard"] = hard
            cfg["stage"] = "math_m2"
            cfg["question_ids"] = [*cfg["question_ids"], *next_ids]
            routing_message = (
                f"Math Module 1: {ok}/{tot}. "
                + ("You qualified for Hard Math Module 2 (score ceiling 800)." if hard else "Routed to Standard Math Module 2.")
            )
        else:
            raise HTTPException(status_code=400, detail="All modules already completed.")

        cfg["stages"] = stages
        conn.execute(
            "UPDATE sessions SET config_json = ?, total_questions = ? WHERE id = ?",
            (json.dumps(cfg), len(cfg["question_ids"]), session_id),
        )
        payload = _load_session_payload(conn, session_id)
        payload["routing_message"] = routing_message
        return payload


@app.post("/api/sessions/{session_id}/complete")
def complete_session(session_id: str, time_spent_sec: int = 0) -> dict[str, Any]:
    ts = now_iso()
    with get_conn() as conn:
        s_row = conn.execute("SELECT * FROM sessions WHERE id = ?", (session_id,)).fetchone()
        if not s_row:
            raise HTTPException(status_code=404, detail="Session not found")
        cfg = json.loads(s_row["config_json"] or "{}")
        q_ids = cfg.get("question_ids", [])

        att_rows = conn.execute("SELECT * FROM attempts WHERE session_id = ?", (session_id,)).fetchall()
        att_by_qid = {r["question_id"]: dict(r) for r in att_rows}
        correct_cnt = sum(1 for a in att_by_qid.values() if a["is_correct"])

        proj_rw: int | None = None
        proj_math: int | None = None
        proj_total: int | None = None
        routing_msg = ""

        if s_row["mode"] == "adaptive_mock":
            stages = cfg.get("stages", {})

            def _cnt(ids: list[str]) -> tuple[int, int]:
                return sum(1 for qid in ids if att_by_qid.get(qid, {}).get("is_correct")), len(ids)

            rw1_ok, rw1_tot = _cnt(stages.get("rw_m1", []))
            rw2_ok, rw2_tot = _cnt(stages.get("rw_m2", []))
            m1_ok, m1_tot = _cnt(stages.get("math_m1", []))
            m2_ok, m2_tot = _cnt(stages.get("math_m2", []))

            res = compute_adaptive_sat_score(
                rw1_ok,
                rw1_tot,
                rw2_ok,
                rw2_tot,
                bool(cfg.get("rw_m2_hard")),
                m1_ok,
                m1_tot,
                m2_ok,
                m2_tot,
                bool(cfg.get("math_m2_hard")),
            )
            proj_rw = res["rw_score"]
            proj_math = res["math_score"]
            proj_total = res["total_score"]
        else:
            if s_row["mode"] == "module_1" and q_ids:
                sec = cfg.get("section", "math")
                cutoff = 0.56 if sec == "reading_writing" else 0.58
                cleared = (correct_cnt / len(q_ids)) >= cutoff
                routing_msg = (
                    f"Scored {correct_cnt}/{len(q_ids)} — "
                    + ("Cleared Hard Module 2 cutoff!" if cleared else "Below Hard Module 2 cutoff — target more Medium/Hard accuracy.")
                )
            dash = compute_dashboard_payload(conn)
            proj_rw = dash["scores"]["rw_score"]
            proj_math = dash["scores"]["math_score"]
            proj_total = dash["scores"]["total_score"]

        conn.execute(
            """
            UPDATE sessions
            SET status = 'completed', completed_at = ?, total_questions = ?, correct_count = ?,
                projected_rw = ?, projected_math = ?, projected_total = ?, time_spent_sec = ?
            WHERE id = ?
            """,
            (ts, len(q_ids), correct_cnt, proj_rw, proj_math, proj_total, time_spent_sec, session_id),
        )
        payload = _load_session_payload(conn, session_id)
        if routing_msg:
            payload["routing_message"] = routing_msg
        payload["dashboard"] = compute_dashboard_payload(conn)
        return payload


# -------------------- Mistakes & SM-2 --------------------


@app.get("/api/mistakes")
def get_mistakes() -> dict[str, Any]:
    now_str = now_iso()
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT s.*, q.*,
                   (SELECT a.mistake_reason FROM attempts a WHERE a.question_id = q.id AND a.mistake_reason != '' ORDER BY a.attempted_at DESC LIMIT 1) as last_reason,
                   (SELECT a.user_answer FROM attempts a WHERE a.question_id = q.id ORDER BY a.attempted_at DESC LIMIT 1) as last_user_answer
            FROM srs_cards s
            JOIN questions q ON q.id = s.question_id
            ORDER BY s.resolved ASC, s.next_review_at ASC
            """
        ).fetchall()

        cards = []
        reason_counts: dict[str, int] = {}
        due_now = 0
        unresolved = 0
        for r in rows:
            q = row_to_question(r)
            is_due = (not r["resolved"]) and (r["next_review_at"] <= now_str)
            if not r["resolved"]:
                unresolved += 1
            if is_due:
                due_now += 1
            reason = r["last_reason"] or "untagged"
            if not r["resolved"]:
                reason_counts[reason] = reason_counts.get(reason, 0) + 1
            cards.append(
                {
                    "question": q,
                    "ease": r["ease"],
                    "interval_hours": r["interval_hours"],
                    "repetitions": r["repetitions"],
                    "next_review_at": r["next_review_at"],
                    "last_quality": r["last_quality"],
                    "times_missed": r["times_missed"],
                    "resolved": bool(r["resolved"]),
                    "is_due": is_due,
                    "last_reason": r["last_reason"] or "",
                    "last_user_answer": r["last_user_answer"] or "",
                }
            )
        return {
            "due_now": due_now,
            "total_unresolved": unresolved,
            "reason_breakdown": reason_counts,
            "cards": cards,
        }


@app.post("/api/mistakes/{question_id}/review")
def review_mistake(question_id: str, req: MistakeReviewReq) -> dict[str, Any]:
    with get_conn() as conn:
        card = conn.execute("SELECT * FROM srs_cards WHERE question_id = ?", (question_id,)).fetchone()
        if not card:
            raise HTTPException(status_code=404, detail="Mistake card not found")

        if req.mistake_reason is not None:
            latest = conn.execute(
                "SELECT id FROM attempts WHERE question_id = ? ORDER BY attempted_at DESC LIMIT 1",
                (question_id,),
            ).fetchone()
            if latest:
                conn.execute(
                    "UPDATE attempts SET mistake_reason = ? WHERE id = ?",
                    (req.mistake_reason, latest["id"]),
                )

        if req.quality is not None:
            ease, ivl, reps, nxt = compute_sm2_next_review(
                card["ease"], card["interval_hours"], card["repetitions"], req.quality
            )
            resolved = 1 if (req.resolved is True or (req.quality >= 4 and reps >= 2)) else 0
            conn.execute(
                """
                UPDATE srs_cards
                SET ease = ?, interval_hours = ?, repetitions = ?, next_review_at = ?, last_quality = ?, resolved = ?
                WHERE question_id = ?
                """,
                (ease, ivl, reps, nxt, req.quality, resolved, question_id),
            )
        elif req.resolved is not None:
            conn.execute(
                "UPDATE srs_cards SET resolved = ? WHERE question_id = ?",
                (1 if req.resolved else 0, question_id),
            )

        updated = conn.execute("SELECT * FROM srs_cards WHERE question_id = ?", (question_id,)).fetchone()
        return dict(updated)


# -------------------- 7-Day Schedule & Curriculum --------------------


@app.get("/api/plan")
def get_plan() -> dict[str, Any]:
    with get_conn() as conn:
        progress = {
            r["task_id"]: dict(r)
            for r in conn.execute("SELECT * FROM plan_progress").fetchall()
        }
    days_out = []
    for day in SEVEN_DAY_PLAN:
        tasks_out = []
        for t in day["tasks"]:
            p = progress.get(t["id"], {})
            tasks_out.append(
                {
                    **t,
                    "completed": bool(p.get("completed", 0)),
                    "completed_at": p.get("completed_at"),
                    "notes": p.get("notes", ""),
                }
            )
        done_cnt = sum(1 for t in tasks_out if t["completed"])
        days_out.append({**day, "tasks": tasks_out, "completed_count": done_cnt, "total_count": len(tasks_out)})
    return {"days": days_out}


@app.patch("/api/plan/{task_id}")
def patch_plan_task(task_id: str, req: PlanTaskPatch) -> dict[str, Any]:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM plan_progress WHERE task_id = ?", (task_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Schedule task not found")
        comp = (1 if req.completed else 0) if req.completed is not None else row["completed"]
        comp_at = (now_iso() if req.completed else None) if req.completed is not None else row["completed_at"]
        notes = req.notes if req.notes is not None else row["notes"]
        conn.execute(
            "UPDATE plan_progress SET completed = ?, completed_at = ?, notes = ? WHERE task_id = ?",
            (comp, comp_at, notes, task_id),
        )
        updated = conn.execute("SELECT * FROM plan_progress WHERE task_id = ?", (task_id,)).fetchone()
        return {**dict(updated), "completed": bool(updated["completed"])}


@app.get("/api/curriculum")
def get_curriculum() -> dict[str, Any]:
    with get_conn() as conn:
        vocab_state = {
            r["word"]: dict(r)
            for r in conn.execute("SELECT * FROM vocab_progress").fetchall()
        }
    vocab_out = []
    for card in VOCAB_CARDS:
        st = vocab_state.get(card["word"], {})
        vocab_out.append(
            {
                **card,
                "mastery_level": st.get("mastery_level", 0),
                "next_review_at": st.get("next_review_at"),
                "times_seen": st.get("times_seen", 0),
                "times_correct": st.get("times_correct", 0),
            }
        )
    return {
        "desmos_tricks": DESMOS_TRICKS,
        "playbooks": PLAYBOOKS,
        "vocab": vocab_out,
        "domains": [
            {
                "id": d.id,
                "section": d.section,
                "name": d.name,
                "weight_pct": d.weight_pct,
                "question_range": d.question_range,
                "skills": list(d.skills),
            }
            for d in DOMAINS
        ],
    }


@app.post("/api/vocab/{word}/review")
def review_vocab(word: str, req: VocabReviewReq) -> dict[str, Any]:
    quality_map = {"again": 1, "hard": 3, "good": 4, "easy": 5}
    q = quality_map.get(req.rating.lower(), 4)
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM vocab_progress WHERE word = ?", (word,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Vocab word not found")
        cur_lvl = int(row["mastery_level"])
        new_lvl = 0 if q < 3 else min(5, cur_lvl + (2 if q == 5 else 1))
        _, _, _, nxt = compute_sm2_next_review(2.3, 4.0 * max(1, cur_lvl), cur_lvl, q)
        conn.execute(
            """
            UPDATE vocab_progress
            SET mastery_level = ?, next_review_at = ?, times_seen = times_seen + 1,
                times_correct = times_correct + ?
            WHERE word = ?
            """,
            (new_lvl, nxt, 1 if q >= 3 else 0, word),
        )
        updated = conn.execute("SELECT * FROM vocab_progress WHERE word = ?", (word,)).fetchone()
        return dict(updated)


# -------------------- Ingestion (PDF, Folder Scan, JSON/CSV/Markdown) --------------------


@app.post("/api/import/pdf")
async def import_pdfs(files: list[UploadFile] = File(...)) -> dict[str, Any]:
    raw_dir = get_raw_pdfs_dir()
    media_dir = get_media_dir()
    reports: list[dict[str, Any]] = []

    with get_conn() as conn:
        for upload in files:
            safe_name = Path(upload.filename or f"upload_{uuid.uuid4().hex[:6]}.pdf").name
            safe_name = re.sub(r"[^A-Za-z0-9._-]", "_", safe_name)
            if not safe_name.lower().endswith(".pdf"):
                reports.append({"filename": safe_name, "error": "Only PDF files are supported on this endpoint."})
                continue
            dest = raw_dir / safe_name
            content = await upload.read()
            dest.write_bytes(content)
            reports.append(ingest_pdf_file(dest, conn, media_dir=media_dir))

    return {
        "files_processed": len(reports),
        "total_added": sum(r.get("added", 0) for r in reports),
        "total_updated": sum(r.get("updated", 0) for r in reports),
        "total_skipped": sum(r.get("skipped", 0) for r in reports),
        "reports": reports,
    }


@app.post("/api/import/scan-folder")
def scan_raw_pdfs_folder() -> dict[str, Any]:
    raw_dir = get_raw_pdfs_dir()
    media_dir = get_media_dir()
    reports: list[dict[str, Any]] = []
    with get_conn() as conn:
        for p in sorted(raw_dir.iterdir()):
            if p.suffix.lower() == ".pdf" and p.is_file():
                reports.append(ingest_pdf_file(p, conn, media_dir=media_dir))
            elif p.suffix.lower() in (".json", ".csv") and p.is_file():
                reports.append(
                    import_structured_payload(
                        p.read_text(encoding="utf-8", errors="ignore"),
                        p.suffix.lower().lstrip("."),
                        conn,
                        filename=p.name,
                    )
                )
    return {
        "files_processed": len(reports),
        "total_added": sum(r.get("added", 0) for r in reports),
        "total_updated": sum(r.get("updated", 0) for r in reports),
        "reports": reports,
    }


@app.post("/api/import/structured")
def import_structured(req: StructuredImportReq) -> dict[str, Any]:
    with get_conn() as conn:
        return import_structured_payload(
            req.raw_text,
            req.file_type,
            conn,
            filename=req.filename,
            default_source=req.source,
        )


@app.get("/api/import/logs")
def get_import_logs() -> list[dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM import_logs ORDER BY id DESC LIMIT 30").fetchall()
        return [
            {**dict(r), "warnings": json.loads(r["warnings_json"] or "[]")}
            for r in rows
        ]


# -------------------- Gemini Web Free Integration & Two-Way Sync --------------------


def _sync_gemini_results(conn: sqlite3.Connection, title: str, results: list[dict[str, Any]]) -> dict[str, Any]:
    ts = now_iso()
    sid = f"gem_{uuid.uuid4().hex[:10]}"
    matched_qids: list[str] = []
    correct_cnt = 0

    for item in results:
        qid = str(item.get("question_id") or "").strip()
        is_ok = bool(item.get("is_correct"))
        if is_ok:
            correct_cnt += 1
        if not qid:
            continue
        exists = conn.execute("SELECT id FROM questions WHERE id = ?", (qid,)).fetchone()
        if exists:
            matched_qids.append(qid)

    conn.execute(
        """
        INSERT INTO sessions (id, mode, title, config_json, status, started_at, completed_at, total_questions, correct_count)
        VALUES (?, 'gemini_web', ?, ?, 'completed', ?, ?, ?, ?)
        """,
        (sid, title or "Gemini Web Practice Session", json.dumps({"question_ids": matched_qids}), ts, ts, len(results), correct_cnt),
    )

    synced_attempts = 0
    mistakes_added = 0
    for item in results:
        qid = str(item.get("question_id") or "").strip()
        if not qid or qid not in matched_qids:
            continue
        is_ok = bool(item.get("is_correct"))
        u_ans = str(item.get("user_answer") or "").strip()
        t_sec = int(item.get("time_spent_sec") or 0)
        reason = str(item.get("mistake_reason") or "").strip()
        conn.execute(
            """
            INSERT INTO attempts (session_id, question_id, user_answer, is_correct, time_spent_sec, eliminated_json, flagged, mistake_reason, attempted_at)
            VALUES (?, ?, ?, ?, ?, '[]', 0, ?, ?)
            """,
            (sid, qid, u_ans, 1 if is_ok else 0, t_sec, reason, ts),
        )
        synced_attempts += 1
        srs_row = conn.execute("SELECT * FROM srs_cards WHERE question_id = ?", (qid,)).fetchone()
        if not is_ok:
            mistakes_added += 1
            if srs_row:
                ease, ivl, reps, nxt = compute_sm2_next_review(srs_row["ease"], srs_row["interval_hours"], srs_row["repetitions"], 1)
                conn.execute(
                    "UPDATE srs_cards SET ease=?, interval_hours=?, repetitions=?, next_review_at=?, last_quality=1, times_missed=times_missed+1, resolved=0 WHERE question_id=?",
                    (ease, ivl, reps, nxt, qid),
                )
            else:
                ease, ivl, reps, nxt = compute_sm2_next_review(2.3, 2.0, 0, 1)
                conn.execute(
                    "INSERT INTO srs_cards (question_id, ease, interval_hours, repetitions, next_review_at, last_quality, times_missed, resolved) VALUES (?, ?, ?, ?, ?, 1, 1, 0)",
                    (qid, ease, ivl, reps, nxt),
                )
        elif srs_row and not srs_row["resolved"]:
            ease, ivl, reps, nxt = compute_sm2_next_review(srs_row["ease"], srs_row["interval_hours"], srs_row["repetitions"], 4)
            conn.execute(
                "UPDATE srs_cards SET ease=?, interval_hours=?, repetitions=?, next_review_at=?, last_quality=4, resolved=? WHERE question_id=?",
                (ease, ivl, reps, nxt, 1 if reps >= 2 else 0, qid),
            )

    dash = compute_dashboard_payload(conn)
    conn.execute(
        "UPDATE sessions SET projected_rw=?, projected_math=?, projected_total=? WHERE id=?",
        (dash["scores"]["rw_score"], dash["scores"]["math_score"], dash["scores"]["total_score"], sid),
    )
    return {
        "type": "synced_session",
        "session_id": sid,
        "total_results": len(results),
        "synced_attempts": synced_attempts,
        "mistakes_added": mistakes_added,
        "dashboard": dash,
    }


@app.post("/api/gemini/prompt")
def generate_gemini_prompt(req: GeminiPromptReq) -> dict[str, Any]:
    with get_conn() as conn:
        dash = compute_dashboard_payload(conn)

        if req.kind == "master_coach":
            return {"prompt": build_master_coach_prompt(dash), "kind": "master_coach"}

        if req.kind == "session_debrief":
            if not req.session_id:
                raise HTTPException(status_code=400, detail="session_id is required for session_debrief")
            sess = _load_session_payload(conn, req.session_id)
            missed = []
            for q in sess["questions"]:
                att = sess["attempts"].get(q["id"])
                if not att or not att["is_correct"]:
                    q_full_row = conn.execute("SELECT * FROM questions WHERE id = ?", (q["id"],)).fetchone()
                    q_full = row_to_question(q_full_row) if q_full_row else q
                    q_full["user_answer"] = att["user_answer"] if att else ""
                    missed.append(q_full)
            return {
                "prompt": build_session_debrief_prompt(sess, missed, dash),
                "kind": "session_debrief",
            }

        if req.kind == "plan_task":
            target_day = None
            target_task = None
            for day in SEVEN_DAY_PLAN:
                for task in day["tasks"]:
                    if task["id"] == req.task_id:
                        target_day = day
                        target_task = task
                        break
            if not target_day or not target_task:
                raise HTTPException(status_code=404, detail="Schedule task not found")
            return {
                "prompt": build_plan_block_prompt(target_day, target_task, dash),
                "kind": "plan_task",
            }

        if not req.question_id:
            raise HTTPException(status_code=400, detail="question_id is required")
        q_row = conn.execute("SELECT * FROM questions WHERE id = ?", (req.question_id,)).fetchone()
        if not q_row:
            raise HTTPException(status_code=404, detail="Question not found")
        q = row_to_question(q_row)
        return {
            "prompt": build_question_prompt(q, req.mode, user_answer=req.user_answer, dashboard_data=dash),
            "kind": "question",
            "mode": req.mode,
        }


@app.post("/api/gemini/quiz-prompt")
def generate_custom_quiz_prompt(req: GeminiQuizPromptReq) -> dict[str, Any]:
    with get_conn() as conn:
        dash = compute_dashboard_payload(conn)
    prompt = build_custom_gemini_quiz_prompt(
        dash,
        archetype_codes=req.archetype_codes,
        section=req.section,
        module_mode=req.module_mode,
        difficulties=req.difficulties,
        goal=req.goal,
        count=req.count,
    )
    return {"prompt": prompt}


@app.post("/api/gemini/sync-session")
def sync_gemini_session(req: GeminiSyncReq) -> dict[str, Any]:
    results: list[dict[str, Any]] = []
    title = req.title or "Gemini Web Practice Session"

    if req.results is not None:
        results = req.results
    elif req.raw_text:
        objs = _extract_json_objects_from_text(req.raw_text)
        for obj in objs:
            if obj.get("type") == "SAT1600_SYNC" or isinstance(obj.get("results"), list):
                title = obj.get("title") or title
                results.extend(obj.get("results") or [])
            elif "question_id" in obj or "is_correct" in obj:
                results.append(obj)

    if not results:
        raise HTTPException(status_code=400, detail="No valid SAT1600_SYNC results found in input.")

    with get_conn() as conn:
        return _sync_gemini_results(conn, title, results)


@app.post("/api/gemini/import-note")
def import_gemini_note(req: GeminiNoteReq) -> dict[str, Any]:
    with get_conn() as conn:
        # Check for SAT1600_SYNC payload first
        if "SAT1600_SYNC" in req.content or '"results"' in req.content:
            objs = _extract_json_objects_from_text(req.content)
            sync_objs = [o for o in objs if o.get("type") == "SAT1600_SYNC" or isinstance(o.get("results"), list)]
            if sync_objs:
                title = sync_objs[0].get("title") or "Gemini Web Practice Session"
                res_list = []
                for so in sync_objs:
                    res_list.extend(so.get("results") or [])
                if res_list:
                    return _sync_gemini_results(conn, title, res_list)

        if req.import_questions_if_json and ("```json" in req.content.lower() or (req.content.strip().startswith("[") and '"prompt"' in req.content)):
            res = import_structured_payload(
                req.content,
                file_type="markdown",
                conn=conn,
                filename="gemini_web_clip",
                default_source="gemini_generated",
            )
            if res["added"] > 0 or res["updated"] > 0:
                return {"type": "imported_questions", **res}

        if req.question_id:
            row = conn.execute("SELECT gemini_notes FROM questions WHERE id = ?", (req.question_id,)).fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Question not found")
            prev = (row["gemini_notes"] or "").strip()
            combined = f"{prev}\n\n---\n{req.content.strip()}".strip() if prev else req.content.strip()
            conn.execute("UPDATE questions SET gemini_notes = ? WHERE id = ?", (combined, req.question_id))
            return {"type": "question_note_saved", "question_id": req.question_id}

        prev_row = conn.execute("SELECT value FROM student_settings WHERE key = 'gemini_scratch_notes'").fetchone()
        prev_txt = prev_row["value"] if prev_row else ""
        stamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
        updated_txt = f"[{stamp}]\n{req.content.strip()}\n\n{prev_txt}".strip()[:25000]
        conn.execute(
            "INSERT INTO student_settings (key, value) VALUES ('gemini_scratch_notes', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            (updated_txt,),
        )
        return {"type": "scratch_note_saved"}


@app.post("/api/ai-proxy")
def local_byok_ai_proxy(
    payload: dict[str, Any],
    x_user_api_key: str = Header(default="", alias="X-User-API-Key"),
) -> Response:
    """Stateless zero-logging BYOK proxy matching Vercel's /api/ai-proxy serverless function."""
    key = x_user_api_key.strip()
    if not key or len(key) < 10 or len(key) > 512:
        raise HTTPException(status_code=400, detail="Missing or malformed X-User-API-Key header.")

    provider = str(payload.get("provider") or "").strip().lower()
    model = str(payload.get("model") or "").strip()
    system_prompt = str(payload.get("systemPrompt") or "")
    user_prompt = str(payload.get("userPrompt") or "")
    if not user_prompt:
        raise HTTPException(status_code=400, detail="userPrompt is required.")
    temperature = max(0.0, min(1.5, float(payload.get("temperature") or 0.4)))
    max_tokens = max(64, min(4096, int(payload.get("maxTokens") or 2048)))

    try:
        if provider == "gemini":
            target_model = urllib.parse.quote(model or "gemini-2.5-flash", safe="")
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{target_model}:generateContent"
            body_obj: dict[str, Any] = {
                "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
                "generationConfig": {"temperature": temperature, "maxOutputTokens": max_tokens},
            }
            if system_prompt:
                body_obj["systemInstruction"] = {"parts": [{"text": system_prompt}]}
            req = urllib.request.Request(
                url,
                data=json.dumps(body_obj).encode("utf-8"),
                headers={"Content-Type": "application/json", "x-goog-api-key": key},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=45) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
            text = "\n".join(p.get("text", "") for p in parts).strip()
        elif provider == "openai":
            msgs = ([{"role": "system", "content": system_prompt}] if system_prompt else []) + [
                {"role": "user", "content": user_prompt}
            ]
            req = urllib.request.Request(
                "https://api.openai.com/v1/chat/completions",
                data=json.dumps(
                    {
                        "model": model or "gpt-4.1-mini",
                        "temperature": temperature,
                        "max_tokens": max_tokens,
                        "messages": msgs,
                    }
                ).encode("utf-8"),
                headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=45) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            text = (data.get("choices", [{}])[0].get("message", {}).get("content") or "").strip()
        elif provider == "anthropic":
            body_obj = {
                "model": model or "claude-sonnet-4-20250514",
                "max_tokens": max_tokens,
                "temperature": temperature,
                "messages": [{"role": "user", "content": user_prompt}],
            }
            if system_prompt:
                body_obj["system"] = system_prompt
            req = urllib.request.Request(
                "https://api.anthropic.com/v1/messages",
                data=json.dumps(body_obj).encode("utf-8"),
                headers={
                    "Content-Type": "application/json",
                    "x-api-key": key,
                    "anthropic-version": "2023-06-01",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=45) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            text = "\n".join(c.get("text", "") for c in data.get("content", []) if c.get("type") == "text").strip()
        else:
            raise HTTPException(status_code=400, detail="Unsupported provider. Expected gemini, openai, or anthropic.")
    except urllib.error.HTTPError as exc:
        err_txt = exc.read().decode("utf-8", errors="ignore")[:400]
        return JSONResponse({"error": err_txt or f"Upstream error {exc.code}"}, status_code=exc.code)
    except HTTPException:
        raise
    except Exception:
        return JSONResponse({"error": "Upstream AI provider request failed."}, status_code=502)

    return JSONResponse(
        {"text": text, "provider": provider, "model": model},
        headers={"Cache-Control": "no-store, no-cache, must-revalidate", "Referrer-Policy": "no-referrer"},
    )


@app.get("/api/gemini/export/skill-zip")
def export_gemini_skill_zip(
    include_non_official: bool | None = None,
    timeframe_days: int = Query(7, ge=7, le=30),
    platform: str = Query("gemini"),
) -> Response:
    with get_conn() as conn:
        dash = compute_dashboard_payload(conn)
        raw = build_gemini_skill_zip_bytes(
            conn,
            dash,
            include_non_official=include_non_official,
            timeframe_days=timeframe_days,
            platform=platform,
        )
        conn.execute(
            "INSERT INTO student_settings (key, value) VALUES ('last_skill_export_at', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            (now_iso(),),
        )
    slug_map = {
        "gemini": "open1600-gemini-skill.zip",
        "claude": "open1600-claude-project.zip",
        "chatgpt": "open1600-chatgpt-kit.zip",
    }
    filename = slug_map.get(platform, "open1600-skill.zip")
    return Response(
        content=raw,
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@app.get("/api/gemini/export/domain-packs")
def export_domain_packs_zip(include_non_official: bool | None = None) -> Response:
    with get_conn() as conn:
        dash = compute_dashboard_payload(conn)
        raw = build_domain_packs_zip_bytes(
            conn,
            dash,
            raw_pdfs_dir=get_raw_pdfs_dir(),
            include_non_official=include_non_official,
        )
    return Response(
        content=raw,
        media_type="application/zip",
        headers={"Content-Disposition": 'attachment; filename="sat-8-domain-packs.zip"'},
    )


@app.post("/api/gemini/export/drill-pack")
def export_drill_pack_pdf(req: DrillPackExportReq) -> Response:
    with get_conn() as conn:
        qs = _select_questions(
            conn,
            section=req.section,
            domain_ids=req.domain_ids or None,
            skills=req.skills or None,
            archetype_codes=req.archetype_codes or None,
            difficulties=req.difficulties or None,
            exclude_bluebook=req.exclude_bluebook,
            include_non_official=req.include_non_official,
            only_missed=req.only_missed,
            only_unseen=req.only_unseen,
            limit=req.limit,
        )
        if not qs:
            raise HTTPException(status_code=400, detail="No questions matched for drill pack export.")
        raw = build_drill_pack_pdf_bytes(
            conn,
            qs,
            title=req.title,
            include_answers=req.include_answers,
            raw_pdfs_dir=get_raw_pdfs_dir(),
        )
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", req.title).strip("_").lower()[:40] or "sat_drill_pack"
    return Response(
        content=raw,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{slug}.pdf"'},
    )


# -------------------- Static Frontend Mounting --------------------

FRONTEND_DIST = ROOT_DIR / "frontend" / "dist"
if (FRONTEND_DIST / "index.html").is_file():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            return JSONResponse({"detail": "Not found"}, status_code=404)
        cand = (FRONTEND_DIST / full_path).resolve()
        if full_path and cand.is_file() and str(cand).startswith(str(FRONTEND_DIST.resolve())):
            return FileResponse(str(cand))
        return FileResponse(str(FRONTEND_DIST / "index.html"))
