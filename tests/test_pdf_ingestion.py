from pathlib import Path
from PIL import Image
import pymupdf

from backend.database import get_conn, init_db, row_to_question
from backend.ingest.cb_pdf_parser import ingest_pdf_file


def _build_synthetic_cb_qb_pdf(path: Path) -> None:
    doc = pymupdf.open()

    # Page 1: Wrapped R&W item (inline Answer + Rationale)
    p1 = doc.new_page(width=612, height=792)
    p1.insert_text((50, 50), "Question ID 960dec02", fontsize=11)
    p1.insert_text((50, 70), "Assessment   Test                Domain            Skill        Difficulty", fontsize=9)
    p1.insert_text((50, 88), "SAT          Reading and Writing Standard English  Boundaries   Medium", fontsize=9)
    p1.insert_text((50, 102), "                                 Conventions", fontsize=9)
    p1.insert_text((50, 132), "Astronomers mapped the distant nebula; ______ they spotted a faint companion star.", fontsize=10.5)
    p1.insert_text((50, 152), "Which choice completes the text so that it conforms to the conventions of Standard English?", fontsize=10.5)
    p1.insert_text((50, 176), "A. however", fontsize=10)
    p1.insert_text((50, 194), "B. however,", fontsize=10)
    p1.insert_text((50, 212), "C. therefore", fontsize=10)
    p1.insert_text((50, 230), "D. moreover", fontsize=10)
    p1.insert_text((50, 265), "ID: 960dec02 Answer", fontsize=10.5)
    p1.insert_text((50, 283), "Correct Answer: B", fontsize=10.5)
    p1.insert_text((50, 303), "Rationale", fontsize=10.5)
    p1.insert_text((50, 321), "Choice B is the best answer. After a semicolon, a comma follows the introductory adverb.", fontsize=10)
    p1.insert_text((50, 339), "Question Difficulty: Medium", fontsize=9.5)

    # Page 2: Math item WITH vector diagram (triangle + axes) + inline Answer
    p2 = doc.new_page(width=612, height=792)
    p2.insert_text((50, 50), "Question ID ab12cd34", fontsize=11)
    p2.insert_text((50, 70), "Assessment   Test   Domain                     Skill                          Difficulty", fontsize=9)
    p2.insert_text((50, 88), "SAT          Math   Geometry and Trigonometry  Right triangles and trigonometry Hard", fontsize=9)
    # Draw vector triangle diagram (> 6 segments)
    shape = p2.new_shape()
    shape.draw_line((80, 220), (200, 220))
    shape.draw_line((200, 220), (200, 130))
    shape.draw_line((200, 130), (80, 220))
    shape.draw_rect(pymupdf.Rect(188, 208, 200, 220))
    shape.draw_line((70, 235), (220, 235))
    shape.draw_line((75, 120), (75, 240))
    shape.draw_circle((140, 175), 3)
    shape.finish(color=(0, 0, 0), width=1.5)
    shape.commit()

    p2.insert_text((50, 260), "In the right triangle shown, what is the length of the hypotenuse?", fontsize=10.5)
    p2.insert_text((50, 284), "A. 10", fontsize=10)
    p2.insert_text((50, 302), "B. 12", fontsize=10)
    p2.insert_text((50, 320), "C. 15", fontsize=10)
    p2.insert_text((50, 338), "D. 17", fontsize=10)
    p2.insert_text((50, 375), "ID: ab12cd34 Answer", fontsize=10.5)
    p2.insert_text((50, 393), "Correct Answer: C", fontsize=10.5)
    p2.insert_text((50, 413), "Rationale", fontsize=10.5)
    p2.insert_text((50, 431), "Using 9-12-15 triple gives 15.", fontsize=10)

    # Page 3: Math SPR with trailing Answer Key section
    p3 = doc.new_page(width=612, height=792)
    p3.insert_text((50, 50), "Question ID ef56gh78", fontsize=11)
    p3.insert_text((50, 70), "Assessment Test Domain Skill Difficulty", fontsize=9)
    p3.insert_text((50, 88), "SAT Math Algebra Linear equations in one variable Easy", fontsize=9)
    p3.insert_text((50, 122), "If 4x - 2 = 4, what is the value of x?", fontsize=10.5)

    p4 = doc.new_page(width=612, height=792)
    p4.insert_text((50, 50), "Answer Key", fontsize=13)
    p4.insert_text((50, 80), "ID: ef56gh78 Answer", fontsize=10.5)
    p4.insert_text((50, 98), "Correct Answer: 3/2, 1.5", fontsize=10.5)
    p4.insert_text((50, 118), "Rationale", fontsize=10.5)
    p4.insert_text((50, 136), "4x = 6 so x = 3/2 = 1.5.", fontsize=10)

    doc.save(str(path))
    doc.close()


