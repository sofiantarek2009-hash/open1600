"""Official Digital SAT Assessment Framework taxonomy & fuzzy normalizers."""

from __future__ import annotations

from dataclasses import dataclass
import re


@dataclass(frozen=True)
class DomainDef:
    id: str
    section: str  # "reading_writing" | "math"
    name: str
    weight_pct: int
    question_range: str
    baseline_bars: int
    baseline_difficulty: str
    skills: tuple[str, ...]
    aliases: tuple[str, ...] = ()


DOMAINS: tuple[DomainDef, ...] = (
    DomainDef(
        id="info_ideas",
        section="reading_writing",
        name="Information and Ideas",
        weight_pct=26,
        question_range="12 - 14 questions",
        baseline_bars=0,
        baseline_difficulty="Not Started",
        skills=(
            "Central Ideas and Details",
            "Inferences",
            "Command of Evidence: Textual",
            "Command of Evidence: Quantitative",
        ),
        aliases=("information and ideas", "information & ideas", "info and ideas"),
    ),
    DomainDef(
        id="craft_structure",
        section="reading_writing",
        name="Craft and Structure",
        weight_pct=28,
        question_range="13 - 15 questions",
        baseline_bars=0,
        baseline_difficulty="Not Started",
        skills=(
            "Words in Context",
            "Text Structure and Purpose",
            "Cross-Text Connections",
        ),
        aliases=("craft and structure", "craft & structure"),
    ),
    DomainDef(
        id="expression_ideas",
        section="reading_writing",
        name="Expression of Ideas",
        weight_pct=20,
        question_range="8 - 12 questions",
        baseline_bars=0,
        baseline_difficulty="Not Started",
        skills=(
            "Rhetorical Synthesis",
            "Transitions",
        ),
        aliases=("expression of ideas",),
    ),
    DomainDef(
        id="standard_english",
        section="reading_writing",
        name="Standard English Conventions",
        weight_pct=26,
        question_range="11 - 15 questions",
        baseline_bars=0,
        baseline_difficulty="Not Started",
        skills=(
            "Boundaries",
            "Form, Structure, and Sense",
        ),
        aliases=(
            "standard english conventions",
            "standard english",
            "english conventions",
            "conventions of standard english",
        ),
    ),
    DomainDef(
        id="algebra",
        section="math",
        name="Algebra",
        weight_pct=35,
        question_range="13 - 15 questions",
        baseline_bars=0,
        baseline_difficulty="Not Started",
        skills=(
            "Linear equations in one variable",
            "Linear functions",
            "Linear equations in two variables",
            "Systems of two linear equations in two variables",
            "Linear inequalities in one or two variables",
        ),
        aliases=("algebra", "heart of algebra"),
    ),
    DomainDef(
        id="advanced_math",
        section="math",
        name="Advanced Math",
        weight_pct=35,
        question_range="13 - 15 questions",
        baseline_bars=0,
        baseline_difficulty="Not Started",
        skills=(
            "Equivalent expressions",
            "Nonlinear equations in one variable",
            "Systems of equations in two variables",
            "Nonlinear functions",
        ),
        aliases=("advanced math", "passport to advanced math"),
    ),
    DomainDef(
        id="problem_solving_data",
        section="math",
        name="Problem-Solving and Data Analysis",
        weight_pct=15,
        question_range="5 - 7 questions",
        baseline_bars=0,
        baseline_difficulty="Not Started",
        skills=(
            "Ratios, rates, proportional relationships, and units",
            "Percentages",
            "One-variable data: Distributions and measures of center and spread",
            "Two-variable data: Models and scatterplots",
            "Probability and conditional probability",
            "Inference from sample statistics and margin of error",
            "Evaluating statistical claims: Observational studies and experiments",
        ),
        aliases=(
            "problem-solving and data analysis",
            "problem solving and data analysis",
            "problem-solving & data analysis",
            "psda",
            "data analysis",
        ),
    ),
    DomainDef(
        id="geometry_trig",
        section="math",
        name="Geometry and Trigonometry",
        weight_pct=15,
        question_range="5 - 7 questions",
        baseline_bars=0,
        baseline_difficulty="Not Started",
        skills=(
            "Area and volume",
            "Lines, angles, and triangles",
            "Right triangles and trigonometry",
            "Circles",
        ),
        aliases=(
            "geometry and trigonometry",
            "geometry & trigonometry",
            "geometry",
            "additional topics in math",
        ),
    ),
)

