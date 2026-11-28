from backend.archetypes import ARCHETYPE_MAP, ARCHETYPES
from backend.seed.curriculum_data import DESMOS_TRICKS, PLAYBOOKS, VOCAB_CARDS
from backend.seed.explanations_enrichment import enrich_builtin_question
from backend.seed.questions_community_hard import COMMUNITY_HARD_QUESTIONS
from backend.seed.questions_math import MATH_QUESTIONS
from backend.seed.questions_rw import RW_QUESTIONS
from backend.seed.seven_day_plan import SEVEN_DAY_PLAN
from backend.taxonomy import DOMAINS, DOMAIN_MAP


def test_question_counts_and_unique_ids():
    all_q = [*MATH_QUESTIONS, *RW_QUESTIONS]
    assert len(MATH_QUESTIONS) == 60
    assert len(RW_QUESTIONS) == 48
    ids = [q["id"] for q in all_q]
    assert len(ids) == len(set(ids))


def test_all_8_domains_and_31_skills_covered():
    all_q = [*MATH_QUESTIONS, *RW_QUESTIONS]
    covered = set()
    for q in all_q:
        dom = DOMAIN_MAP[q["domain_id"]]
        assert q["section"] == dom.section
        assert q["skill"] in dom.skills, f"{q['id']} has unexpected skill {q['skill']}"
        assert q["difficulty"] in ("Easy", "Medium", "Hard")
        covered.add((q["domain_id"], q["skill"]))

        # Verify balanced unescaped $ delimiters for KaTeX rendering
        for field in ("passage", "prompt", "rationale"):
            txt = q.get(field, "")
            clean = txt.replace("\\$", "").replace("$$", "")
            assert clean.count("$") % 2 == 0, f"Unbalanced $ in {q['id']} {field}: {txt}"

        if q["question_type"] == "mcq":
            labels = [c["label"] for c in q["choices"]]
            assert labels == ["A", "B", "C", "D"], f"Invalid choices on {q['id']}"
            assert q["correct_answer"] in labels
        else:
            assert len(q["accepted_answers"]) >= 1
            assert q["correct_answer"]

    expected = {(d.id, s) for d in DOMAINS for s in d.skills}
    assert expected == covered


def test_archetypes_46_and_enrichment_preserves_builtin_items():
    assert len(ARCHETYPES) == 46
    for arch in ARCHETYPES:
        dom = DOMAIN_MAP[arch.domain_id]
        assert arch.section == dom.section
        assert arch.skill in dom.skills
        assert arch.how_to_spot
        assert arch.method
        assert arch.main_trap

    for q in [*MATH_QUESTIONS, *RW_QUESTIONS]:
        enriched = enrich_builtin_question(q)
        assert enriched["archetype_code"] in ARCHETYPE_MAP
        assert enriched["module_tier"] in ("module_1", "module_2_easy", "module_2_hard", "both")
        # Stems, passages, choices, and answers must be untouched
        assert enriched["passage"] == q["passage"]
        assert enriched["prompt"] == q["prompt"]
        assert enriched["choices"] == q["choices"]
        assert enriched["correct_answer"] == q["correct_answer"]
        assert enriched.get("accepted_answers") == q.get("accepted_answers")
        if q["section"] == "math":
            assert enriched.get("desmos_tip", "").strip(), f"Missing Desmos tip on {q['id']}"


def test_community_hard_32_questions_integrity():
    assert len(COMMUNITY_HARD_QUESTIONS) == 32
    math_comm = [q for q in COMMUNITY_HARD_QUESTIONS if q["section"] == "math"]
    rw_comm = [q for q in COMMUNITY_HARD_QUESTIONS if q["section"] == "reading_writing"]
    assert len(math_comm) == 20
    assert len(rw_comm) == 12

    ids = [q["id"] for q in COMMUNITY_HARD_QUESTIONS]
    assert len(ids) == len(set(ids))

    for q in COMMUNITY_HARD_QUESTIONS:
        assert q["source"] == "community_hard"
        assert q["module_tier"] == "module_2_hard"
        assert q["difficulty"] == "Hard"
        assert q["archetype_code"] in ARCHETYPE_MAP
        dom = DOMAIN_MAP[q["domain_id"]]
        assert q["skill"] in dom.skills
        assert q["rationale"].strip()
        if q["section"] == "math":
            assert q.get("desmos_tip", "").strip(), f"Missing Desmos tip on {q['id']}"
        for field in ("passage", "prompt", "rationale"):
            txt = q.get(field, "")
            clean = txt.replace("\\$", "").replace("$$", "")
            assert clean.count("$") % 2 == 0, f"Unbalanced $ in {q['id']} {field}: {txt}"
        if q["question_type"] == "mcq":
            labels = [c["label"] for c in q["choices"]]
            assert labels == ["A", "B", "C", "D"], f"Invalid choices on {q['id']}"
            assert q["correct_answer"] in labels
        else:
            assert q["accepted_answers"]
            assert q["correct_answer"]