def _build_synthetic_linear_pdf(path: Path) -> None:
    doc = pymupdf.open()
    p = doc.new_page(width=612, height=792)
    p.insert_text((50, 50), "Section 1, Module 1: Reading and Writing", fontsize=12)
    p.insert_text((50, 90), "1. Coastal wetlands absorb storm surges effectively. Which choice best states the main idea?", fontsize=10.5)
    p.insert_text((50, 115), "A. Wetlands prevent rainfall.", fontsize=10)
    p.insert_text((50, 132), "B. Wetlands buffer storm surges.", fontsize=10)
    p.insert_text((50, 149), "C. Storms create wetlands.", fontsize=10)
    p.insert_text((50, 166), "D. Coastal tides never vary.", fontsize=10)
    doc.save(str(path))
    doc.close()


def test_qb_pdf_ingestion_wrapped_headers_visual_crops_and_dedup(tmp_path, monkeypatch):
    db_path = tmp_path / "test.db"
    media_dir = tmp_path / "media"
    monkeypatch.setenv("SAT1600_DB_PATH", str(db_path))
    monkeypatch.setenv("SAT1600_MEDIA_DIR", str(media_dir))
    init_db(db_path, seed=False)

    pdf_path = tmp_path / "cb_qb_sample.pdf"
    _build_synthetic_cb_qb_pdf(pdf_path)

    with get_conn(db_path) as conn:
        rep = ingest_pdf_file(pdf_path, conn, media_dir=media_dir)
        assert rep["format"] == "college_board_qb"
        assert rep["added"] == 3
        assert rep["visual_crops"] == 3

        q1 = row_to_question(conn.execute("SELECT * FROM questions WHERE id = '960dec02'").fetchone())
        assert q1["domain_id"] == "standard_english"
        assert q1["skill"] == "Boundaries"
        assert q1["difficulty"] == "Medium"
        assert q1["correct_answer"] == "B"
        assert "semicolon" in q1["rationale"]
        assert "960dec02_q.png" == q1["image_path"]

        q2 = row_to_question(conn.execute("SELECT * FROM questions WHERE id = 'ab12cd34'").fetchone())
        assert q2["domain_id"] == "geometry_trig"
        assert q2["has_visual"] is True
        assert q2["correct_answer"] == "C"
        img_file = media_dir / q2["image_path"]
        assert img_file.is_file()
        with Image.open(img_file) as im:
            # Verify non-empty PNG crop and ensure height strictly excludes the answer section at y=375..431!
            assert im.width > 500
            assert im.height < 580  # ~230pt span * 2x zoom ~ 460px (< 580px, proving answer region below was NOT included!)

        q3 = row_to_question(conn.execute("SELECT * FROM questions WHERE id = 'ef56gh78'").fetchone())
        assert q3["question_type"] == "spr"
        assert q3["domain_id"] == "algebra"
        assert q3["correct_answer"] == "3/2"
        assert set(q3["accepted_answers"]) == {"3/2", "1.5"}

        # Re-ingesting identical PDF deduplicates cleanly
        rep2 = ingest_pdf_file(pdf_path, conn, media_dir=media_dir)
        assert rep2["added"] == 0
        assert rep2["skipped"] == 3


