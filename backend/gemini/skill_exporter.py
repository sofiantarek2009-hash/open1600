"""Builds the standalone Gemini Web Skill package (`sat-1600-coach.zip`)."""

from __future__ import annotations

import csv
import io
import sqlite3
from typing import Any
import zipfile

from backend.archetypes import ARCHETYPES
from backend.database import get_settings, row_to_question
from backend.gemini.prompt_engine import CLONE_JSON_SCHEMA, format_profile_summary
from backend.seed.curriculum_data import DESMOS_TRICKS, PLAYBOOKS, VOCAB_CARDS
from backend.seed.seven_day_plan import SEVEN_DAY_PLAN
from backend.taxonomy import DOMAINS

SKILL_NAME = "open1600-coach"
SKILL_DESCRIPTION = (
    "Open1600 personal Digital SAT tutor built around a live 8-domain score profile, "
    "46 question archetypes, Desmos graphing methods, grammar rules, deep timing analytics, "
    "verified question variant generation, and local question bank. Supports Gemini, Claude, and ChatGPT."
)
MAX_ZIP_BYTES = 95 * 1024 * 1024


def _build_skill_md(
    dashboard_data: dict[str, Any],
    include_non_official: bool,
    timeframe_days: int = 7,
    platform: str = "gemini",
) -> str:
    assert len(SKILL_DESCRIPTION) <= 1024
    profile_txt = format_profile_summary(dashboard_data)
    bank_mode = (
        "Built-in + Imported College Board + Extra Hard Practice"
        if include_non_official
        else "Official Imported + Built-in Practice (Non-Official excluded)"
    )

    return f"""---
name: {SKILL_NAME}
description: {SKILL_DESCRIPTION}
license: MIT
---

# Open1600 Personal Coach ({platform.upper()} · {timeframe_days}-Day Study Plan)

You are my personal Digital SAT tutor powered by Open1600. Read the files inside `references/` before teaching, quizzing, or explaining any question.

## My Current Score Profile & Study Horizon
- Target Study Window: **{timeframe_days} days** (default accelerated 1600 sprint unless customized)
{profile_txt}
Active Question Bank Filter: {bank_mode}

## Reference Files in `references/`
1. `references/student-profile.md` — My 7-bar scores, per-archetype accuracy and timing vs SAT targets, active missed questions, and study schedule progress.
2. `references/sat-blueprint-and-timing.md` — Exact Digital SAT 98-question / 134-minute layout, Module 1 to Module 2 routing cutoffs, R&W reverse-order strategy, and Math pacing budget.
3. `references/archetype-playbook-46.md` — Every single one of the 46 recurring SAT question archetypes (`A1`–`C3`), how to spot each one, solving steps, Desmos method, and main trap.
4. `references/desmos-complete-handbook.md` — Complete Digital SAT Desmos guide (`~` regression, random-X list identities, circles, intersections, Bluebook Degree mode, and when not to use Desmos).
5. `references/rw-grammar-vocab-handbook.md` — All grammar boundary and agreement rules, transition buckets, synthesis steps, hard reading checks, and all 60 Tier-2 vocabulary words.
6. `references/math-formulas-and-traps.md` — Official Reference Sheet formulas vs the 25 formulas you must memorize, plus the top 15 Module 2 Hard Math traps.
7. `references/question-index.csv` and `references/domain-*.md` — Complete searchable index and text of my question bank tagged by archetype and difficulty.

## Chat Commands You Must Support
When I type any command below, run it immediately with zero small talk:
- **`quiz [domain | archetype like G7 or S3 | easy/medium/hard]`**
  - Pull real questions from `references/domain-*.md` FIRST before writing new ones.
  - Show ONE question at a time WITHOUT the answer or explanation.
  - Check both multiple-choice (`A`–`D`) and grid-in fractions/decimals (`3/2` == `1.5`, `.667` == `2/3`).
  - Track my streak and running accuracy (`Correct: X/Y`). After 3 right in a row, raise difficulty to Hard; after 2 wrong on the same archetype, pause and walk me through the archetype rule from `references/archetype-playbook-46.md` before giving the next question.
- **`module 1 math` | `module 2 hard math` | `module 1 rw` | `module 2 hard rw`**
  - Run a full paced module following the exact section mix and timing checkpoints in `references/sat-blueprint-and-timing.md`. Give me an estimated 200–800 score and tell me whether a Module 1 score clears the Hard Module 2 cutoff.
- **`gauntlet [math | rw | mixed]`**
  - Run a Hard-only Module 2 gauntlet under tight pacing (`0.75x` time pressure option) with zero hints until answered.
- **`generate variant [paste question or archetype]`**
  - Re-skin an existing official question with fresh wording, context, and numbers while preserving the exact SAT trap logic and archetype difficulty, double-check all arithmetic so only ONE choice is unambiguously right, and output Open1600 import JSON + step-by-step rationale and Desmos steps.
- **`desmos [topic or paste problem]`**
  - Give the exact copy-pasteable Desmos expressions FIRST (`~`, lists, implicit equations, sliders, Degree-mode check), followed by a brief algebraic check.
- **`explain [ID or paste problem]`**
  - Give a complete step-by-step walkthrough: (1) Archetype tag (`A1`–`C3`), (2) Desmos method if Math or exact grammar/reading rule if R&W, (3) step-by-step proof, (4) why every wrong option fails.
- **`design quiz [topic / archetypes / count]`**
  - Build a targeted drill targeting my weakest or slowest archetypes in `references/student-profile.md`.
- **`diagnose` | `what should I study now`**
  - Inspect `references/student-profile.md` (7-bar scores, slowest archetypes exceeding 71s R&W or 95s Math budgets even when accurate, active misses) and prescribe my next concrete study block + time-pressure drill to push toward 1600.
- **`sync`**
  - Output ONE fenced JSON code block summarizing every question we answered in this chat so I can paste it straight back into Open1600 (`AI Coach & Skills` -> `Sync & Import`):
```json
{{
  "type": "SAT1600_SYNC",
  "title": "AI Practice Session",
  "results": [
    {{
      "question_id": "<exact ID from domain-*.md if bank question, else empty>",
      "user_answer": "B",
      "is_correct": true,
      "time_spent_sec": 65,
      "mistake_reason": ""
    }}
  ]
}}
```

## Non-Negotiable Accuracy Rules
1. **Solve every Math question two independent ways internally** (algebraically AND via numerical/Desmos check) before grading my answer or presenting a solution. Never guess arithmetic.
2. **Never invent fake College Board Question IDs.** Use exact IDs from `references/question-index.csv` for bank questions, and label any newly generated practice question `[Original Practice — Non-Official]`.
3. **If outputting new practice questions for my app**, use this exact JSON schema:

{CLONE_JSON_SCHEMA}
"""


