"""College Board SAT Suite Question Bank & Linear Practice Test PDF Parser using PyMuPDF."""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
import re
import sqlite3
from typing import Any

from PIL import Image
import pymupdf

from backend.database import get_media_dir, now_iso, upsert_question
from backend.taxonomy import (
    normalize_difficulty,
    normalize_domain,
    normalize_section,
    normalize_skill,
)

QUESTION_ID_RE = re.compile(r"(?:Question\s*ID\s*[:#]?\s*)([a-zA-Z0-9_-]{5,16})\b", re.IGNORECASE)
INLINE_ANSWER_ID_RE = re.compile(r"\bID\s*:\s*([a-zA-Z0-9_-]{5,16})\s+Answer\b", re.IGNORECASE)
CORRECT_ANSWER_RE = re.compile(r"Correct\s*Answer\s*:\s*(.+)", re.IGNORECASE)
RATIONALE_MARKER_RE = re.compile(r"^\s*Rationale(?:\s*:|\s*$)")
QUESTION_DIFFICULTY_RE = re.compile(r"Question\s*Difficulty\s*:\s*(Easy|Medium|Hard)", re.IGNORECASE)
HEADER_STOP_WORDS = ("assessment", "domain", "skill", "difficulty", "test")
CHOICE_LINE_RE = re.compile(r"^\s*([A-D])\s*[\.\)]\s*(.*)$")
INLINE_CHOICE_RE = re.compile(r"(?:^|\s)([A-D])\s*[\.\)]\s+")
ANSWER_KEY_HEADER_RE = re.compile(r"^\s*(?:Answer\s+Key|Answer\s+Explanations|Scoring\s+Guide)\b", re.IGNORECASE)
LINEAR_Q_NUM_RE = re.compile(r"^\s*(\d{1,2})\s*[\.\)]\s+(.*)$")


@dataclass
class LineItem:
    page: int
    y0: float
    y1: float
    x0: float
    x1: float
    text: str


def _extract_lines(doc: pymupdf.Document) -> list[LineItem]:
    lines: list[LineItem] = []
    for p_idx in range(len(doc)):
        page = doc[p_idx]
        p_dict = page.get_text("dict")
        for block in p_dict.get("blocks", []):
            if block.get("type") != 0:
                continue
            for line in block.get("lines", []):
                spans = line.get("spans", [])
                raw_txt = "".join(s.get("text", "") for s in spans).strip()
                if not raw_txt:
                    continue
                bbox = line.get("bbox", (0, 0, page.rect.width, page.rect.height))
                lines.append(
                    LineItem(
                        page=p_idx,
                        y0=float(bbox[1]),
                        y1=float(bbox[3]),
                        x0=float(bbox[0]),
                        x1=float(bbox[2]),
                        text=raw_txt,
                    )
                )
    lines.sort(key=lambda ln: (ln.page, round(ln.y0, 1), round(ln.x0, 1)))
    return lines


def _detect_pdf_format(lines: list[LineItem]) -> str:
    sample = "\n".join(ln.text for ln in lines[:250])
    if QUESTION_ID_RE.search(sample) or INLINE_ANSWER_ID_RE.search(sample):
        return "college_board_qb"
    if re.search(r"\bModule\s+[12]\b|\bSection\s+[12]\b", sample, re.IGNORECASE):
        return "college_board_linear"
    if QUESTION_ID_RE.search("\n".join(ln.text for ln in lines)):
        return "college_board_qb"
    return "college_board_linear"


