#!/usr/bin/env python3
"""
Build the private local CB pack (`frontend/public/cb_pack/`) from local College Board PDF exports.
Output directory is gitignored via `.gitignore` so zero copyrighted items enter GitHub, while `.vercelignore`
keeps `frontend/public/cb_pack/` deployable for personal test-day prep. Remove cleanly afterwards with:
  rm -rf frontend/public/cb_pack
"""

from __future__ import annotations

from collections import Counter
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

# Unambiguous split-glyph fixes where College Board PDF font kerning splits a glyph (often at r+t, gr+aph, Ear+th)
EXACT_SPLIT_PAIRS: list[tuple[re.Pattern[str], Any]] = [
    (re.compile(r"\bEar\s+th\b"), "Earth"),
    (re.compile(r"\bear\s+th\b"), "earth"),
    (re.compile(r"\bgr\s+aph(s|ic|ical|ics|ed|ing)?\b", re.I), lambda m: ("G" if m.group(0)[0].isupper() else "g") + "raph" + (m.group(1) or "")),
    (re.compile(r"\baver\s+ag(e|es|ed|ing)\b", re.I), lambda m: ("A" if m.group(0)[0].isupper() else "a") + "verag" + m.group(1)),
    (re.compile(r"\bMacAr\s+thur\b"), "MacArthur"),
    (re.compile(r"\bWhar\s+ton\b"), "Wharton"),
    (re.compile(r"\bMar\s+ta\b"), "Marta"),
    (re.compile(r"\bMar\s+tian(s?)\b", re.I), lambda m: ("M" if m.group(0)[0].isupper() else "m") + "artian" + m.group(1)),
    (re.compile(r"\bAr\s+thurian\b"), "Arthurian"),
    (re.compile(r"\bNeander\s+thal(s?)\b"), lambda m: "Neanderthal" + m.group(1)),
    (re.compile(r"\bPor\s+tug(al|uese)\b"), lambda m: "Portug" + m.group(1)),
    (re.compile(r"\bNor\s+th(ern|west|east|erly|ward)?\b", re.I), lambda m: ("N" if m.group(0)[0].isupper() else "n") + "orth" + (m.group(1) or "")),
    (re.compile(r"\bFur\s+ther(more)?\b", re.I), lambda m: ("F" if m.group(0)[0].isupper() else "f") + "urther" + (m.group(1) or "")),
    (re.compile(r"\bNever\s+theless\b", re.I), lambda m: ("N" if m.group(0)[0].isupper() else "n") + "evertheless"),
    (re.compile(r"\bproper\s+t(y|ies)\b", re.I), lambda m: ("P" if m.group(0)[0].isupper() else "p") + "ropert" + m.group(1)),
    (re.compile(r"\bver\s+t(ex|ices|ical|ically)\b", re.I), lambda m: ("V" if m.group(0)[0].isupper() else "v") + "ert" + m.group(1)),
    (re.compile(r"\bwor\s+th(y|while|less)?\b", re.I), lambda m: ("W" if m.group(0)[0].isupper() else "w") + "orth" + (m.group(1) or "")),
    (re.compile(r"\bfor\s+t(y|ies|h|unate|unately|ify|ress)\b", re.I), lambda m: ("F" if m.group(0)[0].isupper() else "f") + "ort" + m.group(1)),
    (re.compile(r"\bpar\s+t(s|y|ies|ly|ial|ially|icular|icularly|icle|icles|ner|ners|nership|icipate|icipants|icipant|icipated|icipating|icipial|iciple)?\b", re.I), lambda m: ("P" if m.group(0)[0].isupper() else "p") + "art" + (m.group(1) or "")),
    (re.compile(r"\bpor\s+t(s|ed|al|ion|ions|ray|rays|rayed|raying|rayal|rait|raits|folio)?\b", re.I), lambda m: ("P" if m.group(0)[0].isupper() else "p") + "ort" + (m.group(1) or "")),
    (re.compile(r"\bshor\s+t(s|er|est|ly|age|ages|en|ened|coming|comings)?\b", re.I), lambda m: ("S" if m.group(0)[0].isupper() else "s") + "hort" + (m.group(1) or "")),
    (re.compile(r"\bsor\s+t(s|ed|ing)?\b", re.I), lambda m: ("S" if m.group(0)[0].isupper() else "s") + "ort" + (m.group(1) or "")),
    (re.compile(r"\bstar\s+t(s|ed|ing|er|ers|ling|le|led)?\b", re.I), lambda m: ("S" if m.group(0)[0].isupper() else "s") + "tart" + (m.group(1) or "")),
    (re.compile(r"\brepor\s+t(s|ed|ing|er|ers)?\b", re.I), lambda m: ("R" if m.group(0)[0].isupper() else "r") + "eport" + (m.group(1) or "")),
    (re.compile(r"\bsuppor\s+t(s|ed|ing|er|ers|ive)?\b", re.I), lambda m: ("S" if m.group(0)[0].isupper() else "s") + "upport" + (m.group(1) or "")),
    (re.compile(r"\bimpor\s+tan(t|ce|tly)\b", re.I), lambda m: ("I" if m.group(0)[0].isupper() else "i") + "mportan" + m.group(1)),
    (re.compile(r"\bexpor\s+t(s|ed|ing|er|ers)?\b", re.I), lambda m: ("E" if m.group(0)[0].isupper() else "e") + "xport" + (m.group(1) or "")),
    (re.compile(r"\btranspor\s+t(s|ed|ing|ation)?\b", re.I), lambda m: ("T" if m.group(0)[0].isupper() else "t") + "ransport" + (m.group(1) or "")),
    (re.compile(r"\bpropor\s+tion(s|al|ally|ate)?\b", re.I), lambda m: ("P" if m.group(0)[0].isupper() else "p") + "roportion" + (m.group(1) or "")),
    (re.compile(r"\binver\s+tebrate(s?)\b", re.I), lambda m: ("I" if m.group(0)[0].isupper() else "i") + "nvertebrate" + m.group(1)),
    (re.compile(r"\bver\s+tebrate(s?)\b", re.I), lambda m: ("V" if m.group(0)[0].isupper() else "v") + "ertebrate" + m.group(1)),
    (re.compile(r"\buncer\s+tain(ty|ties|ly)?\b", re.I), lambda m: ("U" if m.group(0)[0].isupper() else "u") + "ncertain" + (m.group(1) or "")),
    (re.compile(r"\bcer\s+tain(ly|ty)?\b", re.I), lambda m: ("C" if m.group(0)[0].isupper() else "c") + "ertain" + (m.group(1) or "")),
    (re.compile(r"\bar\s+t(s|ist|ists|istic|istically|icle|icles|ifact|ifacts|ificial|ificially|work|works|isan|isans|hropod|hropods)?\b", re.I), lambda m: ("A" if m.group(0)[0].isupper() else "a") + "rt" + (m.group(1) or "")),
    (re.compile(r"\bspeci\s+es\b", re.I), lambda m: ("S" if m.group(0)[0].isupper() else "s") + "pecies"),
    (re.compile(r"\bquar\s+t(s|er|ers|erly|z)?\b", re.I), lambda m: ("Q" if m.group(0)[0].isupper() else "q") + "uart" + (m.group(1) or "")),
    (re.compile(r"\btur\s+tle(s?)\b", re.I), lambda m: ("T" if m.group(0)[0].isupper() else "t") + "urtle" + m.group(1)),
    (re.compile(r"\bT\s+est\b"), "Test"),
    (re.compile(r"\bSA\s+T\b"), "SAT"),
    (re.compile(r"\bT\s+yler\b"), "Tyler"),
]

