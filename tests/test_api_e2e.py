import io
import json
import zipfile

from fastapi.testclient import TestClient

from backend.database import init_db
from backend.main import app


def test_full_api_e2e_workflow(tmp_path, monkeypatch):
    db_path = tmp_path / "e2e.db"
    media_dir = tmp_path / "media"
    raw_dir = tmp_path / "raw_pdfs"
    monkeypatch.setenv("SAT1600_DB_PATH", str(db_path))
    monkeypatch.setenv("SAT1600_MEDIA_DIR", str(media_dir))
    monkeypatch.setenv("SAT1600_RAW_PDFS_DIR", str(raw_dir))
    init_db(db_path, seed=True)

    with TestClient(app) as client:
        # 1. Health & Baseline Dashboard (500 official/built-in active; Non-Official OFF by default)
        h = client.get("/api/health").json()
        assert h["question_count"] == 500

        dash = client.get("/api/dashboard").json()
        assert dash["scores"]["total_score"] == 0  # fresh start, nothing pre-filled
        assert all(d["bars"] == 0 for d in dash["domains"])
        assert dash["include_non_official"] is False
        assert dash["bank_summary"]["total_active_questions"] == 500
        assert dash["bank_summary"]["community_hard_questions"] == 32
        assert len(dash["domains"]) == 8
        assert len(dash["archetype_stats"]) == 46

        q_default = client.get("/api/questions?limit=600").json()
        assert q_default["total"] == 500
        assert all(item["source"] != "community_hard" for item in q_default["items"])
        assert client.get("/api/questions?source=community_hard").json()["total"] == 0

        # 2. Archetypes Endpoint (46 specific archetypes)
        archs = client.get("/api/archetypes").json()
        assert len(archs["archetypes"]) == 46

        # 3. Non-Official Opt-In Gate (OFF 500 -> ON 532 -> OFF 500)
        u_on = client.put("/api/diagnostic", json={"include_non_official": True}).json()
        assert u_on["include_non_official"] is True
        assert u_on["bank_summary"]["total_active_questions"] == 532
        q_comm = client.get("/api/questions?source=community_hard&limit=50").json()
        assert q_comm["total"] == 32
        assert all(item["is_non_official"] is True for item in q_comm["items"])

        u_off = client.put("/api/diagnostic", json={"include_non_official": False}).json()
        assert u_off["include_non_official"] is False
        assert u_off["bank_summary"]["total_active_questions"] == 500
        assert client.get("/api/questions?source=community_hard").json()["total"] == 0

        # 4. Update diagnostic bars & restore
        u = client.put("/api/diagnostic", json={"domains": {"algebra": 4}}).json()
        alg_dom = [d for d in u["domains"] if d["id"] == "algebra"][0]
        assert alg_dom["baseline_bars"] == 4
        client.put("/api/diagnostic", json={"domains": {"algebra": 2}})

        # 5. Archetype Drill & Pacing Tracking + Rapid Drill + Mistakes SRS
        sess = client.post(
            "/api/sessions",
            json={"mode": "rapid_drill", "archetype_codes": ["A1"], "limit": 3},
        ).json()
        assert len(sess["questions"]) >= 1
        first_q = sess["questions"][0]
        assert first_q["archetype_code"] == "A1"
        wrong_ans = "99999" if first_q["question_type"] == "spr" else (
            "A" if first_q["correct_answer"] != "A" else "B"
        )
        ans_res = client.post(
            f"/api/sessions/{sess['id']}/answer",
            json={"question_id": first_q["id"], "user_answer": wrong_ans, "time_spent_sec": 42},
        ).json()
        assert ans_res["is_correct"] is False
        assert ans_res["rationale"]
        assert ans_res["desmos_tip"]

        dash_paced = client.get("/api/dashboard").json()
        assert dash_paced["pacing_summary"]["math_avg_sec"] == 42.0

        mistakes = client.get("/api/mistakes").json()
        assert mistakes["total_unresolved"] >= 1
        assert any(c["question"]["id"] == first_q["id"] for c in mistakes["cards"])

        rev = client.post(
            f"/api/mistakes/{first_q['id']}/review",
            json={"mistake_reason": "missed_desmos", "quality": 5, "resolved": True},
        ).json()
        assert rev["resolved"] == 1

        # 6. Single-Module Modes: Module 1 (with cutoff routing message) & Module 2 Hard
        m1_sess = client.post(
            "/api/sessions",
            json={"mode": "module_1", "section": "math", "limit": 6},
        ).json()
        assert len(m1_sess["questions"]) == 6
        for mq in m1_sess["questions"][:5]:
            full_q = client.get(f"/api/questions/{mq['id']}").json()
            client.post(
                f"/api/sessions/{m1_sess['id']}/answer",
                json={"question_id": mq["id"], "user_answer": full_q["correct_answer"], "time_spent_sec": 55},
            )
        m1_done = client.post(f"/api/sessions/{m1_sess['id']}/complete").json()
        assert "routing_message" in m1_done
        assert "Cleared Hard Module 2 cutoff" in m1_done["routing_message"]

        m2h_sess = client.post(
            "/api/sessions",
            json={"mode": "module_2_hard", "section": "reading_writing", "limit": 6},
        ).json()
        assert len(m2h_sess["questions"]) == 6

        # 7. Adaptive Mock Module 1 -> Module 2 -> Complete
        mock = client.post(
            "/api/sessions",
            json={"mode": "adaptive_mock", "mock_scale": "compact"},
        ).json()
        assert mock["config"]["stage"] == "rw_m1"
        assert len(mock["questions"]) == 10
        for mq in mock["questions"][:8]:
            full_q = client.get(f"/api/questions/{mq['id']}").json()
            client.post(
                f"/api/sessions/{mock['id']}/answer",
                json={"question_id": mq["id"], "user_answer": full_q["correct_answer"]},
            )
        m2 = client.post(f"/api/sessions/{mock['id']}/advance-module").json()
        assert m2["config"]["stage"] == "rw_m2"
        assert m2["config"]["rw_m2_hard"] is True
        assert len(m2["questions"]) == 20

        m3 = client.post(f"/api/sessions/{mock['id']}/advance-module").json()
        assert m3["config"]["stage"] == "math_m1"
        m4 = client.post(f"/api/sessions/{mock['id']}/advance-module").json()
        assert m4["config"]["stage"] == "math_m2"
        done = client.post(f"/api/sessions/{mock['id']}/complete").json()
        assert done["status"] == "completed"
        assert 400 <= done["projected_total"] <= 1600

        # 8. 7-Day Schedule & Vocab Review
        plan = client.get("/api/plan").json()
        assert len(plan["days"]) == 7
        t_id = plan["days"][0]["tasks"][0]["id"]
        patched = client.patch(f"/api/plan/{t_id}", json={"completed": True}).json()
        assert patched["completed"] is True

        v_res = client.post("/api/vocab/corroborate/review", json={"rating": "easy"}).json()
        assert v_res["mastery_level"] >= 2

        # 9. Gemini Quiz Designer, Prompt Engine, Two-Way SAT1600_SYNC & JSON Clones
        qp_res = client.post(
            "/api/gemini/quiz-prompt",
            json={
                "archetype_codes": ["A1", "G4"],
                "section": "math",
                "module_mode": "module_2_hard",
                "difficulties": ["Hard"],
                "goal": "speed",
                "count": 8,
            },
        )
        assert qp_res.status_code == 200
        assert "A1" in qp_res.json()["prompt"]

        sync_payload = {
            "type": "SAT1600_SYNC",
            "title": "Gemini Algebra Quick Drill",
            "results": [
                {
                    "question_id": first_q["id"],
                    "user_answer": wrong_ans,
                    "is_correct": False,
                    "time_spent_sec": 60,
                    "mistake_reason": "concept_gap",
                }
            ],
        }
        sync_res = client.post(
            "/api/gemini/sync-session",
            json={"raw_text": f"Here is your sync block:\n```json\n{json.dumps(sync_payload)}\n```"},
        )
        assert sync_res.status_code == 200
        sync_data = sync_res.json()
        assert sync_data["type"] == "synced_session"
        assert sync_data["synced_attempts"] == 1
        assert sync_data["mistakes_added"] == 1

        clone_md = """Here are extra questions:
```json
[
  {
    "domain_id": "algebra",
    "skill": "Linear functions",
    "difficulty": "Hard",
    "question_type": "mcq",
    "prompt": "If f(x) = 3x - 4, what is f(5)?",
    "choices": [{"label":"A","text":"10"},{"label":"B","text":"11"},{"label":"C","text":"12"},{"label":"D","text":"15"}],
    "correct_answer": "B",
    "rationale": "3(5)-4 = 11."
  }
]
```"""
        imp = client.post("/api/gemini/import-note", json={"content": clone_md}).json()
        assert imp["type"] == "imported_questions"
        assert imp["added"] == 1

        p_res = client.post(
            "/api/gemini/prompt",
            json={"kind": "question", "question_id": first_q["id"], "mode": "hint"},
        ).json()
        assert "DO NOT reveal" in p_res["prompt"]

        skill_resp = client.get("/api/gemini/export/skill-zip")
        assert skill_resp.status_code == 200
        with zipfile.ZipFile(io.BytesIO(skill_resp.content)) as zf:
            assert "SKILL.md" in zf.namelist()

        drill_resp = client.post(
            "/api/gemini/export/drill-pack",
            json={"domain_ids": ["algebra"], "limit": 5},
        )
        assert drill_resp.status_code == 200
        assert drill_resp.content[:4] == b"%PDF"
