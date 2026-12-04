#!/usr/bin/env python3
"""
Build the private local CB pack (`frontend/public/cb_pack/`) from local College Board PDF exports.
Output directory is gitignored via `.gitignore` so zero copyrighted items enter GitHub, while `.vercelignore`
keeps `frontend/public/cb_pack/` deployable for personal test-day prep. Remove cleanly afterwards with:
  rm -rf frontend/public/cb_pack
"""

from __future__ import annotations

import json
from pathlib import Path
import re
import shutil
import sys
import tempfile
from typing import Any

from PIL import Image

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT))

from backend.database import get_conn, init_db, row_to_question
from backend.ingest.cb_pdf_parser import ingest_pdf_file

PDF_PATHS = [
    Path("/Users/sofian/Downloads/questionbank-export-2026-11-28.pdf"),
    Path("/Users/sofian/Downloads/questionbank-export-2026-11-28 (1).pdf"),
]
OUT_DIR = REPO_ROOT / "frontend" / "public" / "cb_pack"
IMG_DIR = OUT_DIR / "img"

# Unambiguous split-glyph fixes in College Board PDF exports (never merges valid phrases like "in tests")
EXACT_SPLIT_PAIRS: list[tuple[re.Pattern[str], Any]] = [
    (re.compile(r"\brepor\s+t(s|ed|ing|er|ers)?\b", re.I), lambda m: ("R" if m.group(0)[0].isupper() else "r") + "eport" + (m.group(1) or "")),
    (re.compile(r"\bsuppor\s+t(s|ed|ing|er|ers|ive)?\b", re.I), lambda m: ("S" if m.group(0)[0].isupper() else "s") + "upport" + (m.group(1) or "")),
    (re.compile(r"\bimpor\s+tan(t|ce|tly)\b", re.I), lambda m: ("I" if m.group(0)[0].isupper() else "i") + "mportan" + m.group(1)),
    (re.compile(r"\bexpor\s+t(s|ed|ing|er|ers)?\b", re.I), lambda m: ("E" if m.group(0)[0].isupper() else "e") + "xport" + (m.group(1) or "")),
    (re.compile(r"\btranspor\s+t(s|ed|ing|ation)?\b", re.I), lambda m: ("T" if m.group(0)[0].isupper() else "t") + "ransport" + (m.group(1) or "")),
    (re.compile(r"\bpar\s+t(ly|ial|ially|icular|icularly|icle|icles|ner|ners|nership|icipate|icipants|icipating)?\b", re.I), lambda m: ("P" if m.group(0)[0].isupper() else "p") + "art" + (m.group(1) or "")),
    (re.compile(r"\bpropor\s+tion(s|al|ally)?\b", re.I), lambda m: ("P" if m.group(0)[0].isupper() else "p") + "roportion" + (m.group(1) or "")),
    (re.compile(r"\binver\s+tebrate(s?)\b", re.I), lambda m: ("I" if m.group(0)[0].isupper() else "i") + "nvertebrate" + m.group(1)),
    (re.compile(r"\bver\s+tebrate(s?)\b", re.I), lambda m: ("V" if m.group(0)[0].isupper() else "v") + "ertebrate" + m.group(1)),
    (re.compile(r"\buncer\s+tain(ty|ties|ly)?\b", re.I), lambda m: ("U" if m.group(0)[0].isupper() else "u") + "ncertain" + (m.group(1) or "")),
    (re.compile(r"\bcer\s+tain(ly|ty)?\b", re.I), lambda m: ("C" if m.group(0)[0].isupper() else "c") + "ertain" + (m.group(1) or "")),
    (re.compile(r"\bar\s+t(ist|ists|icle|icles|ifact|ifacts|ificial)\b", re.I), lambda m: ("A" if m.group(0)[0].isupper() else "a") + "rt" + m.group(1)),
    (re.compile(r"\bstar\s+t(s|ed|ing|er)?\b", re.I), lambda m: ("S" if m.group(0)[0].isupper() else "s") + "tart" + (m.group(1) or "")),
    (re.compile(r"\bshor\s+t(s|er|est|ly|age|en|ened)?\b", re.I), lambda m: ("S" if m.group(0)[0].isupper() else "s") + "hort" + (m.group(1) or "")),
    (re.compile(r"\bfor\s+t(y|ies|h|unate|unately|ify|ress)\b", re.I), lambda m: ("F" if m.group(0)[0].isupper() else "f") + "ort" + m.group(1)),
    (re.compile(r"\bspeci\s+es\b", re.I), lambda m: ("S" if m.group(0)[0].isupper() else "s") + "pecies"),
    (re.compile(r"\bquar\s+t(s|er|ers|erly|z)?\b", re.I), lambda m: ("Q" if m.group(0)[0].isupper() else "q") + "uart" + (m.group(1) or "")),
]


