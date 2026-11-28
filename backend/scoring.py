"""Scoring, SPR fraction/decimal grading, 7-bar Bayesian mastery, and compressed 7-day SM-2 SRS."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from fractions import Fraction
import math
import re

from backend.taxonomy import DOMAIN_MAP, SCORE_BANDS, difficulty_for_bars


def _is_non_terminating_denominator(denominator: int) -> bool:
    d = abs(int(denominator))
    if d == 0:
        return False
    while d % 2 == 0:
        d //= 2
    while d % 5 == 0:
        d //= 5
    return d > 1


def _parse_numeric_token(raw: str) -> tuple[Fraction | None, str]:
    """Parse an integer, decimal, or fraction like '-3/2', '.5', '1,200' into a Fraction."""
    if raw is None:
        return None, ""
    s = str(raw).strip()
    if not s:
        return None, ""
    # Normalize unicode minus/slashes and remove spaces, $, %, thousands commas
    s = s.replace("−", "-").replace("–", "-").replace("⁄", "/")
    s = re.sub(r"[\s,$%]", "", s)
    if not s:
        return None, ""

    # Handle leading dot like ".5" or "-.667"
    if s.startswith("."):
        s = "0" + s
    elif s.startswith("-."):
        s = "-0" + s[1:]
    elif s.startswith("+."):
        s = "0" + s[1:]

    # Reject mixed numbers like "1 1/2" if they slipped in, or non-numeric garbage
    if "/" in s:
        parts = s.split("/")
        if len(parts) != 2:
            return None, s
        num_s, den_s = parts
        if not re.fullmatch(r"[+-]?\d+(?:\.\d+)?", num_s) or not re.fullmatch(r"[+-]?\d+(?:\.\d+)?", den_s):
            return None, s
        try:
            num = Fraction(num_s)
            den = Fraction(den_s)
            if den == 0:
                return None, s
            return num / den, s
        except (ValueError, ZeroDivisionError):
            return None, s

    if not re.fullmatch(r"[+-]?(?:\d+(?:\.\d*)?|\.\d+)", s):
        return None, s
    try:
        return Fraction(s), s
    except ValueError:
        return None, s


def grade_spr(user_answer: str, accepted_answers: list[str]) -> bool:
    """Grade a Digital SAT Student-Produced Response (grid-in) answer."""
    if not user_answer or not accepted_answers:
        return False

    user_norm_raw = re.sub(r"[\s,$%]", "", str(user_answer).strip().lower())
    user_frac, user_clean = _parse_numeric_token(user_answer)

    for acc in accepted_answers:
        if acc is None:
            continue
        acc_str = str(acc).strip()
        if not acc_str:
            continue

        # Exact normalized string match fallback
        if user_norm_raw == re.sub(r"[\s,$%]", "", acc_str.lower()):
            return True

        acc_frac, acc_clean = _parse_numeric_token(acc_str)
        if user_frac is None or acc_frac is None:
            continue

        if user_frac == acc_frac:
            return True

        # College Board SPR allows 3+ decimal place rounding/truncation for non-terminating fractions (e.g. 2/3 -> .666 or .667)
        if _is_non_terminating_denominator(acc_frac.denominator) and "." in user_clean and "/" not in user_clean:
            frac_digits = len(user_clean.split(".", 1)[1])
            if frac_digits >= 3 or (abs(float(user_frac)) >= 10 and frac_digits >= 2):
                if abs(float(user_frac) - float(acc_frac)) <= 1.5e-3:
                    return True
        elif _is_non_terminating_denominator(user_frac.denominator) and "." in acc_clean and "/" not in acc_clean:
            frac_digits = len(acc_clean.split(".", 1)[1])
            if frac_digits >= 3 and abs(float(user_frac) - float(acc_frac)) <= 1.5e-3:
                return True

    return False


def grade_question(question: dict, user_answer: str | None) -> bool:
    if user_answer is None:
        return False
    ans = str(user_answer).strip()
    if not ans:
        return False

    q_type = (question.get("question_type") or "mcq").lower()
    if q_type == "spr":
        accepted = list(question.get("accepted_answers") or [])
        correct = str(question.get("correct_answer") or "").strip()
        if correct and correct not in accepted:
            accepted.insert(0, correct)
        return grade_spr(ans, accepted)

    correct = str(question.get("correct_answer") or "").strip().upper()
    return ans.upper() == correct


def _round_to_10(value: float) -> int:
    return int(max(200, min(800, round(value / 10.0) * 10)))


def _score_section(m1_correct: int, m1_total: int, m2_correct: int, m2_total: int, m2_hard: bool) -> int:
    m1_ratio = (m1_correct / m1_total) if m1_total > 0 else 0.0
    m2_ratio = (m2_correct / m2_total) if m2_total > 0 else m1_ratio
    if m2_hard:
        # Hard Module 2 unlocks 440 - 800; weighted toward M1+M2 accuracy with realistic SAT curve
        weighted = 0.44 * m1_ratio + 0.56 * m2_ratio
        # Slight upward curve at top like Digital SAT equating
        curved = min(1.0, weighted ** 0.92)
        raw = 360 + 440 * curved
        return _round_to_10(raw)
    # Easy Module 2 caps around 600
    weighted = 0.45 * m1_ratio + 0.55 * m2_ratio
    raw = 200 + 400 * min(1.0, weighted)
    return min(600, _round_to_10(raw))


def compute_adaptive_sat_score(
    rw_m1_correct: int,
    rw_m1_total: int,
    rw_m2_correct: int,
    rw_m2_total: int,
    rw_m2_hard: bool,
    math_m1_correct: int,
    math_m1_total: int,
    math_m2_correct: int,
    math_m2_total: int,
    math_m2_hard: bool,
) -> dict:
    rw_score = _score_section(rw_m1_correct, rw_m1_total, rw_m2_correct, rw_m2_total, rw_m2_hard)
    math_score = _score_section(math_m1_correct, math_m1_total, math_m2_correct, math_m2_total, math_m2_hard)
    return {
        "rw_score": rw_score,
        "math_score": math_score,
        "total_score": rw_score + math_score,
        "rw_routed_hard": bool(rw_m2_hard),
        "math_routed_hard": bool(math_m2_hard),
    }


def compute_domain_mastery(baseline_bars: int, attempts: list[dict]) -> dict:
    """
    Blend your starting baseline bars (0 = not set) with live difficulty-weighted attempt performance.
    Prior weight = 6.0 so 1 lucky Easy answer cannot artificially spike bars to 7/7,
    while sustained Medium/Hard mastery moves bars cleanly toward 7/7.
    """
    base = max(0, min(7, int(baseline_bars)))
    prior_ratio = 0.5 if base == 0 else (base - 0.5) / 7.0
    prior_weight = 2.0 if base == 0 else 6.0

    diff_weights = {"Easy": 1.0, "Medium": 1.5, "Hard": 2.2}
    weighted_sum = prior_ratio * prior_weight
    total_weight = prior_weight
    correct_count = 0

    for att in attempts:
        w = diff_weights.get(att.get("difficulty") or "Medium", 1.5)
        is_ok = 1.0 if att.get("is_correct") else 0.0
        if is_ok > 0:
            correct_count += 1
        weighted_sum += w * is_ok
        total_weight += w

    blended_ratio = max(0.0, min(1.0, weighted_sum / total_weight))
    if attempts:
        bars = max(1, min(7, int(round(0.75 + blended_ratio * 6.25))))
    else:
        bars = base

    acc_pct = round((correct_count / len(attempts)) * 100, 1) if attempts else None
    band = SCORE_BANDS[bars]
    roi_priority = max(0, 7 - bars)

    return {
        "bars": bars,
        "baseline_bars": base,
        "delta_bars": bars - base,
        "difficulty_label": difficulty_for_bars(bars),
        "accuracy_pct": acc_pct,
        "attempts_count": len(attempts),
        "correct_count": correct_count,
        "band_score_estimate": band["label"],
        "band_midpoint": (int(band["min_score"]) + int(band["max_score"])) // 2,
        "roi_priority": roi_priority,
    }


def compute_projected_sat_scores(domain_masteries: dict[str, dict], baseline_total: int = 0) -> dict:
    """Estimate live 200-800 RW, Math, and Total SAT scores from weighted domain bars."""
    rw_num = 0.0
    rw_den = 0.0
    math_num = 0.0
    math_den = 0.0

    for dom_id, info in domain_masteries.items():
        dom = DOMAIN_MAP.get(dom_id)
        if not dom:
            continue
        if int(info.get("bars", 0)) <= 0:
            continue
        mid = float(info["band_midpoint"])
        w = float(dom.weight_pct)
        if dom.section == "reading_writing":
            rw_num += mid * w
            rw_den += w
        else:
            math_num += mid * w
            math_den += w

    # Calibrate slightly if no attempts yet so baseline matches Practice 4 (1120) realistically
    rw_raw = (rw_num / rw_den) if rw_den else 0
    math_raw = (math_num / math_den) if math_den else 0

    # Baseline calibration: Practice 4 has bars (7,7,5,5) RW (~640) and (2,5,2,2) Math (~480) -> 1120!
    rw_score = (_round_to_10(rw_raw * 0.96) if rw_raw < 740 else _round_to_10(rw_raw)) if rw_den else 0
    math_score = (_round_to_10(math_raw * 1.02) if math_raw < 740 else _round_to_10(math_raw)) if math_den else 0
    total = rw_score + math_score

    # Ensure if zero attempts exist, exact baseline total aligns closely
    total_attempts = sum(int(m.get("attempts_count", 0)) for m in domain_masteries.values())
    if total_attempts == 0 and baseline_total and rw_score > 0:
        # align total with the entered baseline
        rw_score = _round_to_10(rw_raw * 0.96)
        math_score = max(200, min(800, baseline_total - rw_score))
        total = rw_score + math_score

    return {
        "rw_score": rw_score,
        "math_score": math_score,
        "total_score": total,
    }


def compute_sm2_next_review(
    ease: float,
    interval_hours: float,
    repetitions: int,
    quality: int,
    now: datetime | None = None,
) -> tuple[float, float, int, str]:
    """
    Compressed 7-day sprint SM-2 spaced-repetition scheduler.
    quality: 1 (blackout), 2 (hard miss), 3 (hard pass), 4 (good pass), 5 (instant mastery).
    """
    q = max(0, min(5, int(quality)))
    now_dt = now or datetime.now(timezone.utc)

    new_ease = max(1.3, float(ease) + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)))

    if q < 3:
        new_reps = 0
        new_interval = 2.0  # Re-test in 2 hours
    else:
        new_reps = int(repetitions) + 1
        if new_reps == 1:
            new_interval = 8.0  # Same day evening check
        elif new_reps == 2:
            new_interval = 24.0  # Next day check
        else:
            new_interval = min(72.0, round(float(interval_hours) * new_ease, 2))

    next_dt = now_dt + timedelta(hours=new_interval)
    return round(new_ease, 3), float(new_interval), new_reps, next_dt.isoformat()
