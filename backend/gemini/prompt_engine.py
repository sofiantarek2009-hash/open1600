"""Plain-English prompt engineering for free Gemini Web coaching & quiz generation."""

from __future__ import annotations

from typing import Any

from backend.archetypes import ARCHETYPE_MAP

CLONE_JSON_SCHEMA = """```json
[
  {
    "domain_id": "<exact domain_id>",
    "skill": "<exact College Board skill name>",
    "archetype_code": "<e.g. G7, M5, E1>",
    "difficulty": "Hard",
    "question_type": "mcq",
    "passage": "<passage or empty string for pure math>",
    "prompt": "<question stem>",
    "choices": [
      {"label": "A", "text": "..."},
      {"label": "B", "text": "..."},
      {"label": "C", "text": "..."},
      {"label": "D", "text": "..."}
    ],
    "correct_answer": "B",
    "accepted_answers": ["B"],
    "rationale": "<step-by-step explanation>",
    "trap_analysis": {"A": "...", "C": "...", "D": "..."},
    "desmos_tip": "<exact Desmos method if math, else empty>",
    "desmos_expressions": ["<copyable Desmos line 1>"],
    "rule_tag": "<core SAT rule or concept>"
  }
]
```"""


def format_profile_summary(dashboard_data: dict[str, Any]) -> str:
    scores = dashboard_data.get("scores", {})
    lines = [
        f"- Estimated Score: {scores.get('total_score') or 'not set yet'} / 1600 "
        f"(R&W {scores.get('rw_score', 640)}, Math {scores.get('math_score', 480)}) | Goal: {dashboard_data.get('target_score', 1590)}",
        "- 8-Domain Bars (1 to 7):",
    ]
    for d in dashboard_data.get("domains", []):
        lines.append(
            f"  * {d['name']} ({d['weight_pct']}%): {d['bars']}/7 bars ({d['difficulty_label']}, est {d['band_score_estimate']})"
        )
    return "\n".join(lines)


def _format_question_block(question: dict[str, Any], include_answer: bool = True) -> str:
    arch = f"{question.get('archetype_code', '')} ({question.get('archetype_name', '')})" if question.get("archetype_code") else ""
    parts = [
        f"Question ID: {question.get('id')}",
        f"Domain: {question.get('domain_name') or question.get('domain_id')} | Skill: {question.get('skill')} | Archetype: {arch} | Difficulty: {question.get('difficulty')}",
    ]
    if question.get("passage"):
        parts.append(f"\nPassage:\n{question['passage']}")
    parts.append(f"\nQuestion:\n{question.get('prompt', '')}")
    choices = question.get("choices") or []
    if choices:
        parts.append("\nChoices:")
        for c in choices:
            parts.append(f"{c['label']}) {c['text']}")
    else:
        parts.append("\nQuestion Type: Grid-In (Student-Produced Response)")
    if include_answer:
        parts.append(f"\nOfficial Correct Answer: {question.get('correct_answer', '')}")
        if question.get("rationale"):
            parts.append(f"Official Explanation: {question['rationale']}")
    if question.get("has_visual"):
        parts.append("\n[Note: This question includes a figure or graph in my local question bank—let me know if I should paste a screenshot.]")
    return "\n".join(parts)


def build_master_coach_prompt(dashboard_data: dict[str, Any]) -> str:
    profile_txt = format_profile_summary(dashboard_data)
    weakest = [d["name"] for d in dashboard_data.get("domains", []) if d["bars"] <= 5]
    weak_str = ", ".join(weakest) if weakest else "Module 2 Hard accuracy"
    return (
        "Act as my Digital SAT tutor. I am preparing over 7 days to raise my score from my current baseline to 1580-1600.\n\n"
        f"MY CURRENT PROFILE:\n{profile_txt}\n\n"
        f"WEAKEST AREAS RIGHT NOW: {weak_str}\n\n"
        "HOW TO WORK WITH ME:\n"
        "1. Follow Digital SAT rules only (2 modules per section, Desmos allowed on all Math, 1-paragraph R&W passages).\n"
        "2. For every Math problem, show BOTH (a) the fastest Desmos method (exact copy-pasteable expressions using `~`, lists, or intersections) and (b) a clean step-by-step algebraic proof.\n"
        "3. For grammar and writing, cite the exact grammatical or logical rule rather than saying 'it sounds better'.\n"
        "4. Quiz me one question at a time without showing the answer first.\n\n"
        "Briefly confirm my starting point, recommend the single best 45-minute drill for today, and ask if I am ready for Question 1."
    )