def clean_cb_text(text: str) -> str:
    if not text:
        return ""
    s = text
    for rx, rep in EXACT_SPLIT_PAIRS:
        s = rx.sub(rep, s)
    return s


def save_webp(src_png: Path, dst_webp: Path, *, max_width: int = 1000, quality: int = 68) -> bool:
    if not src_png.is_file():
        return False
    dst_webp.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(src_png) as img:
        rgb = img.convert("RGB")
        if rgb.width > max_width:
            ratio = max_width / float(rgb.width)
            rgb = rgb.resize((max_width, max(1, int(round(rgb.height * ratio)))), Image.Resampling.LANCZOS)
        rgb.save(dst_webp, format="WEBP", quality=quality, method=4)
    return True


def main() -> None:
    for p in PDF_PATHS:
        if not p.is_file():
            raise SystemExit(f"Missing PDF: {p}")

    if OUT_DIR.exists():
        shutil.rmtree(OUT_DIR)
    IMG_DIR.mkdir(parents=True, exist_ok=True)

    tmpdir = Path(tempfile.mkdtemp(prefix="cb_pack_build_"))
    try:
        db_path = tmpdir / "pack.db"
        media_dir = tmpdir / "media"
        media_dir.mkdir(parents=True, exist_ok=True)
        init_db(db_path, seed=False)

        with get_conn(db_path) as conn:
            for p in PDF_PATHS:
                rep = ingest_pdf_file(p, conn, media_dir=media_dir)
                print(f"Parsed {p.name}: added={rep.get('added')}, skipped={rep.get('skipped')}")
            rows = conn.execute("SELECT * FROM questions ORDER BY section, domain_id, difficulty, id").fetchall()
            all_qs = [row_to_question(r) for r in rows]

        img_count = 0
        rat_img_count = 0
        out_items: list[dict] = []

        for q in all_qs:
            q["skill"] = clean_cb_text(q.get("skill", ""))
            q["passage"] = clean_cb_text(q.get("passage", ""))
            q["prompt"] = clean_cb_text(q.get("prompt", ""))
            q["rationale"] = clean_cb_text(q.get("rationale", ""))
            q["choices"] = [
                {"label": ch["label"], "text": clean_cb_text(ch.get("text", ""))}
                for ch in (q.get("choices") or [])
            ]

            qid = q["id"]
            is_math = q["section"] == "math"
            is_quant_rw = q.get("skill") == "Command of Evidence: Quantitative"
            needs_q_img = bool(q.get("image_path")) and (is_math or bool(q.get("has_visual")) or is_quant_rw)

            new_img_path = ""
            new_rat_path = ""
            if needs_q_img:
                src_q = media_dir / q["image_path"]
                dst_q = IMG_DIR / f"{qid}_q.webp"
                if save_webp(src_q, dst_q, max_width=1000, quality=68):
                    new_img_path = f"/cb_pack/img/{qid}_q.webp"
                    img_count += 1
                    q["has_visual"] = True
            else:
                q["has_visual"] = False

            if is_math and q.get("rationale_image_path"):
                src_r = media_dir / q["rationale_image_path"]
                dst_r = IMG_DIR / f"{qid}_r.webp"
                if save_webp(src_r, dst_r, max_width=1000, quality=66):
                    new_rat_path = f"/cb_pack/img/{qid}_r.webp"
                    rat_img_count += 1

            q["image_path"] = new_img_path
            q["rationale_image_path"] = new_rat_path
            out_items.append(q)

        json_path = OUT_DIR / "questions.json"
        json_path.write_text(
            json.dumps(out_items, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )

        total_bytes = sum(f.stat().st_size for f in OUT_DIR.rglob("*") if f.is_file())
        math_cnt = sum(1 for x in out_items if x["section"] == "math")
        rw_cnt = sum(1 for x in out_items if x["section"] == "reading_writing")
        print(
            f"Built private CB pack cleanly: total={len(out_items)} "
            f"(math={math_cnt}, rw={rw_cnt}), q_images={img_count}, rat_images={rat_img_count}, "
            f"total_size={total_bytes / (1024 * 1024):.2f} MB"
        )
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


if __name__ == "__main__":
    main()