DOMAIN_MAP: dict[str, DomainDef] = {d.id: d for d in DOMAINS}

SCORE_BANDS: dict[int, dict[str, str | int]] = {
    0: {"bars": 0, "min_score": 0, "max_score": 0, "difficulty": "Not Started", "label": "Not set"},
    1: {"bars": 1, "min_score": 200, "max_score": 360, "difficulty": "Easy", "label": "200-360"},
    2: {"bars": 2, "min_score": 370, "max_score": 410, "difficulty": "Easy", "label": "370-410"},
    3: {"bars": 3, "min_score": 420, "max_score": 460, "difficulty": "Easy", "label": "420-460"},
    4: {"bars": 4, "min_score": 470, "max_score": 540, "difficulty": "Medium", "label": "470-540"},
    5: {"bars": 5, "min_score": 550, "max_score": 600, "difficulty": "Medium", "label": "550-600"},
    6: {"bars": 6, "min_score": 610, "max_score": 670, "difficulty": "Hard", "label": "610-670"},
    7: {"bars": 7, "min_score": 680, "max_score": 800, "difficulty": "Hard", "label": "680-800"},
}

SKILL_ALIASES: dict[str, tuple[str, str]] = {
    # (domain_id, canonical_skill)
    "central ideas and details": ("info_ideas", "Central Ideas and Details"),
    "central ideas": ("info_ideas", "Central Ideas and Details"),
    "inferences": ("info_ideas", "Inferences"),
    "command of evidence textual": ("info_ideas", "Command of Evidence: Textual"),
    "command of evidence: textual": ("info_ideas", "Command of Evidence: Textual"),
    "textual evidence": ("info_ideas", "Command of Evidence: Textual"),
    "command of evidence quantitative": ("info_ideas", "Command of Evidence: Quantitative"),
    "command of evidence: quantitative": ("info_ideas", "Command of Evidence: Quantitative"),
    "quantitative evidence": ("info_ideas", "Command of Evidence: Quantitative"),
    "words in context": ("craft_structure", "Words in Context"),
    "text structure and purpose": ("craft_structure", "Text Structure and Purpose"),
    "cross text connections": ("craft_structure", "Cross-Text Connections"),
    "cross-text connections": ("craft_structure", "Cross-Text Connections"),
    "rhetorical synthesis": ("expression_ideas", "Rhetorical Synthesis"),
    "transitions": ("expression_ideas", "Transitions"),
    "boundaries": ("standard_english", "Boundaries"),
    "form structure and sense": ("standard_english", "Form, Structure, and Sense"),
    "form, structure, and sense": ("standard_english", "Form, Structure, and Sense"),
    "linear equations in one variable": ("algebra", "Linear equations in one variable"),
    "linear equations in 1 variable": ("algebra", "Linear equations in one variable"),
    "linear functions": ("algebra", "Linear functions"),
    "linear equations in two variables": ("algebra", "Linear equations in two variables"),
    "linear equations in 2 variables": ("algebra", "Linear equations in two variables"),
    "systems of two linear equations in two variables": ("algebra", "Systems of two linear equations in two variables"),
    "systems of linear equations": ("algebra", "Systems of two linear equations in two variables"),
    "linear inequalities in one or two variables": ("algebra", "Linear inequalities in one or two variables"),
    "linear inequalities": ("algebra", "Linear inequalities in one or two variables"),
    "equivalent expressions": ("advanced_math", "Equivalent expressions"),
    "nonlinear equations in one variable": ("advanced_math", "Nonlinear equations in one variable"),
    "nonlinear equations in 1 variable": ("advanced_math", "Nonlinear equations in one variable"),
    "systems of equations in two variables": ("advanced_math", "Systems of equations in two variables"),
    "nonlinear functions": ("advanced_math", "Nonlinear functions"),
    "ratios rates proportional relationships and units": ("problem_solving_data", "Ratios, rates, proportional relationships, and units"),
    "ratios, rates, proportional relationships, and units": ("problem_solving_data", "Ratios, rates, proportional relationships, and units"),
    "percentages": ("problem_solving_data", "Percentages"),
    "one-variable data distributions and measures of center and spread": ("problem_solving_data", "One-variable data: Distributions and measures of center and spread"),
    "one-variable data": ("problem_solving_data", "One-variable data: Distributions and measures of center and spread"),
    "two-variable data models and scatterplots": ("problem_solving_data", "Two-variable data: Models and scatterplots"),
    "two-variable data": ("problem_solving_data", "Two-variable data: Models and scatterplots"),
    "probability and conditional probability": ("problem_solving_data", "Probability and conditional probability"),
    "inference from sample statistics and margin of error": ("problem_solving_data", "Inference from sample statistics and margin of error"),
    "evaluating statistical claims observational studies and experiments": ("problem_solving_data", "Evaluating statistical claims: Observational studies and experiments"),
    "evaluating statistical claims": ("problem_solving_data", "Evaluating statistical claims: Observational studies and experiments"),
    "area and volume": ("geometry_trig", "Area and volume"),
    "lines angles and triangles": ("geometry_trig", "Lines, angles, and triangles"),
    "lines, angles, and triangles": ("geometry_trig", "Lines, angles, and triangles"),
    "right triangles and trigonometry": ("geometry_trig", "Right triangles and trigonometry"),
    "circles": ("geometry_trig", "Circles"),
}