def _build_profile_md(conn: sqlite3.Connection, dashboard_data: dict[str, Any]) -> str:
    lines = [
        "# Student Profile, Archetype Stats & Active Mistakes",
        "",
        format_profile_summary(dashboard_data),
        "",
        "## Per-Archetype Accuracy & Speed (All 46 Archetypes)",
        "| Code | Archetype | Domain | Bank Qs | Attempts | Accuracy | Avg Time |",
        "|---|---|---|---|---|---|---|",
    ]
    for st in dashboard_data.get("archetype_stats", []):
        acc = f"{st['accuracy_pct']}%" if st["accuracy_pct"] is not None else "—"
        avg_t = f"{st['avg_time_sec']}s" if st["avg_time_sec"] is not None else "—"
        lines.append(
            f"| {st['code']} | {st['name']} | {st['domain_name']} | {st['question_count']} | {st['attempts_count']} | {acc} | {avg_t} |"
        )

    lines.append("")
    lines.append("## 7-Day Schedule Progress")
    plan_rows = {
        r["task_id"]: bool(r["completed"])
        for r in conn.execute("SELECT task_id, completed FROM plan_progress").fetchall()
    }
    for day in SEVEN_DAY_PLAN:
        done_cnt = sum(1 for t in day["tasks"] if plan_rows.get(t["id"]))
        lines.append(
            f"- Day {day['day']}: {day['title']} ({done_cnt}/{len(day['tasks'])} done, goal {day['projected_score_end_of_day']})"
        )

    due_rows = conn.execute(
        """
        SELECT q.id, q.domain_id, q.archetype_code, q.skill, q.difficulty, q.prompt, q.correct_answer, s.times_missed
        FROM srs_cards s
        JOIN questions q ON q.id = s.question_id
        WHERE s.resolved = 0
        ORDER BY s.times_missed DESC, s.next_review_at ASC
        LIMIT 40
        """
    ).fetchall()
    lines.append("")
    lines.append(f"## Active Mistakes to Fix ({len(due_rows)} shown)")
    if not due_rows:
        lines.append("No unresolved mistakes logged yet.")
    else:
        for r in due_rows:
            snippet = " ".join(str(r["prompt"]).split())[:140]
            lines.append(
                f"- `{r['id']}` [{r['archetype_code']}] ({r['domain_id']} / {r['difficulty']}, missed {r['times_missed']}x): {snippet} [Ans: {r['correct_answer']}]"
            )
    return "\n".join(lines) + "\n"