def build_question_prompt(
    question: dict[str, Any],
    mode: str,
    user_answer: str | None = None,
    dashboard_data: dict[str, Any] | None = None,
) -> str:
    mode_norm = (mode or "explain").lower().strip()
    is_math = question.get("section") == "math"

    if mode_norm in ("hint", "socratic_hint"):
        q_block = _format_question_block(question, include_answer=False)
        return (
            "I am working on this Digital SAT question right now. DO NOT reveal the final answer letter or number yet!\n\n"
            f"{q_block}\n\n"
            + (f"My current guess/thinking: {user_answer}\n\n" if user_answer else "")
            + "Give me:\n"
            "1. A short first-step hint (1-2 sentences) pointing to the exact rule, passage clue, or relationship.\n"
            + ("2. The exact Desmos setup expression I should type without giving away the final answer.\n" if is_math else "2. One clear reason to cross out one wrong choice.\n")
            + "3. Ask me what I get for that step before moving on."
        )

    if mode_norm in ("harder_questions", "isomorphic_clones"):
        q_block = _format_question_block(question, include_answer=True)
        return (
            "Write 3 brand-new, slightly HARDER Digital SAT practice questions testing the exact same archetype and trap as the question below (with different numbers or passage context).\n\n"
            f"{q_block}\n\n"
            "OUTPUT FORMAT: Put all 3 questions into ONE fenced JSON code block matching this exact schema so I can import them directly back into my local practice app:\n"
            f"{CLONE_JSON_SCHEMA}"
        )

    if mode_norm in ("concept", "deep_concept"):
        q_block = _format_question_block(question, include_answer=True)
        return (
            "Teach me a short, practical 3-minute lesson on the exact SAT rule/archetype tested here.\n\n"
            f"{q_block}\n\n"
            "Include:\n"
            "1. How to spot this archetype in 5 seconds.\n"
            "2. The top 3 traps College Board puts on Module 2 Hard for this question type.\n"
            + ("3. The exact Desmos shortcut (`~`, lists, or graphing) if applicable.\n" if is_math else "3. A quick elimination check for test day.\n")
            + "4. One quick check question (wait for my answer before showing the solution)."
        )

    # Default: explain / trap_autopsy
    q_block = _format_question_block(question, include_answer=True)
    ans_line = f"My answer was: {user_answer}\n" if user_answer else ""
    return (
        "Explain this Digital SAT question thoroughly so I never miss this pattern again.\n\n"
        f"{q_block}\n{ans_line}\n"
        "Include:\n"
        "1. Why the wrong answer looks tempting and why every wrong choice fails.\n"
        + ("2. Exact Desmos walkthrough (copyable expressions with `~`, lists, or intersections) + step-by-step algebraic proof.\n" if is_math else "2. Exact grammar/reading rule proof.\n")
        + "3. A 1-sentence takeaway rule I can save to my Mistakes list."
    )