def _clean(text: str) -> str:
    text = (text or "").strip().lower()
    text = re.sub(r"\bpropor\s+tional\b", "proportional", text)
    text = re.sub(r"\s+", " ", text)
    return text


def _alnum_space(text: str) -> str:
    text = _clean(text)
    text = text.replace("1", "one").replace("2", "two")
    text = re.sub(r"[^a-z0-9\s-]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def difficulty_for_bars(bars: int) -> str:
    b = max(0, min(7, int(bars)))
    return str(SCORE_BANDS[b]["difficulty"])


def normalize_section(raw: str | None, domain_id: str | None = None) -> str:
    if domain_id and domain_id in DOMAIN_MAP:
        return DOMAIN_MAP[domain_id].section
    c = _clean(raw or "")
    if any(k in c for k in ("math", "algebra", "geometry", "data", "trig")):
        return "math"
    if any(k in c for k in ("reading", "writing", "rw", "r&w", "english", "verbal", "craft", "expression")):
        return "reading_writing"
    return "math"


def normalize_difficulty(raw: str | None) -> str:
    c = _clean(raw or "")
    # Strip the metadata column header word "difficulty" so "difficult" never false-matches it.
    c_no_hdr = re.sub(r"\bdifficulty\b", " ", c)
    matches = re.findall(r"\b(easy|medium|hard)\b", c_no_hdr)
    if matches:
        return matches[-1].capitalize()
    if re.search(r"\bdifficult\b", c_no_hdr):
        return "Hard"
    return "Medium"


def normalize_domain(raw: str | None, fallback_text: str = "") -> str:
    raw_s = _clean(raw or "")
    if raw_s in DOMAIN_MAP:
        return raw_s

    combined = _clean(f"{raw or ''} {fallback_text}")
    # Check exact/substring matches against canonical names & aliases (longer names first)
    candidates: list[tuple[int, str]] = []
    for d in DOMAINS:
        for alias in (d.name.lower(), *d.aliases):
            if alias in raw_s:
                candidates.append((len(alias) + 100, d.id))
            elif alias in combined:
                candidates.append((len(alias), d.id))
    if candidates:
        candidates.sort(key=lambda x: x[0], reverse=True)
        return candidates[0][1]

    # Handle College Board table wrap quirks where "Standard English" + "Conventions" split across lines
    if "standard" in combined and "english" in combined:
        return "standard_english"
    if "problem" in combined and ("data" in combined or "solving" in combined):
        return "problem_solving_data"
    if "geometry" in combined or "trigonometry" in combined:
        return "geometry_trig"
    if "advanced" in combined and "math" in combined:
        return "advanced_math"
    if "information" in combined and "ideas" in combined:
        return "info_ideas"
    if "craft" in combined and "structure" in combined:
        return "craft_structure"
    if "expression" in combined and "ideas" in combined:
        return "expression_ideas"

    # Infer from skill match if present in combined text
    skill_domain = _infer_domain_from_skill_text(combined)
    if skill_domain:
        return skill_domain

    # Fallback heuristics
    if any(k in combined for k in ("quadratic", "polynomial", "parabola", "exponential", "radical")):
        return "advanced_math"
    if any(k in combined for k in ("triangle", "circle", "angle", "volume", "cylinder", "sine", "cosine", "radian")):
        return "geometry_trig"
    if any(k in combined for k in ("percent", "probability", "scatter", "median", "mean", "margin of error", "ratio")):
        return "problem_solving_data"
    if any(k in combined for k in ("linear", "slope", "inequality", "equation", "solve for x")):
        return "algebra"
    if any(k in combined for k in ("punctuation", "semicolon", "colon", "comma", "conforms to the conventions", "standard english")):
        return "standard_english"
    if any(k in combined for k in ("transition", "student has taken the following notes", "most effectively uses relevant information")):
        return "expression_ideas"
    if any(k in combined for k in ("logical and precise", "main purpose", "overall structure", "text 1", "text 2")):
        return "craft_structure"
    return "info_ideas"


def _infer_domain_from_skill_text(text: str) -> str | None:
    cleaned = _alnum_space(text)
    for key, (dom, _) in sorted(SKILL_ALIASES.items(), key=lambda x: len(x[0]), reverse=True):
        if _alnum_space(key) in cleaned:
            return dom
    return None


def normalize_skill(raw: str | None, domain_id: str, fallback_text: str = "") -> str:
    domain = DOMAIN_MAP.get(domain_id)
    if not domain:
        return (raw or "General").strip() or "General"

    raw_clean = _alnum_space(raw or "")
    fallback_clean = _clean(fallback_text)

    # Special disambiguation for generic "Command of Evidence"
    if "command of evidence" in raw_clean:
        if "quantitative" in raw_clean or any(
            cue in fallback_clean for cue in ("table", "graph", "chart", "figure", "plot", "bar", "survey", "data from")
        ):
            return "Command of Evidence: Quantitative"
        return "Command of Evidence: Textual"

    # Match within target domain first
    best_skill: str | None = None
    best_score = 0
    for skill in domain.skills:
        s_clean = _alnum_space(skill)
        if s_clean == raw_clean:
            return skill
        if s_clean in raw_clean or (raw_clean and raw_clean in s_clean and len(raw_clean) >= 7):
            if len(s_clean) > best_score:
                best_skill = skill
                best_score = len(s_clean)
        else:
            # Handle prefix match like "One-variable data" or "Evaluating statistical claims"
            prefix = s_clean.split(":")[0].strip()
            if prefix and (prefix in raw_clean or (raw_clean and raw_clean in prefix and len(raw_clean) >= 7)):
                if len(prefix) > best_score:
                    best_skill = skill
                    best_score = len(prefix)

    if best_skill:
        return best_skill

    # Try global alias map if domain match matched an alias
    for alias, (alias_dom, canonical) in sorted(SKILL_ALIASES.items(), key=lambda x: len(x[0]), reverse=True):
        if alias_dom == domain_id and _alnum_space(alias) in raw_clean:
            return canonical

    # Check fallback text against domain's skills (important for PDF wrapped tables!)
    combined = _alnum_space(f"{raw or ''} {fallback_text}")
    for skill in domain.skills:
        s_clean = _alnum_space(skill)
        prefix = s_clean.split(":")[0].strip()
        if s_clean in combined or (len(prefix) >= 8 and prefix in combined):
            return skill

    # Keyword fallbacks per domain
    if domain_id == "algebra":
        if "inequalit" in combined:
            return "Linear inequalities in one or two variables"
        if "system" in combined:
            return "Systems of two linear equations in two variables"
        if "function" in combined or "f(x)" in fallback_clean:
            return "Linear functions"
        if "y =" in fallback_clean or "two variables" in combined or "slope" in combined:
            return "Linear equations in two variables"
        return "Linear equations in one variable"
    if domain_id == "advanced_math":
        if "equivalent" in combined or "factor" in combined:
            return "Equivalent expressions"
        if "system" in combined:
            return "Systems of equations in two variables"
        if "function" in combined or "parabola" in combined or "vertex" in combined:
            return "Nonlinear functions"
        return "Nonlinear equations in one variable"
    if domain_id == "problem_solving_data":
        if "percent" in combined:
            return "Percentages"
        if "probability" in combined or "randomly selected" in fallback_clean:
            return "Probability and conditional probability"
        if "margin of error" in combined or "plausible" in fallback_clean:
            return "Inference from sample statistics and margin of error"
        if "observational" in combined or "experiment" in combined or "generalize" in fallback_clean:
            return "Evaluating statistical claims: Observational studies and experiments"
        if "scatterplot" in combined or "line of best fit" in fallback_clean:
            return "Two-variable data: Models and scatterplots"
        if "median" in combined or "standard deviation" in combined or "mean" in combined:
            return "One-variable data: Distributions and measures of center and spread"
        return "Ratios, rates, proportional relationships, and units"
    if domain_id == "geometry_trig":
        if "circle" in combined or "radius" in combined or "arc" in combined or "radian" in combined:
            return "Circles"
        if "trig" in combined or "sin" in fallback_clean or "cos" in fallback_clean or "tan" in fallback_clean or "right triangle" in combined:
            return "Right triangles and trigonometry"
        if "volume" in combined or "area" in combined or "prism" in combined or "cylinder" in combined or "sphere" in combined:
            return "Area and volume"
        return "Lines, angles, and triangles"
    if domain_id == "standard_english":
        if "boundar" in combined or "semicolon" in fallback_clean or "punctuation" in fallback_clean:
            return "Boundaries"
        return "Form, Structure, and Sense"
    if domain_id == "expression_ideas":
        if "transition" in combined or "most logical transition" in fallback_clean:
            return "Transitions"
        return "Rhetorical Synthesis"
    if domain_id == "craft_structure":
        if "text 1" in fallback_clean or "text 2" in fallback_clean or "cross" in combined:
            return "Cross-Text Connections"
        if "logical and precise" in fallback_clean or "words in context" in combined:
            return "Words in Context"
        return "Text Structure and Purpose"
    if domain_id == "info_ideas":
        if "graph" in fallback_clean or "table" in fallback_clean or "chart" in fallback_clean:
            return "Command of Evidence: Quantitative"
        if "illustrate" in fallback_clean or "support the" in fallback_clean or "weaken" in fallback_clean:
            return "Command of Evidence: Textual"
        if "logically completes" in fallback_clean or "inference" in combined:
            return "Inferences"
        return "Central Ideas and Details"

    return domain.skills[0]