HEADER_RE = re.compile(
    r"^[\s\S]{0,400}?Assessment\s+T\s?est[\s\S]{0,400}?\b(?:Easy|Medium|Hard)\s+Question\s+",
    re.I,
)
LEADING_ID_RE = re.compile(r"^\s*(?:Question\s+)?ID\s*:?\s*[a-z0-9_-]{5,16}\s+", re.I)
ANSWER_TAIL_RE = re.compile(
    r"\s*(?:ID\s*:\s*[a-z0-9_-]{5,16}\s+Answer\b|Correct\s*Answer\s*:)[\s\S]*$",
    re.I,
)
TRAILING_ANSWER_RE = re.compile(r"(?:\s*\n\s*|\s+)Answer\s*$", re.I)


def _load_dictionary() -> tuple[set[str], set[str]]:
    """Load English dictionary + inflections, separating genuine standalone short tokens from OCR fragments."""
    dict_words: set[str] = set()
    for dp in ("/usr/share/dict/words", "/usr/share/dict/web2"):
        p = Path(dp)
        if p.is_file():
            dict_words = {
                w.strip().lower()
                for w in p.read_text("utf-8", errors="ignore").splitlines()
                if w.strip() and w.strip().isalpha()
            }
            break

    extra: set[str] = set()
    for w in list(dict_words):
        if len(w) >= 3:
            extra.update((w + "s", w + "es", w + "ed", w + "ing", w + "ly", w + "er", w + "est"))
            if w.endswith("e"):
                extra.update((w[:-1] + "ing", w + "d", w + "r"))
            if w.endswith("y") and len(w) > 3:
                extra.update((w[:-1] + "ies", w[:-1] + "ied"))
    dict_words |= extra
    dict_words.update({
        "turtles", "earth", "macarthur", "wharton", "marta", "portuguese", "portugal",
        "arthurian", "neanderthals", "martian", "arthropods", "property", "properties",
        "vertex", "vertices", "furthermore", "nevertheless", "participants", "participial",
        "participle", "unearthed", "fertilizer", "shortcoming", "shortcomings",
    })

    real_two_letter = {
        "am", "an", "as", "at", "be", "by", "do", "go", "he", "hi", "if", "in",
        "is", "it", "me", "my", "no", "of", "oh", "ok", "on", "or", "ox", "so",
        "to", "up", "us", "we",
    }
    nonword_ocr_halves = {
        "th", "ty", "aph", "er", "tur", "ver", "por", "wor", "asser", "effor",
        "shir", "oppor", "unear", "macar", "dir", "bir", "vir", "distor", "adver",
        "conver", "comfor", "iner", "cer", "uncer", "exper", "chor", "deser",
        "ar", "par", "shor", "sor", "transpor", "impor", "suppor", "expor", "repor",
    }
    standalone = (
        real_two_letter
        | {w for w in dict_words if len(w) >= 3}
    ) - nonword_ocr_halves
    return dict_words, standalone