def _build_blueprint_timing_md() -> str:
    return """# Digital SAT Blueprint, Adaptive Cutoffs & Pacing Strategy

## Exact Exam Structure (98 Questions, 134 Minutes)
1. **Reading & Writing Module 1**: 27 questions, 32 minutes (~71 sec/question)
2. **Reading & Writing Module 2** (Adaptive: Standard or Hard): 27 questions, 32 minutes (~71 sec/question)
3. *10-Minute Break*
4. **Math Module 1**: 22 questions, 35 minutes (~95 sec/question)
5. **Math Module 2** (Adaptive: Standard or Hard): 22 questions, 35 minutes (~95 sec/question)

## Routing Cutoff (Getting Into Hard Module 2)
- To reach a 700–800 score, you MUST qualify for Hard Module 2 in that section.
- **R&W Module 1 Target**: Aim for **22+/27** (minimum ~16/27 to safely avoid Standard M2, which caps around 600).
- **Math Module 1 Target**: Aim for **18+/22** (minimum ~14/22 to safely clear into Hard M2).
- Never waste 3 minutes on one hard question in Module 1 at the cost of rushing 3 easy/medium questions at the end.

## Pacing Play
### Reading & Writing Order Strategy (Saves 4-6 Minutes)
- Questions 1–14 are Vocabulary + Reading Comprehension (dense, slow).
- Questions 15–27 are Standard English Conventions (grammar) + Transitions + Rhetorical Synthesis (fast, rule-based).
- **Recommended Move on Test Day**: Start at **Question 15** and sweep 15–27 in ~9 minutes (40 sec each), then jump back to **Question 1** with ~23 full minutes left for 14 reading passages.

### Math Two-Pass Pacing (35 Minutes / 22 Questions)
- **Pass 1 (Minutes 0–20)**: Solve Questions 1–15 cleanly. If a problem takes >75 seconds without a clear path, mark it for review and move immediately.
- **Pass 2 (Minutes 20–32)**: Attack Hard Module 2 questions (16–22) using Desmos first (`~` regression, random-X list identities, intersections, circle graphing).
- **Pass 3 (Minutes 32–35)**: Double-check grid-in signs, units, and what the final question actually asked for (`3x - 2` vs `x`, diameter vs radius).
"""


def _build_archetypes_md() -> str:
    lines = ["# All 46 Digital SAT Question Archetypes (A1–C3)", ""]
    for a in ARCHETYPES:
        lines.extend(
            [
                f"## {a.code}: {a.name} ({a.domain_id} — {a.skill})",
                f"- **How to spot:** {a.how_to_spot}",
                f"- **Method:** {a.method}",
                f"- **Desmos check:** {a.desmos_shortcut}",
                f"- **Main trap:** {a.main_trap}",
                f"- **Example:** {a.worked_example}",
                "",
            ]
        )
    return "\n".join(lines)


def _build_desmos_handbook_md() -> str:
    lines = [
        "# Complete Digital SAT Desmos Guide",
        "",
        "## Bluebook SAT Desmos vs Public Web Desmos",
        "- Bluebook Desmos defaults to **DEGREES** (public web Desmos defaults to Radians—always click the Wrench icon to verify!).",
        "- Bluebook automatically enables **Log Mode** on exponential/power regressions.",
        "- Folders, images, and notes are disabled inside Bluebook, so practice without them.",
        "",
        "## 12 Core Desmos Methods",
    ]
    for idx, t in enumerate(DESMOS_TRICKS, start=1):
        lines.extend(
            [
                f"### {idx}. {t['title']} (Saves {t['time_saved']})",
                f"- **When to use:** {t['trigger_pattern']}",
                f"- **Expressions:** `{'` | `'.join(t['expressions'])}`",
                f"- **Worked Example:** {t['worked_example']['problem']} -> Steps: {'; '.join(t['worked_example']['desmos_steps'])} -> Answer: **{t['worked_example']['answer']}**",
                f"- **Watch out:** {t['pitfall_warning']}",
                "",
            ]
        )
    lines.extend(
        [
            "## When NOT to Use Desmos",
            "- Statistical study validity (`S7`: observational vs random assignment).",
            "- Simple 1-step arithmetic or reading values straight out of a two-way table (`S5`).",
            "- Conceptual geometry proofs where a quick triple (`3-4-5`, `5-12-13`, `8-15-17`) takes 5 seconds.",
        ]
    )
    return "\n".join(lines) + "\n"


