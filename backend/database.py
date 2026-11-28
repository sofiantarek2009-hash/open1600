"""SQLite persistence layer with WAL mode, safe idempotent migrations, and seed loading."""

from __future__ import annotations

from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import sqlite3
from typing import Any, Iterator

from backend.archetypes import classify_archetype, classify_module_tier
from backend.taxonomy import DOMAINS, DOMAIN_MAP

ROOT_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DATA_DIR = ROOT_DIR / "data"
DEFAULT_DB_PATH = DEFAULT_DATA_DIR / "sat1600.db"
MEDIA_DIR = DEFAULT_DATA_DIR / "media"
RAW_PDFS_DIR = ROOT_DIR / "raw_pdfs"


def get_db_path() -> Path:
    override = os.environ.get("SAT1600_DB_PATH")
    return Path(override) if override else DEFAULT_DB_PATH


def get_media_dir() -> Path:
    override = os.environ.get("SAT1600_MEDIA_DIR")
    d = Path(override) if override else MEDIA_DIR
    d.mkdir(parents=True, exist_ok=True)
    return d


def get_raw_pdfs_dir() -> Path:
    override = os.environ.get("SAT1600_RAW_PDFS_DIR")
    d = Path(override) if override else RAW_PDFS_DIR
    d.mkdir(parents=True, exist_ok=True)
    return d


