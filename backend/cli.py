"""CLI utility for bulk PDF ingestion, Gemini Skill & Domain Pack export, and DB stats."""

from __future__ import annotations

import argparse
from pathlib import Path
import sys

from backend.database import get_conn, get_raw_pdfs_dir, init_db
from backend.gemini.pack_exporter import build_domain_packs_zip_bytes, build_drill_pack_pdf_bytes
from backend.gemini.skill_exporter import build_gemini_skill_zip_bytes
from backend.ingest.cb_pdf_parser import ingest_pdf_file
from backend.ingest.structured_importer import import_structured_payload
from backend.main import _select_questions, compute_dashboard_payload


def cmd_ingest(target: Path) -> None:
    init_db()
    files = sorted(target.glob("**/*")) if target.is_dir() else [target]
    with get_conn() as conn:
        for p in files:
            if not p.is_file():
                continue
            suf = p.suffix.lower()
            if suf == ".pdf":
                rep = ingest_pdf_file(p, conn)
                print(f"[PDF] {rep['filename']}: format={rep['format']} added={rep['added']} updated={rep['updated']} skipped={rep['skipped']} crops={rep['visual_crops']}")
                for w in rep["warnings"]:
                    print(f"  WARN: {w}")
            elif suf in (".json", ".csv"):
                rep = import_structured_payload(p.read_text(encoding="utf-8", errors="ignore"), suf.lstrip("."), conn, filename=p.name)
                print(f"[{suf.upper()}] {rep['filename']}: added={rep['added']} updated={rep['updated']} skipped={rep['skipped']}")


def cmd_export_skill(out_path: Path) -> None:
    init_db()
    with get_conn() as conn:
        dash = compute_dashboard_payload(conn)
        data = build_gemini_skill_zip_bytes(conn, dash)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(data)
    print(f"Wrote Gemini Web Skill package -> {out_path} ({len(data):,} bytes)")


def cmd_export_packs(out_path: Path) -> None:
    init_db()
    with get_conn() as conn:
        dash = compute_dashboard_payload(conn)
        data = build_domain_packs_zip_bytes(conn, dash, raw_pdfs_dir=get_raw_pdfs_dir())
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(data)
    print(f"Wrote 8-Domain Pack bundle -> {out_path} ({len(data):,} bytes)")


def cmd_export_drill(args: argparse.Namespace) -> None:
    init_db()
    with get_conn() as conn:
        qs = _select_questions(
            conn,
            domain_ids=[args.domain] if args.domain else None,
            difficulties=[args.difficulty] if args.difficulty else None,
            only_missed=args.only_missed,
            limit=args.limit,
        )
        if not qs:
            print("No matching questions found.", file=sys.stderr)
            sys.exit(1)
        data = build_drill_pack_pdf_bytes(
            conn,
            qs,
            title=args.title or "SAT 1600 Drill Pack",
            include_answers=not args.no_answers,
            raw_pdfs_dir=get_raw_pdfs_dir(),
        )
    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(data)
    print(f"Wrote {len(qs)}-question drill PDF -> {out_path} ({len(data):,} bytes)")


def cmd_stats() -> None:
    init_db()
    with get_conn() as conn:
        dash = compute_dashboard_payload(conn)
    print(f"Projected Score: {dash['scores']['total_score']} (RW {dash['scores']['rw_score']} | Math {dash['scores']['math_score']})")
    print(f"Bank: {dash['bank_summary']['total_questions']} total ({dash['bank_summary']['imported_questions']} imported, {dash['bank_summary']['builtin_questions']} built-in)")
    for d in dash["domains"]:
        print(f"  - {d['name']:36s} {d['bars']}/7 ({d['difficulty_label']:6s}) | Qs: {d['question_count']}")


def main() -> None:
    parser = argparse.ArgumentParser(prog="sat1600", description="SAT 1600 Studio CLI")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_ing = sub.add_parser("ingest", help="Ingest College Board PDF/JSON/CSV files or folder")
    p_ing.add_argument("path", type=Path)

    p_sk = sub.add_parser("export-skill", help="Export Gemini Web Skill .zip")
    p_sk.add_argument("--out", type=Path, default=Path("data/exports/sat-1600-coach.zip"))

    p_pk = sub.add_parser("export-packs", help="Export 8-Domain PDF bundle .zip (<=10 files)")
    p_pk.add_argument("--out", type=Path, default=Path("data/exports/sat-8-domain-packs.zip"))

    p_dr = sub.add_parser("export-drill", help="Export a focused drill PDF")
    p_dr.add_argument("--domain", type=str, default=None)
    p_dr.add_argument("--difficulty", type=str, default=None)
    p_dr.add_argument("--only-missed", action="store_true")
    p_dr.add_argument("--no-answers", action="store_true")
    p_dr.add_argument("--limit", type=int, default=20)
    p_dr.add_argument("--title", type=str, default=None)
    p_dr.add_argument("--out", type=Path, default=Path("data/exports/drill-pack.pdf"))

    sub.add_parser("stats", help="Print diagnostic and question bank stats")

    args = parser.parse_args()
    if args.cmd == "ingest":
        cmd_ingest(args.path)
    elif args.cmd == "export-skill":
        cmd_export_skill(args.out)
    elif args.cmd == "export-packs":
        cmd_export_packs(args.out)
    elif args.cmd == "export-drill":
        cmd_export_drill(args)
    elif args.cmd == "stats":
        cmd_stats()


if __name__ == "__main__":
    main()