def _parse_accepted_answers(raw_ans: str, question_type: str) -> tuple[str, list[str]]:
    ans = re.sub(r"\s+", " ", raw_ans or "").strip()
    if not ans:
        return "", []
    # Check MCQ single letter first
    m_mcq = re.match(r"^([A-D])\b", ans.upper())
    if question_type == "mcq" and m_mcq:
        letter = m_mcq.group(1)
        return letter, [letter]

    # Split multiple SPR accepted representations: "3/2, 1.5", "2 or -2", "0.666; 0.667; 2/3"
    # Protect thousands commas like "1,200" (comma followed directly by 3 digits with no space)
    protected = re.sub(r"(?<=\d),(?=\d{3}\b)", "__COMMA__", ans)
    parts = re.split(r"\s*(?:,|;|\bor\b|\band\b)\s*", protected, flags=re.IGNORECASE)
    cleaned: list[str] = []
    for p in parts:
        token = p.replace("__COMMA__", ",").strip()
        # Trim trailing explanatory words if any (e.g. "12 (any equivalent)")
        token = re.sub(r"\s*\([^)]*\)\s*$", "", token).strip()
        if token and token not in cleaned:
            cleaned.append(token)
    primary = cleaned[0] if cleaned else ans
    return primary, cleaned or [primary]


def _parse_choices_and_prompt(stem_lines: list[str]) -> tuple[str, str, list[dict[str, str]]]:
    """Split stem lines into passage (if two-part/long R&W), prompt, and A-D choices."""
    body_lines: list[str] = []
    choices: dict[str, list[str]] = {}
    current_choice: str | None = None

    for raw in stem_lines:
        ln = raw.strip()
        if not ln:
            continue
        if current_choice is None and re.fullmatch(r"Answer", ln, re.IGNORECASE):
            continue
        m = CHOICE_LINE_RE.match(ln)
        if m:
            lbl = m.group(1).upper()
            txt = m.group(2).strip()
            # Ensure sequential choice letters (start at A or continue)
            if lbl == "A" or choices:
                current_choice = lbl
                choices.setdefault(lbl, [])
                if txt:
                    choices[lbl].append(txt)
                continue
        if current_choice is not None:
            choices[current_choice].append(ln)
        else:
            body_lines.append(ln)

    choice_list = [
        {"label": lbl, "text": " ".join(choices[lbl]).strip()}
        for lbl in ("A", "B", "C", "D")
        if lbl in choices
    ]

    # Join wrapped prose lines with spaces, preserving breaks before bullets or Text 1 / Text 2.
    buf: list[str] = []
    for ln in body_lines:
        is_struct = bool(re.match(r"^(?:[•▪◦●\-]\s+|Text\s+[12]\b)", ln))
        if buf and is_struct:
            buf.append("\n" + ln)
        elif buf:
            buf.append(" " + ln)
        else:
            buf.append(ln)
    full_body = re.sub(r"[ \t]{2,}", " ", "".join(buf)).strip()
    if not full_body:
        full_body = "Refer to the attached original question diagram."

    # Separate passage from question prompt for Reading & Writing style prompts
    passage = ""
    prompt = full_body
    q_markers = (
        "Which choice",
        "Based on the text",
        "Based on the two texts",
        "What is the main",
        "Which finding",
        "Which quotation",
        "The student wants",
        "As used in the text",
        "According to the text",
        "According to the graph",
        "According to the table",
        "Which statement",
        "What does the text",
        "The text makes which",
        "The text most strongly",
        "Which detail",
        "Which question",
        "Information in the text",
        "Taken together",
        "In the text, what",
        "Assuming participants",
    )
    best_idx: int | None = None
    for marker in q_markers:
        idx = full_body.find(marker)
        if idx > 30 and (best_idx is None or idx < best_idx):
            best_idx = idx
    if best_idx is not None:
        passage = full_body[:best_idx].strip()
        prompt = full_body[best_idx:].strip()
    elif len(full_body) > 140 and full_body.rstrip().endswith("?"):
        m_last = re.search(r"(?<=[.!”\"])\s+([A-Z][^?.!]{20,}\?)\s*$", full_body)
        if m_last and m_last.start() > 60:
            passage = full_body[: m_last.start()].strip()
            prompt = m_last.group(1).strip()

    return passage, prompt, choice_list