def test_linear_practice_test_flags_bluebook_active(tmp_path, monkeypatch):
    db_path = tmp_path / "test_lin.db"
    media_dir = tmp_path / "media_lin"
    monkeypatch.setenv("SAT1600_DB_PATH", str(db_path))
    monkeypatch.setenv("SAT1600_MEDIA_DIR", str(media_dir))
    init_db(db_path, seed=False)

    lin_pdf = tmp_path / "sat-practice-test-1-linear.pdf"
    _build_synthetic_linear_pdf(lin_pdf)

    with get_conn(db_path) as conn:
        rep = ingest_pdf_file(lin_pdf, conn, media_dir=media_dir)
        assert rep["format"] == "college_board_linear"
        assert rep["added"] == 1
        assert any("Bluebook" in w for w in rep["warnings"])
        row = conn.execute("SELECT * FROM questions").fetchone()
        assert row["is_bluebook_active"] == 1


def test_normalize_difficulty_ignores_difficulty_column_header():
    from backend.taxonomy import normalize_difficulty

    assert normalize_difficulty("Assessment Test Domain Skill Difficulty SAT Math Algebra Easy") == "Easy"
    assert normalize_difficulty("Assessment Test Domain Skill Difficulty SAT Math Algebra Medium") == "Medium"
    assert normalize_difficulty("Assessment Test Domain Skill Difficulty SAT Math Algebra Hard") == "Hard"


def test_qb_pdf_does_not_split_lowercase_rationale_inside_choice(tmp_path, monkeypatch):
    db_path = tmp_path / "test_rat.db"
    media_dir = tmp_path / "media_rat"
    monkeypatch.setenv("SAT1600_DB_PATH", str(db_path))
    monkeypatch.setenv("SAT1600_MEDIA_DIR", str(media_dir))
    init_db(db_path, seed=False)

    pdf_path = tmp_path / "cb_lowercase_rationale.pdf"
    doc = pymupdf.open()
    p = doc.new_page(width=612, height=792)
    p.insert_text((50, 50), "Question ID 35b46381", fontsize=11)
    p.insert_text((50, 70), "Assessment Test Domain Skill Difficulty", fontsize=9)
    p.insert_text((50, 88), "SAT Reading and Writing Information and Ideas Central Ideas and Details Hard", fontsize=9)
    p.insert_text((50, 118), "Question", fontsize=10)
    p.insert_text((50, 138), "Which choice best states the main idea of the text?", fontsize=10.5)
    p.insert_text((50, 162), "A. First choice.", fontsize=10)
    p.insert_text((50, 180), "B. Second choice saying that the", fontsize=10)
    p.insert_text((50, 196), "rationale for theoretical consideration is no longer valid.", fontsize=10)
    p.insert_text((50, 214), "C. Third choice.", fontsize=10)
    p.insert_text((50, 232), "D. Fourth choice.", fontsize=10)
    p.insert_text((50, 260), "ID: 35b46381 Answer", fontsize=10.5)
    p.insert_text((50, 278), "Correct Answer: B", fontsize=10.5)
    p.insert_text((50, 298), "Rationale", fontsize=10.5)
    p.insert_text((50, 316), "Choice B is the best answer.", fontsize=10)
    doc.save(str(pdf_path))
    doc.close()

    with get_conn(db_path) as conn:
        ingest_pdf_file(pdf_path, conn, media_dir=media_dir)
        q = row_to_question(conn.execute("SELECT * FROM questions WHERE id = '35b46381'").fetchone())
        assert len(q["choices"]) == 4
        assert [c["label"] for c in q["choices"]] == ["A", "B", "C", "D"]
        assert "rationale for theoretical consideration" in q["choices"][1]["text"]
        assert "Correct Answer" not in q["rationale"]