DICT_WORDS, STANDALONE_WORDS = _load_dictionary()
PAIR_RE = re.compile(r"\b([A-Za-z]{2,14}) ([a-z]{1,10})\b")
NEVER_MERGE_PAIRS = {
    ("in", "to"), ("on", "to"), ("for", "a"), ("for", "an"), ("for", "the"),
    ("with", "in"), ("with", "out"), ("any", "one"), ("some", "one"), ("every", "one"),
    ("can", "not"), ("a", "way"), ("up", "on"), ("be", "came"), ("be", "come"),
    ("by", "law"), ("no", "where"), ("here", "after"), ("there", "fore"),
}


def _dict_merge_splits(text: str) -> str:
    if not DICT_WORDS:
        return text

    def _repl(m: re.Match[str]) -> str:
        a, b = m.group(1), m.group(2)
        al, bl = a.lower(), b.lower()
        if (al, bl) in NEVER_MERGE_PAIRS:
            return m.group(0)
        joined = al + bl
        if joined in DICT_WORDS and (al not in STANDALONE_WORDS or bl not in STANDALONE_WORDS):
            return a + b
        return m.group(0)

    return PAIR_RE.sub(_repl, text)


def clean_cb_text(text: str, *, is_stem: bool = True) -> str:
    if not text:
        return ""
    s = text.replace("\xa0", " ")
    if is_stem:
        if re.search(r"Assessment\s+T\s?est", s, re.I):
            s = HEADER_RE.sub("", s)
        s = LEADING_ID_RE.sub("", s)
        s = ANSWER_TAIL_RE.sub("", s)
        s = TRAILING_ANSWER_RE.sub("", s)

    # Unwrap hard PDF line wraps while preserving double newlines and bullet/Text 1/2 breaks
    s = re.sub(r"(?<!\n)\n(?!\n)(?![•▪◦●\-]\s|Text\s+[12]\b)\s*", " ", s)
    s = re.sub(r"[ \t]{2,}", " ", s)

    for rx, rep in EXACT_SPLIT_PAIRS:
        s = rx.sub(rep, s)
    s = _dict_merge_splits(s)

    # Fix hyphen spaces ("xy -plane" -> "xy-plane", "twentieth- century" -> "twentieth-century")
    # while preserving suspended hyphens like "nineteenth- and early twentieth-century".
    s = re.sub(r"([A-Za-z0-9])\s+-([a-z])", r"\1-\2", s)
    s = re.sub(r"([A-Za-z])-\s+(?!(?:and|or|to|but|nor)\b)([a-z])", r"\1-\2", s)

    # Fix spurious space before punctuation after alphanumeric/degree/quote tokens (F . Scott -> F. Scott)
    s = re.sub(r"([A-Za-z0-9°\)”\"’])\s+([.,;:?!])", r"\1\2", s)
    s = re.sub(r"[ \t]{2,}", " ", s)
    return s.strip()


def save_webp(src_png: Path, dst_webp: Path, *, max_width: int = 980, quality: int = 64) -> bool:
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