def _region_has_visual(page: pymupdf.Page, rect: pymupdf.Rect) -> bool:
    """Detect whether the question region contains embedded images or non-trivial vector diagrams."""
    try:
        for img_info in page.get_images(full=True):
            xref = img_info[0]
            for img_rect in page.get_image_rects(xref):
                if img_rect.intersects(rect) and img_rect.width > 12 and img_rect.height > 12:
                    return True
    except Exception:
        pass

    try:
        non_trivial_drawings = 0
        total_segments = 0
        for d in page.get_drawings():
            d_rect = pymupdf.Rect(d["rect"])
            if not d_rect.intersects(rect):
                continue
            # Ignore pure full-width thin horizontal rule dividers or tiny dots
            if d_rect.height < 2.5 and d_rect.width > rect.width * 0.45:
                continue
            if d_rect.width < 2.5 and d_rect.height < 2.5:
                continue
            non_trivial_drawings += 1
            total_segments += len(d.get("items", [])) or 1
        if non_trivial_drawings >= 4 or total_segments >= 6:
            return True
    except Exception:
        pass
    return False


def _region_has_real_rw_visual(page: pymupdf.Page, rect: pymupdf.Rect) -> bool:
    """Detect embedded raster images or real tables/charts in R&W while ignoring bullet dots."""
    try:
        for img_info in page.get_images(full=True):
            xref = img_info[0]
            for img_rect in page.get_image_rects(xref):
                if img_rect.intersects(rect) and img_rect.width > 12 and img_rect.height > 12:
                    return True
    except Exception:
        pass

    try:
        non_bullet_drawings = 0
        for d in page.get_drawings():
            d_rect = pymupdf.Rect(d["rect"])
            if not d_rect.intersects(rect):
                continue
            # Ignore small square/circle bullet dots (<= 10x10) and thin horizontal dividers
            if d_rect.width <= 10.5 and d_rect.height <= 10.5:
                continue
            if d_rect.height < 2.5 and d_rect.width > rect.width * 0.45:
                continue
            non_bullet_drawings += 1
        if non_bullet_drawings >= 4:
            return True
    except Exception:
        pass
    return False


def _render_region_png(
    doc: pymupdf.Document,
    page_spans: list[tuple[int, float, float]],
    out_path: Path,
    zoom: float = 2.0,
    top_pad: float = 10.0,
) -> tuple[bool, bool]:
    """
    Render cropped page vertical spans into a single stitched PNG.
    Returns (saved_ok, has_visual_graphics).
    """
    crops: list[Image.Image] = []
    has_visual = False
    mat = pymupdf.Matrix(zoom, zoom)

    for idx, (page_idx, y0, y1) in enumerate(page_spans):
        if page_idx < 0 or page_idx >= len(doc):
            continue
        page = doc[page_idx]
        pad_top = top_pad if idx == 0 else 10.0
        pad_bot = 8.0
        clip_y0 = max(0.0, y0 - pad_top)
        clip_y1 = min(float(page.rect.height), y1 + pad_bot)
        if clip_y1 - clip_y0 < 12.0:
            continue
        rect = pymupdf.Rect(18.0, clip_y0, float(page.rect.width) - 18.0, clip_y1)
        if _region_has_visual(page, rect):
            has_visual = True
        pix = page.get_pixmap(matrix=mat, clip=rect, alpha=False)
        img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
        crops.append(img)

    if not crops:
        return False, has_visual

    if len(crops) == 1:
        final_img = crops[0]
    else:
        max_w = max(im.width for im in crops)
        total_h = sum(im.height for im in crops)
        final_img = Image.new("RGB", (max_w, total_h), (255, 255, 255))
        y_off = 0
        for im in crops:
            final_img.paste(im, (0, y_off))
            y_off += im.height

    out_path.parent.mkdir(parents=True, exist_ok=True)
    final_img.save(str(out_path), format="PNG", optimize=True)
    return True, has_visual


