import io
import re
import zipfile

import pymupdf

from backend.database import get_conn, init_db
from backend.gemini.pack_exporter import build_domain_packs_zip_bytes, build_drill_pack_pdf_bytes
from backend.gemini.prompt_engine import build_custom_gemini_quiz_prompt
from backend.gemini.skill_exporter import build_gemini_skill_zip_bytes
from backend.main import _select_questions, compute_dashboard_payload


def test_gemini_skill_zip_compliance_and_non_official_gate(tmp_path, monkeypatch):
    db_path = tmp_path / "skill.db"
    monkeypatch.setenv("SAT1600_DB_PATH", str(db_path))
    init_db(db_path, seed=True)

    with get_conn(db_path) as conn:
        dash = compute_dashboard_payload(conn)
        raw_default = build_gemini_skill_zip_bytes(conn, dash)
        raw_with_comm = build_gemini_skill_zip_bytes(conn, dash, include_non_official=True)

    assert len(raw_default) < 95 * 1024 * 1024
    with zipfile.ZipFile(io.BytesIO(raw_default), "r") as zf:
        names = zf.namelist()
        assert "SKILL.md" in names
        assert "references/student-profile.md" in names
        assert "references/sat-blueprint-and-timing.md" in names
        assert "references/archetype-playbook-46.md" in names
        assert "references/desmos-complete-handbook.md" in names
        assert "references/rw-grammar-vocab-handbook.md" in names
        assert "references/math-formulas-and-traps.md" in names
        assert "references/question-index.csv" in names
        for name in names:
            assert ".DS_Store" not in name
            assert "__MACOSX" not in name

        skill_md = zf.read("SKILL.md").decode("utf-8")
        assert skill_md.startswith("---\n")
        m_name = re.search(r"^name:\s*(.+)$", skill_md, re.MULTILINE)
        m_desc = re.search(r"^description:\s*(.+)$", skill_md, re.MULTILINE)
        assert m_name and re.fullmatch(r"[a-z0-9-]+", m_name.group(1).strip())
        assert m_desc and len(m_desc.group(1).strip()) <= 1024
        assert "SAT1600_SYNC" in skill_md

        for buzz in ("Studio", "Trap Autopsy", "Isomorphic Clones", "Mistake Clinic", "Battle Plan", "Sprint Plan", "Gauntlet", "Sync Hub", "Socratic Hint"):
            assert buzz not in skill_md, f"Found buzzword {buzz} in SKILL.md"

        # Default export MUST NOT include community_hard questions
        csv_default = zf.read("references/question-index.csv").decode("utf-8")
        assert "comm_" not in csv_default
        alg_default = zf.read("references/domain-algebra.md").decode("utf-8")
        assert "comm_m_alg" not in alg_default

    with zipfile.ZipFile(io.BytesIO(raw_with_comm), "r") as zf:
        csv_opt_in = zf.read("references/question-index.csv").decode("utf-8")
        assert "comm_" in csv_opt_in
        alg_opt_in = zf.read("references/domain-algebra.md").decode("utf-8")
        assert "Non-Official" in alg_opt_in


def test_domain_packs_drill_pack_pdf_and_quiz_prompt(tmp_path, monkeypatch):
    db_path = tmp_path / "packs.db"
    monkeypatch.setenv("SAT1600_DB_PATH", str(db_path))
    init_db(db_path, seed=True)

    with get_conn(db_path) as conn:
        dash = compute_dashboard_payload(conn)
        packs_raw = build_domain_packs_zip_bytes(conn, dash, raw_pdfs_dir=tmp_path)
        with zipfile.ZipFile(io.BytesIO(packs_raw), "r") as zf:
            names = zf.namelist()
            assert len(names) == 10
            pdf_bytes = zf.read("05_algebra.pdf")
            assert pdf_bytes[:4] == b"%PDF"

        qs = _select_questions(conn, domain_ids=["algebra"], limit=5)
        drill_raw = build_drill_pack_pdf_bytes(conn, qs, title="Algebra Test Pack", raw_pdfs_dir=tmp_path)
        doc = pymupdf.open(stream=drill_raw, filetype="pdf")
        assert len(doc) == 6
        doc.close()

        prompt = build_custom_gemini_quiz_prompt(
            dash,
            archetype_codes=["A1", "G4"],
            section="math",
            module_mode="module_2_hard",
            difficulties=["Hard"],
            goal="speed",
            count=8,
        )
        assert "A1" in prompt and "G4" in prompt
        assert "SAT1600_SYNC" in prompt


def test_multi_ai_skill_platforms_and_timeframe(tmp_path, monkeypatch):
    db_path = tmp_path / "platforms.db"
    monkeypatch.setenv("SAT1600_DB_PATH", str(db_path))
    init_db(db_path, seed=True)

    with get_conn(db_path) as conn:
        dash = compute_dashboard_payload(conn)

        claude_zip = build_gemini_skill_zip_bytes(conn, dash, timeframe_days=14, platform="claude")
        with zipfile.ZipFile(io.BytesIO(claude_zip), "r") as zf:
            names = zf.namelist()
            assert "CLAUDE_PROJECT_INSTRUCTIONS.md" in names
            skill_md = zf.read("SKILL.md").decode("utf-8")
            assert "14-Day Study Plan" in skill_md

        chatgpt_zip = build_gemini_skill_zip_bytes(conn, dash, timeframe_days=30, platform="chatgpt")
        with zipfile.ZipFile(io.BytesIO(chatgpt_zip), "r") as zf:
            names = zf.namelist()
            assert "CHATGPT_CUSTOM_GPT_INSTRUCTIONS.md" in names
            skill_md = zf.read("SKILL.md").decode("utf-8")
            assert "30-Day Study Plan" in skill_md


def test_export_web_seed_payload():
    from backend.export_web_seed import build_web_seed_payload

    payload = build_web_seed_payload()
    assert len(payload["builtin_questions"]) == 500
    assert len(payload["community_hard_questions"]) == 32
    assert len(payload["archetypes"]) == 46
    builtin_ids = {q["id"] for q in payload["builtin_questions"]}
    comm_ids = {q["id"] for q in payload["community_hard_questions"]}
    assert builtin_ids.isdisjoint(comm_ids)
