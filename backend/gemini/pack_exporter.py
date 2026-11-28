"""Lossless PDF Drill Pack & <=10-file 8-Domain Bundle exporter for Gemini Web & NotebookLM."""

from __future__ import annotations

import csv
import html
import io
from pathlib import Path
import sqlite3
from typing import Any
import zipfile

import pymupdf

from backend.database import get_raw_pdfs_dir, row_to_question
from backend.gemini.prompt_engine import format_profile_summary
from backend.taxonomy import DOMAINS


def _render_question_to_pdf_page(
    out_doc: pymupdf.Document,
    q: dict[str, Any],
    idx: int,
    include_answers: bool,
) -> None:
    page = out_doc.new_page(width=612, height=792)  # US Letter
    rect = pymupdf.Rect(42, 42, 570, 750)

    choices_html = ""
    if q.get("choices"):
        items = "".join(
            f"<li><b>{html.escape(c['label'])}.</b> {html.escape(c['text'])}</li>"
            for c in q["choices"]
        )
        choices_html = f"<ul style='margin-top:8px;padding-left:18px;'>{items}</ul>"
    else:
        choices_html = "<p style='color:#444;'><i>[Student-Produced Response — Grid-In]</i></p>"

    ans_html = ""
    if include_answers and q.get("correct_answer"):
        ans_html = (
            f"<div style='margin-top:14px;padding:10px;border:1px solid #cbd5e1;background:#f8fafc;'>"
            f"<b>Correct Answer:</b> {html.escape(str(q['correct_answer']))}<br/>"
            f"<b>Rationale:</b> {html.escape(q.get('rationale', ''))}"
            + (f"<br/><b>Desmos Tip:</b> {html.escape(q['desmos_tip'])}" if q.get("desmos_tip") else "")
            + "</div>"
        )

    passage_html = ""
    if q.get("passage"):
        passage_html = (
            f"<div style='margin:8px 0;padding:8px;background:#f1f5f9;font-size:10.5pt;'>"
            f"{html.escape(q['passage']).replace(chr(10), '<br/>')}</div>"
        )

    markup = f"""
    <div style="font-family:sans-serif;font-size:11pt;line-height:1.42;color:#0f172a;">
      <div style="font-size:9pt;color:#475569;border-bottom:1px solid #cbd5e1;padding-bottom:4px;margin-bottom:8px;">
        <b>#{idx}</b> | ID: <code>{html.escape(str(q['id']))}</code> | {html.escape(q['domain_name'])} | {html.escape(q['skill'])} | <b>{html.escape(q['difficulty'])}</b>
      </div>
      {passage_html}
      <p style="margin-top:6px;">{html.escape(q['prompt']).replace(chr(10), '<br/>')}</p>
      {choices_html}
      {ans_html}
    </div>
    """
    page.insert_htmlbox(rect, markup)


def _append_questions_to_pdf(
    out_doc: pymupdf.Document,
    questions: list[dict[str, Any]],
    raw_pdfs_dir: Path,
    include_answers: bool,
) -> None:
    open_sources: dict[str, pymupdf.Document] = {}
    inserted_source_pages: set[tuple[str, int]] = set()
    try:
        for idx, q in enumerate(questions, start=1):
            src_pdf = q.get("source_pdf") or ""
            src_pages = q.get("source_pages") or []
            src_path = (raw_pdfs_dir / Path(src_pdf).name) if src_pdf else None

            # Use lossless original PDF pages when imported with visual diagrams / source pages
            if src_pdf and src_pages and src_path and src_path.is_file():
                if src_pdf not in open_sources:
                    open_sources[src_pdf] = pymupdf.open(str(src_path))
                src_doc = open_sources[src_pdf]
                for p in src_pages:
                    key = (src_pdf, int(p))
                    if key in inserted_source_pages:
                        continue
                    if 0 <= int(p) < len(src_doc):
                        out_doc.insert_pdf(src_doc, from_page=int(p), to_page=int(p))
                        inserted_source_pages.add(key)
            else:
                _render_question_to_pdf_page(out_doc, q, idx, include_answers=include_answers)
    finally:
        for d in open_sources.values():
            d.close()