def _compute_page_spans(
    lines: list[LineItem],
    doc: pymupdf.Document,
    first_page_y0_override: tuple[int, float] | None = None,
) -> list[tuple[int, float, float]]:
    if not lines:
        return []
    by_page: dict[int, list[LineItem]] = {}
    for ln in lines:
        by_page.setdefault(ln.page, []).append(ln)
    spans: list[tuple[int, float, float]] = []
    for p_idx in sorted(by_page):
        p_lines = by_page[p_idx]
        y0 = min(l.y0 for l in p_lines)
        if first_page_y0_override and p_idx == first_page_y0_override[0]:
            y0 = min(y0, first_page_y0_override[1])
        y1 = max(l.y1 for l in p_lines)
        p_h = float(doc[p_idx].rect.height)
        spans.append((p_idx, max(0.0, y0), min(p_h, y1)))
    return spans


def _extract_metadata_and_stem(block_lines: list[LineItem]) -> tuple[str, list[LineItem], tuple[int, float] | None]:
    """
    Separate the top College Board metadata header table lines from the actual question stem lines.
    Handles column-wrapped metadata across ~170pt below the Question ID line, and returns
    (header_text, content_lines, (header_page, header_bottom_y)) so figures sitting between the
    header table and first text line are included in the crop.
    """
    if not block_lines:
        return "", [], None
    first = block_lines[0]
    header_items: list[LineItem] = [first]
    stem_start_idx = 1

    # Walk down while lines strictly look like the CB metadata header table
    saw_difficulty = False
    for idx in range(1, min(len(block_lines), 14)):
        ln = block_lines[idx]
        low = ln.text.lower().strip()
        same_top_band = (ln.page == first.page and (ln.y0 - first.y0) < 170.0)
        if not same_top_band:
            break
        # Never treat equations, questions, sentences, or "Text 1" as header metadata
        if any(ch in ln.text for ch in ("=", "$", "%", "?", "[", "{")) or re.search(r"\btext\s+1\b", low):
            break
        is_table_header = any(w in low for w in HEADER_STOP_WORDS)
        is_domain_skill_token = any(
            k in low
            for k in (
                "sat",
                "psat",
                "reading",
                "writing",
                "math",
                "algebra",
                "geometry",
                "trigonometry",
                "problem-solving",
                "data analysis",
                "information",
                "craft",
                "expression",
                "standard english",
                "conventions",
                "boundaries",
                "transitions",
                "inferences",
                "easy",
                "medium",
                "hard",
                "linear",
                "nonlinear",
                "circles",
                "percentages",
                "probability",
                "equivalent",
                "rhetorical",
                "command of evidence",
                "words in context",
                "form, structure",
                "area and volume",
                "right triangles",
                "one-variable",
                "two-variable",
                "ratios, rates",
                "and sense",
                "variables",
                "and details",
                "connections",
                "purpose",
                "synthesis",
                "margin of error",
                "statistical claims",
                "angles, and triangles",
            )
        )
        if is_table_header or is_domain_skill_token:
            header_items.append(ln)
            stem_start_idx = idx + 1
            if re.search(r"\b(easy|medium|hard)\b", low):
                saw_difficulty = True
        elif saw_difficulty and len(ln.text) <= 24 and re.fullmatch(r"[A-Za-z,&\-\s]+", ln.text):
            # Allow 1 wrapped suffix token right after a wrapped header row (e.g. "Conventions")
            header_items.append(ln)
            stem_start_idx = idx + 1
            saw_difficulty = False
        else:
            break

    last_hdr = header_items[-1]
    hdr_bottom = (last_hdr.page, last_hdr.y1 + 4.0)
    return " ".join(h.text for h in header_items), block_lines[stem_start_idx:], hdr_bottom