def build_session_debrief_prompt(
    session_summary: dict[str, Any],
    missed_questions: list[dict[str, Any]],
    dashboard_data: dict[str, Any],
) -> str:
    profile_txt = format_profile_summary(dashboard_data)
    missed_lines: list[str] = []
    for idx, m in enumerate(missed_questions[:20], start=1):
        missed_lines.append(
            f"{idx}. [{m.get('id')} | {m.get('archetype_code', '')}] {m.get('domain_name', m.get('domain_id'))} — {m.get('skill')} ({m.get('difficulty')}) | "
            f"My Answer: {m.get('user_answer') or 'BLANK'} | Correct: {m.get('correct_answer')} | "
            f"Question: {str(m.get('prompt', ''))[:160]}..."
        )
    missed_txt = "\n".join(missed_lines) if missed_lines else "Zero missed questions—focus on pacing and Module 2 Hard precision."
    return (
        "Review my Digital SAT practice results and tell me what to fix next to move toward 1580-1600.\n\n"
        f"SESSION: {session_summary.get('title')} ({session_summary.get('mode')})\n"
        f"Score: {session_summary.get('correct_count')}/{session_summary.get('total_questions')} | "
        f"Estimated Score: {session_summary.get('projected_total') or 'N/A'}\n\n"
        f"OVERALL PROFILE:\n{profile_txt}\n\n"
        f"MISSED QUESTIONS ({len(missed_questions)}):\n{missed_txt}\n\n"
        "Please:\n"
        "1. Separate my misses into concept gaps, missed Desmos shortcuts, and careless/misread errors.\n"
        "2. Rank the top 3 archetypes costing me the most points.\n"
        "3. Give me 1 concrete fix per weak archetype and quiz me on 2 new Hard questions (include fenced JSON matching my app schema if I ask to save them)."
    )


def build_plan_block_prompt(
    day_plan: dict[str, Any],
    task: dict[str, Any],
    dashboard_data: dict[str, Any],
) -> str:
    profile_txt = format_profile_summary(dashboard_data)
    return (
        f"I am starting Day {day_plan.get('day')} of my 7-day study schedule: **{day_plan.get('title')}**.\n"
        f"Current Block ({task.get('duration_min')} min): **{task.get('title')}**\n"
        f"Goal: {task.get('description')}\n"
        f"Why it matters: {task.get('why_roi')}\n\n"
        f"MY PROFILE:\n{profile_txt}\n\n"
        "Give me a 60-second checklist of traps to watch out for in this block, then quiz me on 1 warm-up question before I start drilling."
    )


def build_custom_gemini_quiz_prompt(
    dashboard_data: dict[str, Any],
    *,
    archetype_codes: list[str] | None = None,
    section: str | None = None,
    module_mode: str = "custom",
    difficulties: list[str] | None = None,
    goal: str = "drill",
    count: int = 10,
) -> str:
    profile_txt = format_profile_summary(dashboard_data)
    arch_labels = [
        f"{c} ({ARCHETYPE_MAP[c].name})"
        for c in (archetype_codes or [])
        if c in ARCHETYPE_MAP
    ]
    arch_str = ", ".join(arch_labels) if arch_labels else "My weakest areas based on my profile"
    sec_str = "Reading & Writing" if section == "reading_writing" else ("Math" if section == "math" else "Mixed R&W + Math")
    diff_str = ", ".join(difficulties) if difficulties else "Mixed Easy/Medium/Hard"
    mod_str = {
        "module_1": "Module 1 pacing & routing simulation",
        "module_2_hard": "Module 2 Hard ceiling drill (questions 15-22 difficulty)",
        "module_2_easy": "Module 2 Standard accuracy drill",
    }.get(module_mode, "Targeted Drill")

    return (
        f"/sat-1600-coach Design and run a {count}-question Digital SAT session for me right now.\n\n"
        f"PARAMETERS:\n"
        f"- Mode: {mod_str} ({goal})\n"
        f"- Section: {sec_str}\n"
        f"- Target Archetypes: {arch_str}\n"
        f"- Difficulty: {diff_str}\n\n"
        f"MY CURRENT PROFILE:\n{profile_txt}\n\n"
        "INSTRUCTIONS:\n"
        "1. Pull real questions matching these archetypes from your `references/domain-*.md` files first; write clearly labeled `[Original Practice — Non-Official]` items for any remaining slots.\n"
        "2. Present ONE question at a time without showing the answer. Wait for my answer (accept A-D or grid-in fractions/decimals).\n"
        "3. After each answer, explain why the right answer works (include Desmos expressions for Math!), why the wrong choices fail, and keep a running score.\n"
        "4. When we finish, print a `SAT1600_SYNC` fenced JSON summary block (and optionally an importable JSON array of any new questions) so I can sync my progress back into my app.\n\n"
        "Start immediately with Question 1!"
    )