@contextmanager
def get_conn(db_path: Path | None = None) -> Iterator[sqlite3.Connection]:
    path = db_path or get_db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(path), check_same_thread=False, timeout=30.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS questions (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL DEFAULT 'builtin',
    assessment TEXT NOT NULL DEFAULT 'SAT',
    section TEXT NOT NULL,
    domain_id TEXT NOT NULL,
    skill TEXT NOT NULL,
    archetype_code TEXT NOT NULL DEFAULT '',
    archetype_name TEXT NOT NULL DEFAULT '',
    module_tier TEXT NOT NULL DEFAULT 'both',
    difficulty TEXT NOT NULL DEFAULT 'Medium',
    question_type TEXT NOT NULL DEFAULT 'mcq',
    passage TEXT NOT NULL DEFAULT '',
    prompt TEXT NOT NULL,
    choices_json TEXT NOT NULL DEFAULT '[]',
    correct_answer TEXT NOT NULL,
    accepted_answers_json TEXT NOT NULL DEFAULT '[]',
    rationale TEXT NOT NULL DEFAULT '',
    trap_analysis_json TEXT NOT NULL DEFAULT '{}',
    desmos_tip TEXT NOT NULL DEFAULT '',
    desmos_expressions_json TEXT NOT NULL DEFAULT '[]',
    rule_tag TEXT NOT NULL DEFAULT '',
    has_visual INTEGER NOT NULL DEFAULT 0,
    image_path TEXT NOT NULL DEFAULT '',
    rationale_image_path TEXT NOT NULL DEFAULT '',
    source_pdf TEXT NOT NULL DEFAULT '',
    source_pages_json TEXT NOT NULL DEFAULT '[]',
    is_bluebook_active INTEGER NOT NULL DEFAULT 0,
    bookmarked INTEGER NOT NULL DEFAULT 0,
    user_notes TEXT NOT NULL DEFAULT '',
    gemini_notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_questions_domain ON questions(domain_id, difficulty);
CREATE INDEX IF NOT EXISTS idx_questions_section ON questions(section, domain_id);
CREATE INDEX IF NOT EXISTS idx_questions_source ON questions(source);

CREATE TABLE IF NOT EXISTS diagnostic_profile (
    domain_id TEXT PRIMARY KEY,
    baseline_bars INTEGER NOT NULL,
    baseline_label TEXT NOT NULL,
    target_bars INTEGER NOT NULL DEFAULT 7,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS student_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    mode TEXT NOT NULL,
    title TEXT NOT NULL,
    config_json TEXT NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'in_progress',
    started_at TEXT NOT NULL,
    completed_at TEXT,
    total_questions INTEGER NOT NULL DEFAULT 0,
    correct_count INTEGER NOT NULL DEFAULT 0,
    projected_rw INTEGER,
    projected_math INTEGER,
    projected_total INTEGER,
    time_spent_sec INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    user_answer TEXT NOT NULL DEFAULT '',
    is_correct INTEGER NOT NULL DEFAULT 0,
    time_spent_sec INTEGER NOT NULL DEFAULT 0,
    eliminated_json TEXT NOT NULL DEFAULT '[]',
    flagged INTEGER NOT NULL DEFAULT 0,
    mistake_reason TEXT NOT NULL DEFAULT '',
    attempted_at TEXT NOT NULL,
    FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_attempts_session ON attempts(session_id);
CREATE INDEX IF NOT EXISTS idx_attempts_question ON attempts(question_id);

CREATE TABLE IF NOT EXISTS srs_cards (
    question_id TEXT PRIMARY KEY,
    ease REAL NOT NULL DEFAULT 2.3,
    interval_hours REAL NOT NULL DEFAULT 2.0,
    repetitions INTEGER NOT NULL DEFAULT 0,
    next_review_at TEXT NOT NULL,
    last_quality INTEGER NOT NULL DEFAULT 1,
    times_missed INTEGER NOT NULL DEFAULT 1,
    resolved INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS plan_progress (
    task_id TEXT PRIMARY KEY,
    day_number INTEGER NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0,
    completed_at TEXT,
    notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS vocab_progress (
    word TEXT PRIMARY KEY,
    mastery_level INTEGER NOT NULL DEFAULT 0,
    next_review_at TEXT NOT NULL,
    times_seen INTEGER NOT NULL DEFAULT 0,
    times_correct INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS import_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT NOT NULL,
    file_type TEXT NOT NULL,
    questions_added INTEGER NOT NULL DEFAULT 0,
    questions_updated INTEGER NOT NULL DEFAULT 0,
    questions_skipped INTEGER NOT NULL DEFAULT 0,
    warnings_json TEXT NOT NULL DEFAULT '[]',
    imported_at TEXT NOT NULL
);
"""


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _ensure_migrations(conn: sqlite3.Connection) -> None:
    """Safely migrate existing SQLite files to include archetype & module_tier columns."""
    cols = {r["name"] for r in conn.execute("PRAGMA table_info(questions)").fetchall()}
    if "archetype_code" not in cols:
        conn.execute("ALTER TABLE questions ADD COLUMN archetype_code TEXT NOT NULL DEFAULT ''")
    if "archetype_name" not in cols:
        conn.execute("ALTER TABLE questions ADD COLUMN archetype_name TEXT NOT NULL DEFAULT ''")
    if "module_tier" not in cols:
        conn.execute("ALTER TABLE questions ADD COLUMN module_tier TEXT NOT NULL DEFAULT 'both'")
    conn.execute("CREATE INDEX IF NOT EXISTS idx_questions_archetype ON questions(archetype_code)")


def row_to_question(row: sqlite3.Row) -> dict[str, Any]:
    d = dict(row)
    d["choices"] = json.loads(d.pop("choices_json", "[]") or "[]")
    d["accepted_answers"] = json.loads(d.pop("accepted_answers_json", "[]") or "[]")
    d["trap_analysis"] = json.loads(d.pop("trap_analysis_json", "{}") or "{}")
    d["desmos_expressions"] = json.loads(d.pop("desmos_expressions_json", "[]") or "[]")
    d["source_pages"] = json.loads(d.pop("source_pages_json", "[]") or "[]")
    d["has_visual"] = bool(d.get("has_visual"))
    d["is_bluebook_active"] = bool(d.get("is_bluebook_active"))
    d["bookmarked"] = bool(d.get("bookmarked"))
    d["is_non_official"] = d.get("source") == "community_hard"
    dom = DOMAIN_MAP.get(d["domain_id"])
    d["domain_name"] = dom.name if dom else d["domain_id"]
    if not d.get("archetype_code"):
        code, name = classify_archetype(d)
        d["archetype_code"] = code
        d["archetype_name"] = name
    if not d.get("module_tier"):
        d["module_tier"] = classify_module_tier(d.get("difficulty", "Medium"))
    return d


def upsert_question(
    conn: sqlite3.Connection,
    q: dict[str, Any],
    merge_only_missing: bool = True,
    refresh_enrichment: bool = False,
) -> str:
    """
    Insert a question or smartly merge missing fields without erasing user notes/bookmarks.
    When refresh_enrichment=True (for built-in seed updates), updates rationale, desmos_tip,
    desmos_expressions, archetype_code/name, and module_tier without altering prompts/answers.
    """
    qid = str(q["id"]).strip()
    existing = conn.execute("SELECT * FROM questions WHERE id = ?", (qid,)).fetchone()
    ts = q.get("created_at") or now_iso()

    arch_code = q.get("archetype_code") or ""
    arch_name = q.get("archetype_name") or ""
    if not arch_code or not arch_name:
        arch_code, arch_name = classify_archetype(q)
    module_tier = q.get("module_tier") or classify_module_tier(q.get("difficulty", "Medium"))

    choices_json = json.dumps(q.get("choices") or [], ensure_ascii=False)
    accepted_json = json.dumps(q.get("accepted_answers") or [], ensure_ascii=False)
    trap_json = json.dumps(q.get("trap_analysis") or {}, ensure_ascii=False)
    desmos_json = json.dumps(q.get("desmos_expressions") or [], ensure_ascii=False)
    pages_json = json.dumps(q.get("source_pages") or [], ensure_ascii=False)

    if not existing:
        conn.execute(
            """
            INSERT INTO questions (
                id, source, assessment, section, domain_id, skill,
                archetype_code, archetype_name, module_tier,
                difficulty, question_type,
                passage, prompt, choices_json, correct_answer, accepted_answers_json,
                rationale, trap_analysis_json, desmos_tip, desmos_expressions_json, rule_tag,
                has_visual, image_path, rationale_image_path, source_pdf, source_pages_json,
                is_bluebook_active, bookmarked, user_notes, gemini_notes, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                qid,
                q.get("source", "builtin"),
                q.get("assessment", "SAT"),
                q["section"],
                q["domain_id"],
                q["skill"],
                arch_code,
                arch_name,
                module_tier,
                q.get("difficulty", "Medium"),
                q.get("question_type", "mcq"),
                q.get("passage", ""),
                q["prompt"],
                choices_json,
                str(q.get("correct_answer", "")),
                accepted_json,
                q.get("rationale", ""),
                trap_json,
                q.get("desmos_tip", ""),
                desmos_json,
                q.get("rule_tag", ""),
                1 if q.get("has_visual") else 0,
                q.get("image_path", ""),
                q.get("rationale_image_path", ""),
                q.get("source_pdf", ""),
                pages_json,
                1 if q.get("is_bluebook_active") else 0,
                1 if q.get("bookmarked") else 0,
                q.get("user_notes", ""),
                q.get("gemini_notes", ""),
                ts,
            ),
        )
        return "added"

    if refresh_enrichment:
        conn.execute(
            """
            UPDATE questions
            SET archetype_code = ?, archetype_name = ?, module_tier = ?,
                rationale = ?, desmos_tip = ?, desmos_expressions_json = ?, trap_analysis_json = ?
            WHERE id = ?
            """,
            (
                arch_code,
                arch_name,
                module_tier,
                q.get("rationale", ""),
                q.get("desmos_tip", ""),
                desmos_json,
                trap_json,
                qid,
            ),
        )
        return "updated"

    if not merge_only_missing:
        return "skipped"

    updates: dict[str, Any] = {}
    if not existing["correct_answer"] and q.get("correct_answer"):
        updates["correct_answer"] = str(q["correct_answer"])
    if (not existing["accepted_answers_json"] or existing["accepted_answers_json"] == "[]") and q.get("accepted_answers"):
        updates["accepted_answers_json"] = accepted_json
    if not existing["rationale"] and q.get("rationale"):
        updates["rationale"] = q["rationale"]
    if not existing["image_path"] and q.get("image_path"):
        updates["image_path"] = q["image_path"]
    if not existing["rationale_image_path"] and q.get("rationale_image_path"):
        updates["rationale_image_path"] = q.get("rationale_image_path")
    if not existing["passage"] and q.get("passage"):
        updates["passage"] = q["passage"]
    if (not existing["choices_json"] or existing["choices_json"] == "[]") and q.get("choices"):
        updates["choices_json"] = choices_json
    if not existing["desmos_tip"] and q.get("desmos_tip"):
        updates["desmos_tip"] = q["desmos_tip"]
    if not existing["archetype_code"] and arch_code:
        updates["archetype_code"] = arch_code
        updates["archetype_name"] = arch_name
    if q.get("has_visual") and not existing["has_visual"]:
        updates["has_visual"] = 1

    if not updates:
        return "skipped"

    set_clause = ", ".join(f"{k} = ?" for k in updates)
    conn.execute(
        f"UPDATE questions SET {set_clause} WHERE id = ?",
        [*updates.values(), qid],
    )
    return "updated"


def init_db(db_path: Path | None = None, seed: bool = True) -> None:
    with get_conn(db_path) as conn:
        conn.executescript(SCHEMA_SQL)
        _ensure_migrations(conn)
        ts = now_iso()

        existing_prof = conn.execute("SELECT COUNT(*) FROM diagnostic_profile").fetchone()[0]
        if existing_prof == 0:
            for d in DOMAINS:
                conn.execute(
                    """
                    INSERT OR IGNORE INTO diagnostic_profile
                    (domain_id, baseline_bars, baseline_label, target_bars, updated_at)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    (d.id, d.baseline_bars, d.baseline_difficulty, 7, ts),
                )

        default_test_date = (datetime.now(timezone.utc) + timedelta(days=7)).date().isoformat()
        defaults = {
            "test_date": default_test_date,
            "baseline_score": "1120",
            "baseline_correct": "70",
            "baseline_total": "98",
            "target_score": "1590",
            "exclude_bluebook": "true",
            "include_non_official": "false",
            "last_skill_export_at": "",
            "practice_test_name": "SAT Practice 4",
        }
        for k, v in defaults.items():
            conn.execute(
                "INSERT OR IGNORE INTO student_settings (key, value) VALUES (?, ?)",
                (k, v),
            )

    if seed:
        seed_initial_data(db_path)


def seed_initial_data(db_path: Path | None = None) -> None:
    """Idempotently load enriched built-in questions, opt-in hard bank, 7-day plan, and vocab."""
    from backend.seed.curriculum_data import VOCAB_CARDS
    from backend.seed.explanations_enrichment import enrich_builtin_question
    from backend.seed.questions_community_hard import COMMUNITY_HARD_QUESTIONS
    from backend.seed.questions_expanded import EXPANDED_BUILTIN_QUESTIONS
    from backend.seed.questions_math import MATH_QUESTIONS
    from backend.seed.questions_rw import RW_QUESTIONS
    from backend.seed.seven_day_plan import SEVEN_DAY_PLAN

    with get_conn(db_path) as conn:
        for q in [*MATH_QUESTIONS, *RW_QUESTIONS, *EXPANDED_BUILTIN_QUESTIONS]:
            enriched = enrich_builtin_question(q)
            upsert_question(conn, enriched, merge_only_missing=False, refresh_enrichment=True)

        for cq in COMMUNITY_HARD_QUESTIONS:
            upsert_question(conn, cq, merge_only_missing=False, refresh_enrichment=True)

        # Backfill archetype_code on any previously imported College Board items missing one
        missing_arch = conn.execute(
            "SELECT * FROM questions WHERE archetype_code = '' OR module_tier = ''"
        ).fetchall()
        for r in missing_arch:
            qd = row_to_question(r)
            conn.execute(
                "UPDATE questions SET archetype_code = ?, archetype_name = ?, module_tier = ? WHERE id = ?",
                (qd["archetype_code"], qd["archetype_name"], qd["module_tier"], qd["id"]),
            )

        for day in SEVEN_DAY_PLAN:
            for task in day["tasks"]:
                conn.execute(
                    """
                    INSERT OR IGNORE INTO plan_progress (task_id, day_number, completed, completed_at, notes)
                    VALUES (?, ?, 0, NULL, '')
                    """,
                    (task["id"], day["day"]),
                )

        ts = now_iso()
        for card in VOCAB_CARDS:
            conn.execute(
                """
                INSERT OR IGNORE INTO vocab_progress (word, mastery_level, next_review_at, times_seen, times_correct)
                VALUES (?, 0, ?, 0, 0)
                """,
                (card["word"], ts),
            )


def get_settings(conn: sqlite3.Connection) -> dict[str, str]:
    rows = conn.execute("SELECT key, value FROM student_settings").fetchall()
    return {r["key"]: r["value"] for r in rows}