def _parse_question_bank(
    doc: pymupdf.Document,
    lines: list[LineItem],
    filename: str,
    media_dir: Path,
) -> tuple[list[dict[str, Any]], list[str]]:
    warnings: list[str] = []

    # Check if there is a trailing Answer Key section
    answer_key_idx: int | None = None
    for i, ln in enumerate(lines):
        if ANSWER_KEY_HEADER_RE.match(ln.text):
            answer_key_idx = i
            break

    main_lines = lines[:answer_key_idx] if answer_key_idx is not None else lines
    trailing_lines = lines[answer_key_idx:] if answer_key_idx is not None else []

    # Parse trailing answer key map if present
    answer_map: dict[str, dict[str, Any]] = {}
    if trailing_lines:
        cur_ans_id: str | None = None
        cur_buf: list[LineItem] = []

        def _flush_ans(qid: str, buf: list[LineItem]) -> None:
            txt = "\n".join(b.text for b in buf)
            m_ca = CORRECT_ANSWER_RE.search(txt)
            raw_ca = m_ca.group(1).strip() if m_ca else ""
            m_diff = QUESTION_DIFFICULTY_RE.search(txt)
            diff = m_diff.group(1).capitalize() if m_diff else ""
            rat_lines: list[str] = []
            in_rat = False
            for b in buf:
                if RATIONALE_MARKER_RE.match(b.text):
                    in_rat = True
                    rest = RATIONALE_MARKER_RE.sub("", b.text).strip()
                    if rest:
                        rat_lines.append(rest)
                    continue
                if QUESTION_DIFFICULTY_RE.search(b.text):
                    in_rat = False
                    continue
                if in_rat:
                    rat_lines.append(b.text)
            answer_map[qid] = {
                "raw_answer": raw_ca,
                "rationale": "\n".join(rat_lines).strip(),
                "difficulty": diff,
                "lines": buf,
            }

        for ln in trailing_lines:
            m_id = INLINE_ANSWER_ID_RE.search(ln.text) or QUESTION_ID_RE.search(ln.text)
            if m_id:
                if cur_ans_id:
                    _flush_ans(cur_ans_id, cur_buf)
                cur_ans_id = m_id.group(1)
                cur_buf = [ln]
            elif cur_ans_id:
                cur_buf.append(ln)
        if cur_ans_id:
            _flush_ans(cur_ans_id, cur_buf)

    # Pass 1: Segment main_lines by Question ID markers
    q_starts: list[tuple[int, str]] = []
    for idx, ln in enumerate(main_lines):
        m = QUESTION_ID_RE.search(ln.text)
        if m:
            qid = m.group(1)
            # Avoid matching duplicate header repeated right above answer
            if not INLINE_ANSWER_ID_RE.search(ln.text):
                q_starts.append((idx, qid))

    parsed_questions: list[dict[str, Any]] = []
    for pos, (start_idx, qid) in enumerate(q_starts):
        end_idx = q_starts[pos + 1][0] if pos + 1 < len(q_starts) else len(main_lines)
        block = main_lines[start_idx:end_idx]
        if not block:
            continue

        # Split strictly above any inline Answer / Correct Answer / Rationale marker so answers never leak into stem PNGs!
        split_idx = len(block)
        for j, ln in enumerate(block):
            if (
                INLINE_ANSWER_ID_RE.search(ln.text)
                or CORRECT_ANSWER_RE.match(ln.text)
                or RATIONALE_MARKER_RE.match(ln.text)
            ):
                split_idx = j
                break

        stem_block = block[:split_idx]
        ans_block = block[split_idx:]

        q_marker_idx: int | None = None
        for j in range(1, min(len(stem_block), 18)):
            if stem_block[j].text.strip().lower() == "question":
                q_marker_idx = j
                break
        if q_marker_idx is not None:
            header_text = " ".join(h.text for h in stem_block[:q_marker_idx])
            content_lines = stem_block[q_marker_idx + 1 :]
            q_marker_ln = stem_block[q_marker_idx]
            hdr_bottom = (q_marker_ln.page, q_marker_ln.y1 + 2.0)
        else:
            header_text, content_lines, hdr_bottom = _extract_metadata_and_stem(stem_block)
        content_text_list = [l.text for l in content_lines]
        passage, prompt, choices = _parse_choices_and_prompt(content_text_list)

        combined_stem_text = f"{passage}\n{prompt}"
        domain_id = normalize_domain(header_text, combined_stem_text)
        section = normalize_section(header_text, domain_id)
        skill = normalize_skill(header_text, domain_id, combined_stem_text)

        ans_text = "\n".join(l.text for l in ans_block)
        trailing_info = answer_map.get(qid, {})

        m_diff = QUESTION_DIFFICULTY_RE.search(ans_text)
        raw_diff = (m_diff.group(1) if m_diff else "") or trailing_info.get("difficulty", "")
        if not raw_diff:
            hdr_diffs = re.findall(r"\b(Easy|Medium|Hard)\b", re.sub(r"\bDifficulty\b", " ", header_text, flags=re.I), re.I)
            raw_diff = hdr_diffs[-1] if hdr_diffs else header_text
        difficulty = normalize_difficulty(raw_diff)

        question_type = "mcq" if len(choices) >= 2 else ("spr" if section == "math" else "mcq")
        raw_ca = ""
        m_ca = CORRECT_ANSWER_RE.search(ans_text)
        if m_ca:
            raw_ca = m_ca.group(1).strip()
        elif trailing_info.get("raw_answer"):
            raw_ca = trailing_info["raw_answer"]

        correct_answer, accepted_answers = _parse_accepted_answers(raw_ca, question_type)

        # Extract rationale text cleanly
        rationale_lines: list[str] = []
        in_rat = False
        for ln in ans_block:
            if RATIONALE_MARKER_RE.match(ln.text):
                in_rat = True
                rest = RATIONALE_MARKER_RE.sub("", ln.text).strip()
                if rest:
                    rationale_lines.append(rest)
                continue
            if QUESTION_DIFFICULTY_RE.search(ln.text):
                in_rat = False
                continue
            if in_rat:
                rationale_lines.append(ln.text)
        rationale = "\n".join(rationale_lines).strip() or trailing_info.get("rationale", "")

        if not raw_ca and rationale:
            if question_type == "mcq":
                m_ch = re.search(r"\bChoice\s+([A-D])\s+is\s+correct\b", rationale, re.IGNORECASE)
                if m_ch:
                    raw_ca = m_ch.group(1).upper()
            if not raw_ca:
                m_note = re.search(
                    r"Note\s+that\s+([^;!\n]{1,65}?)\s+(?:is\s+an\s+example|are\s+examples)\s+of\s+ways\s+to\s+enter\s+a\s+correct\s+answer",
                    rationale.replace("\n", " "),
                    re.IGNORECASE,
                )
                if m_note:
                    raw_ca = m_note.group(1).strip()
            if not raw_ca:
                m_the = re.search(
                    r"The\s+correct\s+answer\s+is\s+([A-D]\b|[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+|/\d+)?|[+-]?\.\d+)(?!\d)",
                    rationale,
                    re.IGNORECASE,
                )
                if m_the:
                    raw_ca = m_the.group(1).strip()
            if raw_ca:
                correct_answer, accepted_answers = _parse_accepted_answers(raw_ca, question_type)

        # Lossless visual crop STRICTLY over content_lines (starting right below metadata header, ending above answer marker!)
        # For R&W items, crop strictly above "Answer" / "A." so choices A-D are never duplicated in passage images.
        crop_target = content_lines if content_lines else stem_block
        if section == "reading_writing" and content_lines:
            rw_stop = len(content_lines)
            for j, ln in enumerate(content_lines):
                t = ln.text.strip()
                if re.fullmatch(r"Answer", t, re.I) or re.match(r"^A\.\s*", t):
                    rw_stop = j
                    break
            if rw_stop > 0:
                crop_target = content_lines[:rw_stop]

        page_spans = _compute_page_spans(crop_target, doc, first_page_y0_override=hdr_bottom if content_lines else None)
        if ans_block and page_spans:
            ans_first = ans_block[0]
            p_last, y0_last, y1_last = page_spans[-1]
            if p_last == ans_first.page:
                clamped_y1 = min(y1_last, ans_first.y0 - 4.0)
                if clamped_y1 > y0_last + 6.0:
                    page_spans[-1] = (p_last, y0_last, clamped_y1)

        q_img_name = f"{qid}_q.png"
        crop_top_pad = 1.0 if (content_lines and q_marker_idx is not None) else 10.0
        saved_q, has_visual = _render_region_png(doc, page_spans, media_dir / q_img_name, top_pad=crop_top_pad)

        if section == "reading_writing":
            rw_real_visual = False
            for p_idx, y0, y1 in page_spans:
                if _region_has_real_rw_visual(doc[p_idx], pymupdf.Rect(18, y0, doc[p_idx].rect.width - 18, y1)):
                    rw_real_visual = True
                    break
            rw_mentions_visual = (
                skill == "Command of Evidence: Quantitative"
                or "underlined" in f"{passage} {prompt}".lower()
            )
            has_visual = bool(rw_real_visual or rw_mentions_visual)
        else:
            # Keep every Math CB question visual so vector equations & figures render losslessly.
            has_visual = True

        r_img_name = ""
        rat_lines_obj = [l for l in ans_block] or trailing_info.get("lines", [])
        if rat_lines_obj:
            r_spans = _compute_page_spans(rat_lines_obj, doc)
            has_rat_visual = False
            for p_idx, y0, y1 in r_spans:
                if _region_has_visual(doc[p_idx], pymupdf.Rect(18, y0, doc[p_idx].rect.width - 18, y1)):
                    has_rat_visual = True
                    break
            if section == "math" or has_rat_visual:
                cand_r = f"{qid}_r.png"
                saved_r, _ = _render_region_png(doc, r_spans, media_dir / cand_r, top_pad=2.0)
                if saved_r:
                    r_img_name = cand_r

        assessment_match = re.search(r"\b(PSAT/NMSQT|PSAT\s*10|PSAT\s*8/9|SAT)\b", header_text, re.IGNORECASE)
        assessment = assessment_match.group(1).upper() if assessment_match else "SAT"

        source_pages = sorted({ln.page for ln in stem_block})
        parsed_questions.append(
            {
                "id": qid,
                "source": "college_board_qb",
                "assessment": assessment,
                "section": section,
                "domain_id": domain_id,
                "skill": skill,
                "difficulty": difficulty,
                "question_type": question_type,
                "passage": passage,
                "prompt": prompt,
                "choices": choices,
                "correct_answer": correct_answer,
                "accepted_answers": accepted_answers,
                "rationale": rationale,
                "trap_analysis": {},
                "desmos_tip": "",
                "desmos_expressions": [],
                "rule_tag": skill,
                "has_visual": 1 if has_visual else 0,
                "image_path": q_img_name if saved_q else "",
                "rationale_image_path": r_img_name,
                "source_pdf": filename,
                "source_pages": source_pages,
                "is_bluebook_active": 0,
            }
        )

    if not parsed_questions:
        warnings.append(f"No Question ID blocks detected in {filename}.")
    return parsed_questions, warnings