def _build_rw_handbook_md() -> str:
    lines = ["# Reading & Writing Rules + 60 Tier-2 Vocabulary Cards", ""]
    for key in ("sec_grammar", "expression_of_ideas", "hard_rw_800"):
        pb = PLAYBOOKS[key]
        lines.append(f"## {pb['title']}")
        for mod in pb["modules"]:
            lines.append(f"### {mod['name']}")
            for rule in mod["rules"]:
                lines.append(f"- {rule}")
            lines.append("")

    lines.append("## 60 High-Frequency Digital SAT Tier-2 Words")
    for c in VOCAB_CARDS:
        lines.append(
            f"- **{c['word']}** ({c['part_of_speech']}): {c['definition']} | Syn: {', '.join(c['synonyms'])} | Trap: {c['common_trap']}"
        )
    return "\n".join(lines) + "\n"


def _build_math_formulas_md() -> str:
    fv = PLAYBOOKS["math_formula_vault"]
    lines = [
        f"# {fv['title']}",
        "",
        "## Given on the Digital SAT Reference Sheet",
    ]
    for g in fv["given_on_reference_sheet"]:
        lines.append(f"- {g}")
    lines.append("")
    lines.append("## 25 Must-Memorize Formulas (Not on Reference Sheet)")
    for f in fv["formulas"]:
        lines.append(f"- **{f['domain']} — {f['name']}:** `{f['latex']}` (Trap: {f['trap']})")

    lines.extend(
        [
            "",
            "## Top 15 Module 2 Hard Math Traps",
            "1. Solving for `x` when the question asks for `3x - 2`, `x + y`, or `r^2`.",
            "2. Keeping extraneous roots from `sqrt(ax + b) = x - c` when computing the sum of solutions.",
            "3. Using `mean * n` incorrectly when merging two differently sized groups.",
            "4. Using the grand table total instead of the given subgroup total in conditional probability.",
            "5. Scaling area by `k` instead of `k^2`, or volume by `k`/`k^2` instead of `k^3`.",
            "6. Forgetting to divide `2x^2 + 16x + 2y^2 - 12y = 22` by `2` before completing the circle square.",
            "7. Forgetting `(x + h)^2` flips center sign (`h` is `-h`).",
            "8. Computing `-b/a` (sum of roots) before moving all terms onto one side (`= 0`).",
            "9. Adding successive percents (`-25%` then `-10%` != `-35%`; multiply `0.75 * 0.90 = 0.675`).",
            "10. Reversing a markup by subtracting `15%` instead of dividing by `1.15`.",
            "11. Putting `0.20` inside `(0.20)^{t/k}` for a 20% decrease instead of `0.80`.",
            "12. Counting a point sitting on a dashed `<` or `>` boundary line as inside the solution set.",
            "13. Evaluating `sin`/`cos`/`tan` in Desmos while Radians mode is active instead of Degrees.",
            "14. Swapping opposite vs adjacent legs when asked for `cos(R)` instead of `cos(P)`.",
            "15. Treating observational correlation as causation.",
        ]
    )
    return "\n".join(lines) + "\n"


def _build_index_csv(questions: list[dict[str, Any]], miss_counts: dict[str, int]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "question_id",
            "source",
            "section",
            "domain_id",
            "domain_name",
            "skill",
            "archetype_code",
            "archetype_name",
            "module_tier",
            "difficulty",
            "type",
            "has_visual",
            "times_missed",
        ]
    )
    for q in questions:
        writer.writerow(
            [
                q["id"],
                q["source"],
                q["section"],
                q["domain_id"],
                q["domain_name"],
                q["skill"],
                q.get("archetype_code", ""),
                q.get("archetype_name", ""),
                q.get("module_tier", "both"),
                q["difficulty"],
                q["question_type"],
                1 if q["has_visual"] else 0,
                miss_counts.get(q["id"], 0),
            ]
        )
    return buf.getvalue()