def test_curriculum_desmos_playbooks_vocab_and_plan():
    assert len(DESMOS_TRICKS) == 12
    for t in DESMOS_TRICKS:
        assert t["expressions"]
        assert 0 <= t["syntax_quiz"]["correct_index"] < len(t["syntax_quiz"]["options"])

    assert len(PLAYBOOKS["math_formula_vault"]["formulas"]) == 25
    assert len(VOCAB_CARDS) == 60
    words = [v["word"] for v in VOCAB_CARDS]
    assert len(words) == len(set(words))

    assert [d["day"] for d in SEVEN_DAY_PLAN] == [1, 2, 3, 4, 5, 6, 7]
    banned = ("Studio", "Battle Plan", "Sprint Plan", "Mistake Clinic", "Gauntlet", "Zero-Mercy")
    for day in SEVEN_DAY_PLAN:
        assert len(day["tasks"]) >= 3
        for b in banned:
            assert b not in day["title"]
            assert b not in day["subtitle"]
            assert b not in day["roi_focus"]
        for task in day["tasks"]:
            assert task["action_type"] in ("drill", "playbook", "desmos", "mock", "gemini_review", "mistakes")


def test_expanded_392_questions_integrity():
    from backend.seed.questions_expanded import EXPANDED_BUILTIN_QUESTIONS

    assert len(EXPANDED_BUILTIN_QUESTIONS) == 392
    exp_math = [q for q in EXPANDED_BUILTIN_QUESTIONS if q["section"] == "math"]
    exp_rw = [q for q in EXPANDED_BUILTIN_QUESTIONS if q["section"] == "reading_writing"]
    assert len(exp_math) == 240
    assert len(exp_rw) == 152

    all_500 = [*MATH_QUESTIONS, *RW_QUESTIONS, *EXPANDED_BUILTIN_QUESTIONS]
    assert len(all_500) == 500
    all_532 = [*all_500, *COMMUNITY_HARD_QUESTIONS]
    all_ids = [q["id"] for q in all_532]
    assert len(all_ids) == len(set(all_ids)) == 532

    arch_counts: dict[str, int] = {a.code: 0 for a in ARCHETYPES}
    for q in EXPANDED_BUILTIN_QUESTIONS:
        enriched = enrich_builtin_question(q)
        dom = DOMAIN_MAP[enriched["domain_id"]]
        assert enriched["source"] == "builtin"
        assert enriched["section"] == dom.section
        assert enriched["skill"] in dom.skills, f"{enriched['id']} bad skill {enriched['skill']}"
        assert enriched["archetype_code"] in ARCHETYPE_MAP
        assert enriched["difficulty"] in ("Easy", "Medium", "Hard")
        for field in ("passage", "prompt", "rationale"):
            txt = enriched.get(field, "")
            clean = txt.replace("\\$", "").replace("$$", "")
            assert clean.count("$") % 2 == 0, f"Unbalanced $ in {enriched['id']} {field}: {txt}"
        if enriched["section"] == "math":
            assert enriched.get("desmos_tip", "").strip(), f"Missing desmos_tip on {enriched['id']}"
        if enriched["question_type"] == "mcq":
            texts = [c["text"] for c in enriched["choices"]]
            assert [c["label"] for c in enriched["choices"]] == ["A", "B", "C", "D"]
            assert len(set(texts)) == 4, f"Duplicate choices in {enriched['id']}: {texts}"
            assert enriched["correct_answer"] in ("A", "B", "C", "D")
            for c_txt in texts:
                clean_c = c_txt.replace("\\$", "").replace("$$", "")
                assert clean_c.count("$") % 2 == 0, f"Unbalanced $ in choice of {enriched['id']}: {c_txt}"
        else:
            assert len(enriched["accepted_answers"]) >= 1
            assert enriched["correct_answer"]

    for q in all_500:
        en = enrich_builtin_question(q)
        arch_counts[en["archetype_code"]] += 1

    for code, cnt in arch_counts.items():
        assert cnt >= 6, f"Archetype {code} has only {cnt} built-in items (< 6)"

    banned_draft = ("Wait:", "Wait—", "Wait —", "Wait carefully", "Let's ")
    for q in EXPANDED_BUILTIN_QUESTIONS:
        blob = " ".join([
            q.get("passage", ""),
            q.get("prompt", ""),
            q.get("rationale", ""),
            " ".join(c["text"] for c in q.get("choices", [])),
            " ".join(q.get("trap_analysis", {}).values()),
        ])
        for phrase in banned_draft:
            assert phrase not in blob, f"Stray draft text {phrase!r} in {q['id']}"