def _parse_linear_practice_test(
    doc: pymupdf.Document,
    lines: list[LineItem],
    filename: str,
    media_dir: Path,
) -> tuple[list[dict[str, Any]], list[str]]:
    warnings = [
        f"{filename} detected as a Linear (Nonadaptive) SAT Practice Test. Imported items are marked as Bluebook-active so the Bluebook Spoiler Shield hides them unless disabled."
    ]
    base_slug = re.sub(r"[^a-zA-Z0-9]+", "_", Path(filename).stem).strip("_").lower()[:24] or "linear"

    current_section = "reading_writing"
    current_module = "1"
    segments: list[tuple[str, str, str, list[LineItem]]] = []
    cur_qnum: str | None = None
    cur_buf: list[LineItem] = []

    for ln in lines:
        low = ln.text.lower()
        if "math" in low and ("section" in low or "module" in low):
            current_section = "math"
        elif ("reading and writing" in low or "section 1" in low) and ("section" in low or "module" in low):
            current_section = "reading_writing"
        m_mod = re.search(r"\bmodule\s+([12])\b", low)
        if m_mod:
            current_module = m_mod.group(1)

        m_q = LINEAR_Q_NUM_RE.match(ln.text)
        if m_q and 1 <= int(m_q.group(1)) <= 33:
            if cur_qnum is not None and cur_buf:
                segments.append((current_section, current_module, cur_qnum, cur_buf))
            cur_qnum = m_q.group(1)
            cur_buf = [ln]
        elif cur_qnum is not None:
            cur_buf.append(ln)

    if cur_qnum is not None and cur_buf:
        segments.append((current_section, current_module, cur_qnum, cur_buf))

    parsed: list[dict[str, Any]] = []
    for idx, (sec, mod, qnum, buf) in enumerate(segments):
        raw_lines = [l.text for l in buf]
        # Strip leading number on line 0
        if raw_lines:
            raw_lines[0] = LINEAR_Q_NUM_RE.sub(r"\2", raw_lines[0]).strip()
        passage, prompt, choices = _parse_choices_and_prompt(raw_lines)
        combined = f"{passage}\n{prompt}"
        domain_id = normalize_domain(sec, combined)
        # Ensure section stays aligned with recognized domain
        sec_norm = normalize_section(sec, domain_id)
        skill = normalize_skill("", domain_id, combined)
        qtype = "mcq" if len(choices) >= 2 else ("spr" if sec_norm == "math" else "mcq")
        qid = f"lin_{base_slug}_s{'r' if sec_norm=='reading_writing' else 'm'}m{mod}_q{qnum}_{idx}"

        q_img_name = f"{qid}_q.png"
        saved_q, has_visual = _render_region_png(doc, _compute_page_spans(buf, doc), media_dir / q_img_name)
        parsed.append(
            {
                "id": qid,
                "source": "college_board_linear",
                "assessment": "SAT",
                "section": sec_norm,
                "domain_id": domain_id,
                "skill": skill,
                "difficulty": "Medium",
                "question_type": qtype,
                "passage": passage,
                "prompt": prompt,
                "choices": choices,
                "correct_answer": "",
                "accepted_answers": [],
                "rationale": "",
                "trap_analysis": {},
                "desmos_tip": "",
                "desmos_expressions": [],
                "rule_tag": skill,
                "has_visual": 1 if has_visual else 0,
                "image_path": q_img_name if saved_q else "",
                "rationale_image_path": "",
                "source_pdf": filename,
                "source_pages": sorted({l.page for l in buf}),
                "is_bluebook_active": 1,
            }
        )

    if not parsed:
        warnings.append(f"Could not segment numbered questions in {filename}.")
    return parsed, warnings