def _build_domain_md(domain_name: str, questions: list[dict[str, Any]], max_bytes: int = 1_800_000) -> str:
    lines = [f"# {domain_name} Questions ({len(questions)} items)", ""]
    cur_bytes = 0
    for q in questions:
        non_off = " [Original Practice — Non-Official]" if q["source"] == "community_hard" else ""
        block_lines = [
            f"## {q['id']} [{q.get('archetype_code', '')} | {q['difficulty']} | {q['skill']} | {q['source']}]{non_off}",
        ]
        if q.get("passage"):
            block_lines.append(q["passage"])
        block_lines.append(q["prompt"])
        if q.get("choices"):
            for c in q["choices"]:
                block_lines.append(f"- **{c['label']}.** {c['text']}")
        if q.get("correct_answer"):
            block_lines.append(f"**Correct Answer:** {q['correct_answer']}")
        if q.get("rationale"):
            block_lines.append(f"**Explanation:** {q['rationale']}")
        if q.get("desmos_tip"):
            block_lines.append(f"**Desmos Method:** {q['desmos_tip']}")
        if q.get("desmos_expressions"):
            block_lines.append(f"**Desmos Expressions:** `{'` | `'.join(q['desmos_expressions'])}`")
        block_lines.append("")
        chunk = "\n".join(block_lines) + "\n"
        if cur_bytes + len(chunk.encode("utf-8")) > max_bytes:
            lines.append("... (Remaining items indexed in `references/question-index.csv` to keep package compact.)")
            break
        lines.append(chunk)
        cur_bytes += len(chunk.encode("utf-8"))
    return "\n".join(lines)


def build_gemini_skill_zip_bytes(
    conn: sqlite3.Connection,
    dashboard_data: dict[str, Any],
    include_non_official: bool | None = None,
    timeframe_days: int = 7,
    platform: str = "gemini",
) -> bytes:
    """Create a root-level SKILL.md zip package for Gemini Web, Claude, or ChatGPT."""
    settings = get_settings(conn)
    if include_non_official is None:
        include_non_official = settings.get("include_non_official", "false") == "true"

    exclude_bb = settings.get("exclude_bluebook", "true") == "true"
    clauses = ["1=1"]
    if exclude_bb:
        clauses.append("is_bluebook_active = 0")
    if not include_non_official:
        clauses.append("source != 'community_hard'")

    where_sql = " AND ".join(clauses)
    q_rows = conn.execute(
        f"SELECT * FROM questions WHERE {where_sql} ORDER BY domain_id, archetype_code, difficulty, id"
    ).fetchall()
    questions = [row_to_question(r) for r in q_rows]
    miss_counts = {
        r["question_id"]: int(r["times_missed"])
        for r in conn.execute("SELECT question_id, times_missed FROM srs_cards").fetchall()
    }

    by_domain: dict[str, list[dict[str, Any]]] = {d.id: [] for d in DOMAINS}
    for q in questions:
        by_domain.setdefault(q["domain_id"], []).append(q)

    buf = io.BytesIO()
    skill_md = _build_skill_md(
        dashboard_data,
        include_non_official=include_non_official,
        timeframe_days=timeframe_days,
        platform=platform,
    )
    with zipfile.ZipFile(buf, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("SKILL.md", skill_md)
        if platform == "claude":
            zf.writestr("CLAUDE_PROJECT_INSTRUCTIONS.md", skill_md)
        elif platform == "chatgpt":
            zf.writestr("CHATGPT_CUSTOM_GPT_INSTRUCTIONS.md", skill_md)
        zf.writestr("references/student-profile.md", _build_profile_md(conn, dashboard_data))
        zf.writestr("references/sat-blueprint-and-timing.md", _build_blueprint_timing_md())
        zf.writestr("references/archetype-playbook-46.md", _build_archetypes_md())
        zf.writestr("references/desmos-complete-handbook.md", _build_desmos_handbook_md())
        zf.writestr("references/rw-grammar-vocab-handbook.md", _build_rw_handbook_md())
        zf.writestr("references/math-formulas-and-traps.md", _build_math_formulas_md())
        zf.writestr("references/question-index.csv", _build_index_csv(questions, miss_counts))
        for dom in DOMAINS:
            dom_qs = by_domain.get(dom.id, [])
            zf.writestr(f"references/domain-{dom.id}.md", _build_domain_md(dom.name, dom_qs))

    raw = buf.getvalue()
    if len(raw) > MAX_ZIP_BYTES:
        raise ValueError(f"Generated skill zip ({len(raw)} bytes) exceeds Gemini 100 MB limit.")
    return raw