def run_post_build_audit(items: list[dict[str, Any]]) -> None:
    assert len(items) == 2103, f"Expected 2103 CB questions, got {len(items)}"
    math_items = [q for q in items if q["section"] == "math"]
    rw_items = [q for q in items if q["section"] == "reading_writing"]
    assert len(math_items) == 1165, f"Expected 1165 Math items, got {len(math_items)}"
    assert len(rw_items) == 938, f"Expected 938 R&W items, got {len(rw_items)}"
    assert len({q["id"] for q in items}) == 2103, "Duplicate CB IDs detected"
    assert all(re.fullmatch(r"[0-9a-f]{8}", q["id"]) for q in items), "Non-8-hex CB ID found"
    assert all(q["source"] == "college_board_qb" for q in items), "Unexpected non-CB source"

    diffs = Counter(q["difficulty"] for q in items)
    assert diffs["Easy"] > 600 and diffs["Medium"] > 700 and diffs["Hard"] > 700, f"Bad difficulty spread: {diffs}"

    missing_ans = [q["id"] for q in items if not (q.get("correct_answer") or "").strip()]
    assert not missing_ans, f"Missing correct_answer: {missing_ans[:5]}"

    bad_mcq = [q["id"] for q in items if q["question_type"] == "mcq" and len(q.get("choices") or []) != 4]
    assert not bad_mcq, f"MCQs without 4 choices: {bad_mcq[:10]}"

    for q in items:
        stem_fields = [q.get("passage") or "", q.get("prompt") or ""] + [
            c.get("text") or "" for c in (q.get("choices") or [])
        ]
        for txt in stem_fields:
            assert not re.search(r"Correct\s*Answer\s*:", txt, re.I), f"Answer leak in {q['id']}: {txt[:80]}"
            assert not re.search(r"Assessment\s+T\s?est", txt, re.I), f"Header leak in {q['id']}: {txt[:80]}"
            assert not re.search(r"Question\s+ID\s*[:#]?\s*[0-9a-f]{6,}", txt, re.I), f"ID leak in {q['id']}"
            assert not re.search(r"\b(?:gr\s+aph|proper\s+ty|ver\s+tex|Ear\s+th|tur\s+tles|MacAr\s+thur)\b", txt, re.I), (
                f"Split glyph left in {q['id']}: {txt[:120]}"
            )
        rat = q.get("rationale") or ""
        assert not re.search(r"Correct\s*Answer\s*:", rat, re.I), f"Choice/answer leak into rationale in {q['id']}"

    for q in math_items:
        qimg = q.get("image_path") or ""
        rimg = q.get("rationale_image_path") or ""
        assert qimg and (OUT_DIR.parent / qimg.lstrip("/")).is_file(), f"Missing Math _q image for {q['id']}"
        assert rimg and (OUT_DIR.parent / rimg.lstrip("/")).is_file(), f"Missing Math _r image for {q['id']}"

    for q in rw_items:
        prompt_l = (q.get("prompt") or "").lower()
        if "underlined" in prompt_l or q.get("skill") == "Command of Evidence: Quantitative":
            ip = q.get("image_path") or ""
            assert ip and (OUT_DIR.parent / ip.lstrip("/")).is_file(), f"Missing R&W visual image for {q['id']}"
        assert (q.get("passage") or "").strip(), f"Empty R&W passage for {q['id']}"

    print(
        f"Audit PASSED: {len(items)} Qs (Math={len(math_items)}, R&W={len(rw_items)}) | "
        f"Difficulties={dict(diffs)} | R&W visuals={sum(1 for q in rw_items if q['has_visual'])} | "
        f"Math _q/_r={len(math_items)}/{len(math_items)}"
    )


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
            q["skill"] = clean_cb_text(q.get("skill", ""), is_stem=False)
            q["passage"] = clean_cb_text(q.get("passage", ""), is_stem=True)
            q["prompt"] = clean_cb_text(q.get("prompt", ""), is_stem=True)
            q["rationale"] = clean_cb_text(q.get("rationale", ""), is_stem=False)
            q["choices"] = [
                {"label": ch["label"], "text": clean_cb_text(ch.get("text", ""), is_stem=True)}
                for ch in (q.get("choices") or [])
            ]

            qid = q["id"]
            is_math = q["section"] == "math"
            is_quant_rw = q.get("skill") == "Command of Evidence: Quantitative"
            is_underlined_rw = "underlined" in f"{q.get('passage', '')} {q.get('prompt', '')}".lower()
            needs_q_img = bool(q.get("image_path")) and (
                is_math or bool(q.get("has_visual")) or is_quant_rw or is_underlined_rw
            )

            new_img_path = ""
            new_rat_path = ""
            if needs_q_img:
                src_q = media_dir / q["image_path"]
                dst_q = IMG_DIR / f"{qid}_q.webp"
                if save_webp(src_q, dst_q, max_width=980, quality=64):
                    new_img_path = f"/cb_pack/img/{qid}_q.webp"
                    img_count += 1
                    q["has_visual"] = True
            else:
                q["has_visual"] = False

            if is_math and q.get("rationale_image_path"):
                src_r = media_dir / q["rationale_image_path"]
                dst_r = IMG_DIR / f"{qid}_r.webp"
                if save_webp(src_r, dst_r, max_width=980, quality=62):
                    new_rat_path = f"/cb_pack/img/{qid}_r.webp"
                    rat_img_count += 1

            q["image_path"] = new_img_path
            q["rationale_image_path"] = new_rat_path
            out_items.append(q)

        run_post_build_audit(out_items)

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