def ingest_pdf_file(
    pdf_path: Path,
    conn: sqlite3.Connection,
    media_dir: Path | None = None,
) -> dict[str, Any]:
    media_target = media_dir or get_media_dir()
    filename = pdf_path.name
    doc = pymupdf.open(str(pdf_path))
    try:
        lines = _extract_lines(doc)
        fmt = _detect_pdf_format(lines)
        if fmt == "college_board_qb":
            questions, warnings = _parse_question_bank(doc, lines, filename, media_target)
        else:
            questions, warnings = _parse_linear_practice_test(doc, lines, filename, media_target)
    finally:
        doc.close()

    added = 0
    updated = 0
    skipped = 0
    ids: list[str] = []
    visual_crops = 0

    for q in questions:
        status = upsert_question(conn, q, merge_only_missing=True)
        if status == "added":
            added += 1
        elif status == "updated":
            updated += 1
        else:
            skipped += 1
        if q.get("image_path"):
            visual_crops += 1
        ids.append(q["id"])

    import json
    conn.execute(
        """
        INSERT INTO import_logs (filename, file_type, questions_added, questions_updated, questions_skipped, warnings_json, imported_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (filename, fmt, added, updated, skipped, json.dumps(warnings), now_iso()),
    )

    return {
        "filename": filename,
        "format": fmt,
        "total_parsed": len(questions),
        "added": added,
        "updated": updated,
        "skipped": skipped,
        "visual_crops": visual_crops,
        "warnings": warnings,
        "question_ids": ids,
    }