def build_drill_pack_pdf_bytes(
    conn: sqlite3.Connection,
    questions: list[dict[str, Any]],
    title: str = "SAT 1600 Practice Pack",
    include_answers: bool = True,
    raw_pdfs_dir: Path | None = None,
) -> bytes:
    """Build a compact single-PDF drill pack ready to drop into Gemini Web."""
    pdf_dir = raw_pdfs_dir or get_raw_pdfs_dir()
    out_doc = pymupdf.open()
    try:
        cover = out_doc.new_page(width=612, height=792)
        cover_html = f"""
        <div style="font-family:sans-serif;font-size:11.5pt;line-height:1.45;color:#0f172a;">
          <h1 style="color:#146eb4;margin-bottom:4px;">{html.escape(title)}</h1>
          <p style="color:#475569;margin-top:0;">SAT 1600 Practice Pack • {len(questions)} Questions</p>
          <div style="margin-top:14px;padding:12px;border:1px solid #93c5fd;background:#eff6ff;">
            <b>How to practice with this PDF on Gemini Web (gemini.google.com):</b><br/>
            1. Attach this PDF in a Gemini chat (alongside <code>/sat-1600-coach</code> if installed).<br/>
            2. Type: <i>"Quiz me one question at a time without showing the answer first. Give me a hint and Desmos expression if I get stuck."</i>
          </div>
          <h3 style="margin-top:16px;">Questions Included</h3>
          <ol style="font-size:9.5pt;">
            {''.join(f"<li><code>{html.escape(str(q['id']))}</code> [{html.escape(q.get('archetype_code', ''))}] — {html.escape(q['domain_name'])} / {html.escape(q['skill'])} ({html.escape(q['difficulty'])})</li>" for q in questions[:38])}
          </ol>
        </div>
        """
        cover.insert_htmlbox(pymupdf.Rect(42, 42, 570, 750), cover_html)
        _append_questions_to_pdf(out_doc, questions, pdf_dir, include_answers=include_answers)
        return out_doc.tobytes(garbage=4, deflate=True)
    finally:
        out_doc.close()


def build_domain_packs_zip_bytes(
    conn: sqlite3.Connection,
    dashboard_data: dict[str, Any],
    raw_pdfs_dir: Path | None = None,
    include_non_official: bool | None = None,
) -> bytes:
    """
    Create an archive with strictly <= 10 files (8 Domain PDFs + master_index.csv + mistakes_and_profile.md)
    fitting Gemini's 10-file limit and NotebookLM seamlessly.
    """
    from backend.database import get_settings

    settings = get_settings(conn)
    if include_non_official is None:
        include_non_official = settings.get("include_non_official", "false") == "true"

    pdf_dir = raw_pdfs_dir or get_raw_pdfs_dir()
    where_extra = "" if include_non_official else "AND source != 'community_hard'"
    rows = conn.execute(
        f"SELECT * FROM questions WHERE is_bluebook_active = 0 {where_extra} ORDER BY domain_id, difficulty, id"
    ).fetchall()
    all_qs = [row_to_question(r) for r in rows]
    by_domain: dict[str, list[dict[str, Any]]] = {d.id: [] for d in DOMAINS}
    for q in all_qs:
        by_domain.setdefault(q["domain_id"], []).append(q)

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
        for idx, dom in enumerate(DOMAINS, start=1):
            dom_qs = by_domain.get(dom.id, [])
            pdf_bytes = build_drill_pack_pdf_bytes(
                conn,
                dom_qs,
                title=f"{dom.name} ({dom.weight_pct}% of section)",
                include_answers=True,
                raw_pdfs_dir=pdf_dir,
            )
            zf.writestr(f"{idx:02d}_{dom.id}.pdf", pdf_bytes)

        # File 9: master_index.csv
        csv_buf = io.StringIO()
        writer = csv.writer(csv_buf)
        writer.writerow(["question_id", "source", "section", "domain_id", "domain_name", "skill", "difficulty", "type"])
        for q in all_qs:
            writer.writerow([q["id"], q["source"], q["section"], q["domain_id"], q["domain_name"], q["skill"], q["difficulty"], q["question_type"]])
        zf.writestr("09_master_index.csv", csv_buf.getvalue())

        # File 10: mistakes_and_profile.md
        prof_lines = [
            "# SAT 1600 — Profile & Active Error Log",
            "",
            format_profile_summary(dashboard_data),
            "",
            "## Active Missed Questions",
        ]
        due = conn.execute(
            """
            SELECT q.id, q.domain_id, q.skill, q.difficulty, q.prompt, q.correct_answer, s.times_missed
            FROM srs_cards s JOIN questions q ON q.id = s.question_id
            WHERE s.resolved = 0
            ORDER BY s.times_missed DESC
            """
        ).fetchall()
        for r in due:
            prof_lines.append(f"- `{r['id']}` ({r['domain_id']} / {r['skill']} / {r['difficulty']}): {' '.join(r['prompt'].split())[:140]} [Ans: {r['correct_answer']}]")
        zf.writestr("10_mistakes_and_profile.md", "\n".join(prof_lines) + "\n")

    return buf.getvalue()
