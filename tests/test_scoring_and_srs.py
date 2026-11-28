from datetime import datetime, timezone

from backend.scoring import (
    compute_adaptive_sat_score,
    compute_domain_mastery,
    compute_projected_sat_scores,
    compute_sm2_next_review,
    grade_question,
    grade_spr,
)


def test_grade_spr_equivalents_and_edge_cases():
    assert grade_spr("3/2", ["1.5"])
    assert grade_spr("1.5", ["3/2"])
    assert grade_spr("-3/2", ["-1.5"])
    assert grade_spr(".5", ["0.5", "1/2"])
    assert grade_spr("1,200", ["1200"])
    assert grade_spr("$80", ["80"])
    assert grade_spr("20.5", ["41/2"])
    # Repeating decimal SAT truncations/roundings
    assert grade_spr(".666", ["2/3"])
    assert grade_spr("0.667", ["2/3"])
    assert grade_spr("1.333", ["4/3"])
    # Terminating fraction must NOT falsely accept imprecise decimal
    assert not grade_spr("0.501", ["1/2"])
    # Incomplete repeating precision must fail
    assert not grade_spr("0.6", ["2/3"])
    # Malformed / empty input safely returns False
    assert not grade_spr("", ["5"])
    assert not grade_spr("abc", ["5"])
    assert not grade_spr("1/0", ["5"])


def test_grade_question_mcq_and_spr():
    mcq = {"question_type": "mcq", "correct_answer": "B"}
    assert grade_question(mcq, "b")
    assert grade_question(mcq, "B")
    assert not grade_question(mcq, "A")

    spr = {"question_type": "spr", "correct_answer": "41/2", "accepted_answers": ["20.5", "41/2"]}
    assert grade_question(spr, "20.5")
    assert grade_question(spr, "41/2")
    assert not grade_question(spr, "20")


def test_adaptive_sat_scoring_routing_and_ceiling():
    easy_routed = compute_adaptive_sat_score(
        rw_m1_correct=10,
        rw_m1_total=27,
        rw_m2_correct=27,
        rw_m2_total=27,
        rw_m2_hard=False,
        math_m1_correct=8,
        math_m1_total=22,
        math_m2_correct=22,
        math_m2_total=22,
        math_m2_hard=False,
    )
    assert easy_routed["rw_score"] <= 600
    assert easy_routed["math_score"] <= 600

    perfect = compute_adaptive_sat_score(27, 27, 27, 27, True, 22, 22, 22, 22, True)
    assert perfect["rw_score"] == 800
    assert perfect["math_score"] == 800
    assert perfect["total_score"] == 1600


def test_bayesian_domain_mastery_resists_single_lucky_easy():
    # Starting at 2/7 bars: 1 lucky Easy attempt should NOT jump straight to 7/7!
    one_easy = compute_domain_mastery(2, [{"difficulty": "Easy", "is_correct": True}])
    assert one_easy["bars"] <= 3

    # Sustained Hard & Medium mastery moves 2/7 steadily toward 6-7/7
    many_hard = compute_domain_mastery(
        2,
        [{"difficulty": "Hard", "is_correct": True} for _ in range(12)],
    )
    assert many_hard["bars"] >= 6
    assert many_hard["delta_bars"] >= 4


def test_projected_baseline_matches_practice4():
    bars = {
        "info_ideas": compute_domain_mastery(7, []),
        "craft_structure": compute_domain_mastery(7, []),
        "expression_ideas": compute_domain_mastery(5, []),
        "standard_english": compute_domain_mastery(5, []),
        "algebra": compute_domain_mastery(2, []),
        "advanced_math": compute_domain_mastery(5, []),
        "problem_solving_data": compute_domain_mastery(2, []),
        "geometry_trig": compute_domain_mastery(2, []),
    }
    proj = compute_projected_sat_scores(bars, baseline_total=1120)
    assert proj["total_score"] == 1120


def test_sm2_compressed_7day_schedule():
    now = datetime(2026, 11, 28, 10, 0, tzinfo=timezone.utc)
    # Fail -> 2 hours
    e1, ivl1, rep1, _ = compute_sm2_next_review(2.3, 8.0, 1, 1, now=now)
    assert rep1 == 0
    assert ivl1 == 2.0
    # Pass 1 -> 8h, Pass 2 -> 24h, Pass 3 -> capped <= 72h
    e2, ivl2, rep2, _ = compute_sm2_next_review(e1, ivl1, rep1, 4, now=now)
    assert rep2 == 1 and ivl2 == 8.0
    e3, ivl3, rep3, _ = compute_sm2_next_review(e2, ivl2, rep2, 4, now=now)
    assert rep3 == 2 and ivl3 == 24.0
    _, ivl4, rep4, _ = compute_sm2_next_review(e3, ivl3, rep3, 5, now=now)
    assert rep4 == 3 and 24.0 < ivl4 <= 72.0
