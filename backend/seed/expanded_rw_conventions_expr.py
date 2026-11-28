"""72 original, exam-realistic Digital SAT Reading & Writing questions (Conventions E1-E5 & Expression X1-X2)."""

from __future__ import annotations

from typing import Any

from backend.archetypes import ARCHETYPE_MAP


def _rw_q(
    qid: str,
    arch_code: str,
    difficulty: str,
    passage: str,
    prompt: str,
    choices: list[tuple[str, str]],
    correct: str,
    rationale: str,
    trap_analysis: dict[str, str],
    rule_tag: str = "",
) -> dict[str, Any]:
    texts = [t for _, t in choices]
    assert len(choices) == 4 and len(set(texts)) == 4, f"{qid}: invalid choices"
    assert correct in {"A", "B", "C", "D"}, f"{qid}: bad answer"
    arch = ARCHETYPE_MAP[arch_code]
    return {
        "id": qid,
        "source": "builtin",
        "assessment": "SAT",
        "section": "reading_writing",
        "domain_id": arch.domain_id,
        "skill": arch.skill,
        "archetype_code": arch.code,
        "archetype_name": arch.name,
        "difficulty": difficulty,
        "question_type": "mcq",
        "passage": passage,
        "prompt": prompt,
        "choices": [{"label": l, "text": t} for l, t in choices],
        "correct_answer": correct,
        "accepted_answers": [correct],
        "rationale": rationale,
        "trap_analysis": trap_analysis,
        "desmos_tip": "",
        "desmos_expressions": [],
        "rule_tag": rule_tag or arch.name,
        "has_visual": 0,
    }


def _build_conventions() -> list[dict[str, Any]]:
    # E1 (8), E2 (8), E3 (8), E4 (8), E5 (8) = 40 items
    data = [
        # --- E1: Sentence Boundaries ---
        (
            "exp_rw_e1_01", "E1", "Easy",
            "Architects designing passive solar homes orient main windows toward the winter sun while extending roof eaves to block high summer rays. Over a full year, these simple geometric adjustments ______ heating and cooling bills.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "can, substantially reduce"), ("B", "can substantially reduce"), ("C", "can substantially; reduce"), ("D", "can substantially: reduce")],
            "B",
            "No punctuation should interrupt a modal auxiliary verb phrase ('can substantially reduce') and its direct object.",
            {"A": "Single comma breaks the verb phrase.", "C": "Semicolon cannot divide a verb from its object.", "D": "Colon improperly splits the modal verb phrase."},
        ),
        (
            "exp_rw_e1_02", "E1", "Easy",
            "Paleobotanists excavating fossil beds in Wyoming uncovered dozens of intact palm fronds beneath volcanic ash. The discovery confirmed that the region once hosted a warm subtropical ______ now resembles high-altitude desert.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "climate, today it"), ("B", "climate; today, it"), ("C", "climate today it"), ("D", "climate, today")],
            "B",
            "Two independent clauses ('The discovery confirmed... climate' and 'today, it now resembles...') require a semicolon, period, or comma + FANBOYS conjunction.",
            {"A": "Comma splice joining two independent clauses.", "C": "Fused run-on with no boundary mark.", "D": "Fused clause missing a finite verb boundary."},
        ),
        (
            "exp_rw_e1_03", "E1", "Medium",
            "While early telegraph operators could transmit roughly twenty words per minute using manual keys, automated perforated tape systems later tripled ______ engineers could send dispatches across continents within hours.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "throughput,"), ("B", "throughput"), ("C", "throughput, so"), ("D", "throughput; because")],
            "C",
            "Joining two independent clauses cleanly works with comma + coordinating conjunction ('so'). Notice the preceding 'While...' clause modifies the first main clause only.",
            {"A": "Comma splice between two complete independent clauses.", "B": "Run-on sentence.", "D": "Semicolon followed by subordinating 'because' turns the second half into a fragment."},
        ),
        (
            "exp_rw_e1_04", "E1", "Medium",
            "In 1962, marine biologist Rachel Carson published *Silent Spring*, a meticulous synthesis of toxicology studies. Although chemical manufacturers fiercely disputed her conclusions ______ public pressure soon spurred landmark environmental laws.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "yet"), ("B", "however,"), ("C", "and"), ("D", "for months,")],
            "D",
            "Because the clause starts with 'Although', it is already dependent; adding a second conjunction ('yet' or 'and') breaks sentence structure. A comma-closed prepositional phrase finishes the dependent opening before the main clause.",
            {"A": "Double conjunction ('Although ... yet') is ungrammatical.", "B": "Semicolon/comma splice artifact with conjunctive adverb before main clause.", "C": "Double conjunction ('Although ... and') leaves a dependent clause dangling."},
        ),
        (
            "exp_rw_e1_05", "E1", "Medium",
            "Bioluminescent phytoplankton glow brightest when ocean waves agitate the water around a kayak paddle. This defensive flash does not directly scare off tiny ______ instead attracts larger predators that eat the grazers.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "grazers, it"), ("B", "grazers; it"), ("C", "grazers; which"), ("D", "grazers it")],
            "B",
            "Each half expresses a full independent clause; a semicolon separates them cleanly without a comma splice.",
            {"A": "Comma splice.", "C": "Semicolon cannot introduce a dependent relative 'which' clause.", "D": "Fused run-on."},
        ),
        (
            "exp_rw_e1_06", "E1", "Hard",
            "Microhistorians examine village tax ledgers, probate wills, and bakery receipts rather than royal decrees. Through these overlooked records, scholars reconstruct daily economic life ______ large national histories often obscure.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "details, that"), ("B", "details; that"), ("C", "details that"), ("D", "details. That")],
            "C",
            "'that large national histories often obscure' is a restrictive relative clause modifying 'daily economic life details' and merges cleanly without any intervening comma, semicolon, or period.",
            {"A": "'that' restrictive clauses do not take a comma before 'that'.", "B": "Semicolon turns the 'that' clause into a fragment.", "D": "Period creates a sentence fragment."},
        ),
        (
            "exp_rw_e1_07", "E1", "Hard",
            "Astronomers tracking rogue exoplanets—worlds orbiting no parent star—rely on gravitational microlensing to detect them. When a rogue planet drifts across a distant star's sightline, its gravity bends starlight ______ briefly magnifying the background star.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "like a lens;"), ("B", "like a lens,"), ("C", "like a lens."), ("D", "like a lens:")],
            "B",
            "A comma attaches the trailing participial phrase ('briefly magnifying the background star') to the independent clause.",
            {"A": "Semicolon separates an independent clause from a participial fragment.", "C": "Period leaves the participle standing alone as a fragment.", "D": "Colon improperly precedes an adverbial participle modifying the action rather than defining a noun."},
        ),
        (
            "exp_rw_e1_08", "E1", "Hard",
            "Urban tree canopies cool asphalt streets noticeably during summer heat waves; ______, planting drought-tolerant native saplings reduces municipal stormwater runoff during autumn downpours.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "moreover"), ("B", "however"), ("C", "consequently"), ("D", "nevertheless")],
            "A",
            "Both clauses present complementary environmental benefits of urban trees, and the semicolon + comma frame calls for an additive conjunctive adverb ('moreover'). Notice punctuation boundary rules hold with conjunctive adverbs after semicolons.",
            {"B": "'however' falsely signals contrast between two benefits.", "C": "Planting autumn trees is not a causal effect of summer cooling.", "D": "'nevertheless' creates an illogical contrast."},
        ),

        # --- E2: Colons, Paired Dashes, Appositives & Essential Names ---
        (
            "exp_rw_e2_01", "E2", "Easy",
            "Before European contact, Inca engineers built nearly twenty-five thousand miles of paved mountain highway without iron tools or wheeled carts. Their longest trunk route connected two imperial ______ Quito in the north and Cusco in the south.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "capitals:"), ("B", "capitals;"), ("C", "capitals"), ("D", "capitals, being")],
            "A",
            "A colon follows a full independent clause ('Their longest trunk route connected two imperial capitals') to introduce the specific explanation/list identifying those capitals.",
            {"B": "Semicolon requires an independent clause on the right; 'Quito... and Cusco...' has no verb.", "C": "No punctuation causes the list to crash into 'capitals'.", "D": "Wordy nonstandard participial tag."},
        ),
        (
            "exp_rw_e2_02", "E2", "Easy",
            "Pioneering aerodynamicist Theodore von ______ whose wind-tunnel studies guided supersonic aircraft design—received the first National Medal of Science in 1963.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "Kármán,"), ("B", "Kármán;"), ("C", "Kármán—"), ("D", "Kármán:")],
            "C",
            "A nonessential clause closed with an em-dash ('...design—') must be opened with a matching em-dash ('Kármán—').",
            {"A": "Mixing an opening comma with a closing dash violates paired punctuation.", "B": "Semicolon breaks the sentence before its main verb ('received').", "D": "Colon cannot pair with a closing em-dash."},
        ),
        (
            "exp_rw_e2_03", "E2", "Medium",
            "During the 1920s, jazz ______ shaped the distinctive rhythmic phrasing of Harlem swing bands.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [
                ("A", "trumpeter and arranger, Fletcher Henderson,"),
                ("B", "trumpeter and arranger Fletcher Henderson"),
                ("C", "trumpeter and arranger, Fletcher Henderson"),
                ("D", "trumpeter and arranger Fletcher Henderson,"),
            ],
            "B",
            "When a title or occupation ('jazz trumpeter and arranger') directly precedes a person's name ('Fletcher Henderson') without 'the' or 'a', the name is essential and takes NO commas.",
            {"A": "Paired commas wrongly mark 'Fletcher Henderson' as nonessential without a determiner ('the').", "C": "Single comma splits title from name and subject from verb.", "D": "Single comma separates subject from verb ('shaped')."},
        ),
        (
            "exp_rw_e2_04", "E2", "Medium",
            "The city's restoration committee agreed on a single ______ keeping the nineteenth-century limestone facade completely unaltered while upgrading interior climate controls.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "principle"), ("B", "principle,"), ("C", "principle;"), ("D", "principle:")],
            "D",
            "The colon properly introduces the explanatory participial/gerund phrase specifying what the 'single principle' is. A semicolon fails because the second half has no finite main clause.",
            {"A": "No boundary punctuation between noun and explanatory phrase.", "B": "A single comma leaves the colon-level definition grammatically ambiguous or loose compared with a formal colon.", "C": "Semicolon requires an independent clause after it; 'keeping...' lacks a finite main verb."},
        ),
        (
            "exp_rw_e2_05", "E2", "Medium",
            "Soil fungi form microscopic networks called ______ that swap phosphorus and nitrogen with forest trees in exchange for plant sugars.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "mycorrhizae,"), ("B", "mycorrhizae:"), ("C", "mycorrhizae"), ("D", "mycorrhizae; that")],
            "C",
            "Restrictive 'that' relative clauses immediately following the noun they specify ('called mycorrhizae that swap...') take no comma, colon, or semicolon.",
            {"A": "Do not place a comma before a restrictive 'that' clause.", "B": "Colon cannot precede 'that swap...'.", "D": "Semicolon makes the 'that' clause a fragment."},
        ),
        (
            "exp_rw_e2_06", "E2", "Hard",
            "When evaluating solar farms across arid plateaus, engineers track three critical environmental ______ peak irradiance, ambient dust accumulation, and seasonal nighttime cooling.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "variables;"), ("B", "variables:"), ("C", "variables"), ("D", "variables, including:")],
            "B",
            "An independent clause introducing a formal three-item list ends cleanly with a colon.",
            {"A": "Semicolon cannot introduce a verbless noun list.", "C": "Missing punctuation merges object and list.", "D": "Never place a colon directly after 'including'."},
        ),
        (
            "exp_rw_e2_07", "E2", "Hard",
            "Deep underneath Greenland's ice cap, researchers discovered an ancient lake ______—preserving chemical clues from an era before continuous ice cover.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "basin, buried beneath a mile of glacier,"), ("B", "basin—buried beneath a mile of glacier"), ("C", "basin—buried beneath a mile of glacier,"), ("D", "basin: buried beneath a mile of glacier")],
            "B",
            "Paired em-dashes enclose the nonessential participial aside ('—buried beneath a mile of glacier—'). Because a closing dash follows the blank, the opening mark must also be a dash.",
            {"A": "Closing comma mismatches the external em-dash.", "C": "Trailing comma collides with the external em-dash.", "D": "Colon cannot open a phrase closed by an em-dash."},
        ),
        (
            "exp_rw_e2_08", "E2", "Hard",
            "The Japanese art of repairing broken ceramics with gold-dusted lacquer—known as ______ celebrates fractures as meaningful chapters in an object's history rather than flaws to hide.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "*kintsugi*,"), ("B", "*kintsugi*—"), ("C", "*kintsugi*;"), ("D", "*kintsugi*:")],
            "B",
            "The interrupter '—known as kintsugi—' opens with an em-dash, so it must close with a matching em-dash before the main verb 'celebrates'.",
            {"A": "Closing comma fails to match the opening em-dash.", "C": "Semicolon illegally separates subject from verb.", "D": "Colon cannot follow a nonessential dash parenthetical."},
        ),

        # --- E3: Subject-Verb Agreement ---
        (
            "exp_rw_e3_01", "E3", "Easy",
            "A detailed inventory of historical weather logs, shipping manifests, and lighthouse journals ______ researchers to reconstruct nineteenth-century hurricane paths.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "allow"), ("B", "allows"), ("C", "have allowed"), ("D", "are allowing")],
            "B",
            "Cross out the prepositional phrase ('of historical weather logs, shipping manifests, and lighthouse journals'). The singular subject 'A detailed inventory' takes singular 'allows'.",
            {"A": "Plural verb lured by nearby plural nouns in the prepositional phrase.", "C": "Plural auxiliary 'have'.", "D": "Plural auxiliary 'are'."},
        ),
        (
            "exp_rw_e3_02", "E3", "Easy",
            "Hidden beneath thousands of years of alluvial silt along the coastal delta ______ the stone foundations of an early bronze-working workshop.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "lies"), ("B", "has lain"), ("C", "is lying"), ("D", "lie")],
            "D",
            "In an inverted locative sentence, find the true subject after the verb: 'the stone foundations' (plural), which requires plural 'lie'.",
            {"A": "Singular verb tricked by 'the coastal delta'.", "B": "Singular auxiliary 'has'.", "C": "Singular auxiliary 'is'."},
        ),
        (
            "exp_rw_e3_03", "E3", "Medium",
            "Each of the solar-powered buoys moored across the outer harbor ______ water salinity and surface wave frequency to shore every five minutes.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "transmit"), ("B", "transmits"), ("C", "have transmitted"), ("D", "are transmitting")],
            "B",
            "The indefinite pronoun 'Each' is always singular regardless of the plural noun ('buoys') inside the 'of' phrase, requiring singular 'transmits'.",
            {"A": "Plural verb matching adjacent 'buoys' rather than 'Each'.", "C": "Plural 'have'.", "D": "Plural 'are'."},
        ),
        (
            "exp_rw_e3_04", "E3", "Medium",
            "Neither the lead acoustic engineer nor the orchestra's string players ______ noticed any echo distortion after the curved wood panels were installed.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "has"), ("B", "have"), ("C", "is"), ("D", "was")],
            "B",
            "With 'neither ... nor', the verb agrees with the closer subject: 'the orchestra's string players' (plural) requires 'have'.",
            {"A": "Singular 'has' agrees with 'engineer' instead of closer 'players'.", "C": "Singular passive/tense mismatch.", "D": "Singular passive/tense mismatch."},
        ),
        (
            "exp_rw_e3_05", "E3", "Medium",
            "High-resolution acoustic imaging of submarine canyons ______ dramatic underwater landslides capable of rerouting deep-sea currents.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "reveal"), ("B", "have revealed"), ("C", "reveals"), ("D", "are revealing")],
            "C",
            "The core head noun is singular uncountable 'imaging', not 'canyons', so singular 'reveals' is required.",
            {"A": "Plural verb triggered by 'canyons'.", "B": "Plural 'have'.", "D": "Plural 'are'."},
        ),
        (
            "exp_rw_e3_06", "E3", "Hard",
            "The precision with which migratory songbirds navigate cloud-covered night skies ______ fascinated sensory biologists for generations.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "have"), ("B", "were"), ("C", "has"), ("D", "are")],
            "C",
            "Strip the modifier clause ('with which migratory songbirds navigate... skies'); the subject is singular 'The precision', pairing with singular 'has'.",
            {"A": "Plural 'have' lured by 'songbirds' and 'skies'.", "B": "Plural passive wrong auxiliary.", "D": "Plural wrong auxiliary."},
        ),
        (
            "exp_rw_e3_07", "E3", "Hard",
            "Among the archival letters donated by the composer's estate ______ an early handwritten draft of a string quartet previously thought lost.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "were"), ("B", "are"), ("C", "was"), ("D", "have been")],
            "C",
            "Inverted sentence order places the subject after the verb: 'an early handwritten draft' is singular, requiring 'was'.",
            {"A": "Plural verb matched to 'archival letters' rather than the true subject 'draft'.", "B": "Plural 'are'.", "D": "Plural 'have been'."}
        ),
        (
            "exp_rw_e3_08", "E3", "Hard",
            "Even with advanced refrigeration, the percentage of tropical orchard seeds that remain viable after ten years in transit ______ surprisingly low.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "remain"), ("B", "remains"), ("C", "have remained"), ("D", "are remaining")],
            "B",
            "'The percentage of [plural noun]' takes a singular verb ('remains'), because the head noun of the main clause is singular 'the percentage' ('that remain' modifies 'seeds' inside the relative clause).",
            {"A": "Plural verb lured by 'seeds that remain'.", "C": "Plural auxiliary 'have'.", "D": "Plural auxiliary 'are'."},
        ),
        # --- E4: Verb Tense, Parallelism, Pronouns & Apostrophes ---
        (
            "exp_rw_e4_01", "E4", "Easy",
            "During her fieldwork in Kyoto, ceramicist Maya Chen documented wood-kiln firing temperatures, cataloged clay mineral ratios, and ______ traditional ash glazes.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "recreating"), ("B", "was recreating"), ("C", "recreated"), ("D", "to recreate")],
            "C",
            "Three past-tense verbs in a parallel list must match grammatical form: 'documented..., cataloged..., and recreated...'.",
            {"A": "Participle breaks past-tense parallelism.", "B": "Progressive shifts tense form unnecessarily.", "D": "Infinitive breaks verb parallelism."},
        ),
        (
            "exp_rw_e4_02", "E4", "Easy",
            "By 2019, municipal transit agencies across twenty cities ______ electric articulated buses to replace aging diesel fleets.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "had adopted"), ("B", "will adopt"), ("C", "are adopting"), ("D", "adopt")],
            "A",
            "Time marker 'By 2019' refers to a completed action prior to the present or an implied past anchor, matching past perfect 'had adopted'.",
            {"B": "Future tense contradicts past year '2019'.", "C": "Present tense clashes with 'By 2019'.", "D": "Present tense fails past anchor."},
        ),
        (
            "exp_rw_e4_03", "E4", "Medium",
            "Although the observatory's twin mirrors require regular thermal calibration, ______ aluminum coatings reflect nearly ninety percent of incoming infrared light.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "their"), ("B", "they're"), ("C", "there"), ("D", "its")],
            "A",
            "Possessive pronoun referring back to plural 'the observatory's twin mirrors' is 'their'.",
            {"B": "Contraction 'they're' means 'they are'.", "C": "'there' denotes place.", "D": "'its' is singular."},
        ),
        (
            "exp_rw_e4_04", "E4", "Medium",
            "Several ______ essays challenged prevailing nineteenth-century assumptions about urban sanitation.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "physicians"), ("B", "physician's"), ("C", "physicians'"), ("D", "physicians's")],
            "C",
            "Determiner 'Several' tells us there are multiple doctors (`physicians`), and they possess `essays`, so plural possessive `physicians'` is required.",
            {"A": "Missing possessive apostrophe before 'essays'.", "B": "Singular possessive disagrees with 'Several'.", "D": "Incorrect double-s on a regular plural."},
        ),
        (
            "exp_rw_e4_05", "E4", "Medium",
            "Unlike the granite pillars of the old courthouse, the library's limestone columns show subtle erosion along ______ lower flutes.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "its"), ("B", "it's"), ("C", "they're"), ("D", "their")],
            "D",
            "The referent is plural 'the library's limestone columns', so plural possessive 'their' is required.",
            {"A": "'its' is singular.", "B": "Contraction for 'it is'.", "C": "Contraction for 'they are'."},
        ),
        (
            "exp_rw_e4_06", "E4", "Hard",
            "To measure aquifer recharge accurately, hydrogeologists combine satellite gravity readings with real-time well gauges rather than ______ on annual rainfall totals alone.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "to rely"), ("B", "relying"), ("C", "rely"), ("D", "relied")],
            "C",
            "Check the parallel verbs governed by 'hydrogeologists': '...combine satellite gravity readings ... rather than rely on annual rainfall totals alone.' Bare infinitive 'rely' matches plural present 'combine'.",
            {"A": "'combine ... rather than to rely' mixes forms.", "B": "'rather than relying' mismatches base verb 'combine'.", "D": "Past tense violates present general truth."},
        ),
        (
            "exp_rw_e4_07", "E4", "Hard",
            "Critics praised the director's minimalist staging for preserving the play's dry humor while ______ the emotional stakes of the final act.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "heightens"), ("B", "to heighten"), ("C", "heightening"), ("D", "had heightened")],
            "C",
            "Paired across 'while': 'preserving ... while heightening ...' keeps both participial phrases parallel.",
            {"A": "Finite verb mismatches '-ing' participle 'preserving'.", "B": "Infinitive mismatches 'preserving'.", "D": "Past perfect clashes with '-ing' parallel."},
        ),
        (
            "exp_rw_e4_08", "E4", "Hard",
            "During tomorrow's symposium, marine policy fellows will present a joint report comparing kelp-farming yields across five Pacific ______ waters.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [("A", "nations"), ("B", "nation's"), ("C", "nations'"), ("D", "nations's")],
            "C",
            "'five Pacific nations' is plural, and 'waters' belong to those nations, requiring plural possessive `nations'`.",
            {"A": "Plural non-possessive leaves two nouns colliding.", "B": "Singular possessive disagrees with 'five'.", "D": "Erroneous apostrophe-s after regular plural."},
        ),
        # --- E5: Dangling Opening Modifiers ---
        (
            "exp_rw_e5_01", "E5", "Easy",
            "Carefully preserved inside a cedar chest for nearly eighty years, ______ amazed the textile conservators with its vibrant indigo dye.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [
                ("A", "the textile conservators examined the woven wool blanket that"),
                ("B", "the woven wool blanket"),
                ("C", "conservators opened the cedar chest where a blanket"),
                ("D", "preserving it carefully, the woven blanket"),
            ],
            "B",
            "What was 'Carefully preserved inside a cedar chest'? The woven wool blanket—so 'the woven wool blanket' must immediately follow the opening comma.",
            {"A": "Conservators were not preserved inside a cedar chest.", "C": "Same misplaced modifier error.", "D": "Repeats 'preserving' redundantly."},
        ),
        (
            "exp_rw_e5_02", "E5", "Easy",
            "Adjusting the telescope's secondary mirror at dawn, ______ captured crisp images of Jupiter's Galilean moons.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [
                ("A", "Jupiter's moons appeared before Dr. Alvarez"),
                ("B", "the high-altitude camera operated by Dr. Alvarez"),
                ("C", "Dr. Alvarez"),
                ("D", "crisp orbital photographs allowed Dr. Alvarez to"),
            ],
            "C",
            "Who was 'Adjusting the telescope's secondary mirror'? Dr. Alvarez—so 'Dr. Alvarez' must appear right after the comma.",
            {"A": "Moons cannot adjust a mirror.", "B": "A camera did not adjust itself.", "D": "Photographs cannot adjust a mirror."},
        ),
        (
            "exp_rw_e5_03", "E5", "Medium",
            "Originally trained as a structural draftsman before entering cinema, ______ gave his sci-fi film sets an uncommon architectural realism.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [
                ("A", "the director's background"),
                ("B", "audiences admired how the director"),
                ("C", "the director"),
                ("D", "critics noted that his early blueprints"),
            ],
            "C",
            "Only 'the director' matches the opening participial modifier 'Originally trained as a structural draftsman' and serves directly as the grammatical subject of 'gave his sci-fi film sets...'.",
            {"A": "A 'background' was not trained as a draftsman.", "B": "Audiences were not trained as a structural draftsman.", "D": "Critics were not trained as a structural draftsman."},
        ),
        (
            "exp_rw_e5_04", "E5", "Medium",
            "Built from interlocking timber beams without a single iron nail, ______ has withstood centuries of seismic tremors in rural Shanxi.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [
                ("A", "local carpenters celebrate the pagoda that"),
                ("B", "engineers study how the wooden pagoda"),
                ("C", "the multi-tiered pagoda"),
                ("D", "centuries of craftsmanship preserved the pagoda, which"),
            ],
            "C",
            "What was 'Built from interlocking timber beams'? 'the multi-tiered pagoda'—place it directly after the comma.",
            {"A": "Carpenters were not built from timber beams.", "B": "Engineers were not built from timber beams.", "D": "Craftsmanship was not built from timber beams."},
        ),
        (
            "exp_rw_e5_05", "E5", "Medium",
            "Having deciphered dozens of damaged clay tablets using multispectral light, ______ published a new lexicon of Bronze Age trade weights.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [
                ("A", "archaeologist Nadia Benali"),
                ("B", "Nadia Benali's breakthrough paper"),
                ("C", "the museum's digital archives"),
                ("D", "an updated linguistic catalog by Nadia Benali"),
            ],
            "A",
            "Only a person—archaeologist Nadia Benali—can perform the action 'Having deciphered dozens of damaged clay tablets'.",
            {"B": "A paper cannot decipher clay tablets.", "C": "Archives did not decipher tablets.", "D": "A catalog cannot decipher tablets."},
        ),
        (
            "exp_rw_e5_06", "E5", "Hard",
            "Equipped with dual ultraviolet sensors capable of detecting faint ozone plumes, ______ flies automated transects above Arctic ice shelves.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [
                ("A", "climate scientists pilot the drone that"),
                ("B", "the solar-wing reconnaissance drone"),
                ("C", "atmospheric chemistry models allow the drone to"),
                ("D", "data collected by the aircraft"),
            ],
            "B",
            "What is 'Equipped with dual ultraviolet sensors'? Only 'the solar-wing reconnaissance drone' matches both the modifier and verb 'flies'.",
            {"A": "Scientists are not equipped with dual ultraviolet sensors flying transects themselves.", "C": "Models cannot fly automated transects.", "D": "Data cannot be equipped with sensors or fly."},
        ),
        (
            "exp_rw_e5_07", "E5", "Hard",
            "Unlike heavy cast-iron bells that crack under sharp winter frosts, ______ retain clear acoustic resonance even at subzero temperatures.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [
                ("A", "modern bronze-alloy bells"),
                ("B", "bell makers prefer bronze alloys that"),
                ("C", "the resonant tone of modern bronze alloys"),
                ("D", "winter carillons tuned by foundry engineers"),
            ],
            "A",
            "An 'Unlike X, Y...' comparison requires matching apples to apples: 'cast-iron bells' compared directly to 'modern bronze-alloy bells'.",
            {"B": "Compares bells to bell makers.", "C": "Compares physical bells to an abstract 'tone'.", "D": "Also check plural match: wait carillons works less cleanly than exact bell-to-bell contrast + verb 'retain'."},
        ),
        (
            "exp_rw_e5_08", "E5", "Hard",
            "Published anonymously in 1811 before her later novels bore her name, ______ quickly went into a second printing.",
            "Which choice completes the text so that it conforms to the conventions of Standard English?",
            [
                ("A", "Jane Austen revised *Sense and Sensibility*, which"),
                ("B", "early readers praised Jane Austen's debut novel, and it"),
                ("C", "Jane Austen's debut novel *Sense and Sensibility*"),
                ("D", "the London publisher of Jane Austen's novel"),
            ],
            "C",
            "What was 'Published anonymously in 1811'? The novel itself—'Jane Austen's debut novel *Sense and Sensibility*'—not Jane Austen, readers, or the publisher.",
            {"A": "Jane Austen was not published anonymously.", "B": "Readers were not published.", "D": "The publisher was not published anonymously."},
        ),
    ]
    return [_rw_q(*row) for row in data]


def _build_expression() -> list[dict[str, Any]]:
    # X1 (16 Transitions) + X2 (16 Rhetorical Synthesis) = 32 items
    transitions = [
        ("exp_rw_x1_01", "Easy", "Bamboo shoots can grow up to three feet within twenty-four hours during rainy monsoon weeks. ______, slower-growing hardwood oaks add only a few inches per season.", "Contrast", [("A", "In contrast"), ("B", "Furthermore"), ("C", "Therefore"), ("D", "For example")], "A", "Contrasts fast bamboo growth with slow hardwood oak growth."),
        ("exp_rw_x1_02", "Easy", "Freshwater wetlands absorb massive surges of seasonal rainwater like giant sponges. ______, draining marshes for pavement often worsens downstream neighborhood flooding.", "Cause/Effect", [("A", "Nevertheless"), ("B", "Consequently"), ("C", "Meanwhile"), ("D", "For instance")], "B", "Second sentence states the direct consequence of removing flood-absorbing wetlands."),
        ("exp_rw_x1_03", "Easy", "Solar desalination stills purify brackish well water using only daylight and mirrors. ______, coastal villages without electrical grid lines can produce clean drinking water locally.", "Cause/Effect", [("A", "Thus"), ("B", "However"), ("C", "Regardless"), ("D", "Alternatively")], "A", "Illustrates the practical result of off-grid solar purification."),
        ("exp_rw_x1_04", "Easy", "Roman concrete structures built along Mediterranean harbors have survived two millennia of saltwater waves. ______, many modern reinforced-concrete seawalls begin crumbling within decades.", "Contrast", [("A", "Accordingly"), ("B", "On the other hand"), ("C", "In addition"), ("D", "Specifically")], "B", "Sharp contrast between durable Roman seawalls and shorter-lived modern concrete."),
        (
            "exp_rw_x1_05", "Medium",
            "Humpback whales use specialized vocalizations when coordinating deep-water bubble-net hunts. ______, Alaskan pods emit low harmonic cries that herd herring tightly before lunging upward.",
            "Illustration",
            [("A", "For example"), ("B", "However"), ("C", "As a result"), ("D", "In contrast")],
            "A",
            "The second sentence provides a concrete example ('Alaskan pods...') illustrating the general claim in the first sentence.",
        ),
    ]
    transitions.extend([
        ("exp_rw_x1_06", "Medium", "Early photography required subjects to sit rigidly still for fifteen minutes under bright studio skylights. ______, portraits from the 1840s rarely capture spontaneous smiles.", "Cause/Effect", [("A", "Instead"), ("B", "For this reason"), ("C", "Still"), ("D", "Moreover")], "B", "Explains the direct reason 1840s portraits look solemn."),
        ("exp_rw_x1_07", "Medium", "Neuroscientists initially assumed adult brains could never generate fresh neurons in memory regions. ______, imaging breakthroughs later revealed steady neurogenesis inside the hippocampus.", "Contrast", [("A", "Similarly"), ("B", "In fact"), ("C", "As a result"), ("D", "By the same token")], "B", "'In fact' introduces factual evidence overturning the initial misconception."),
        ("exp_rw_x1_08", "Medium", "Subway tunnels trap tremendous waste heat emitted by braking trains and ventilation fans. ______, London transit engineers began piping captured tunnel warmth to nearby apartment blocks.", "Cause/Effect", [("A", "Nonetheless"), ("B", "Capitalizing on this resource,"), ("C", "On the contrary"), ("D", "In contrast")], "B", "Second sentence explains how engineers put that trapped waste heat to work."),
        ("exp_rw_x1_09", "Medium", "Seagrasses cover less than 0.2 percent of the global seafloor. ______, their dense root mats bury carbon up to thirty times faster per hectare than tropical rainforests.", "Concession/Contrast", [("A", "Yet"), ("B", "Therefore"), ("C", "Specifically"), ("D", "Likewise")], "A", "Small ocean footprint contrasted with massive carbon storage role."),
        ("exp_rw_x1_10", "Medium", "Rotating legume crops such as clover into wheat fields naturally replenishes soil nitrogen. ______, cover crops shade out aggressive weeds before spring planting.", "Addition", [("A", "Even so"), ("B", "Furthermore"), ("C", "Consequently"), ("D", "Instead")], "B", "Adds a second complementary agricultural benefit."),
        ("exp_rw_x1_11", "Hard", "Medieval European guild rules strictly limited workshop sizes to prevent monopolies. ______, northern Italian silk merchants bypassed city limits by outsourcing spinning work to rural cottages.", "Contrast/Workaround", [("A", "In summary"), ("B", "Nevertheless"), ("C", "For this reason"), ("D", "Accordingly")], "B", "Shows merchants sidestepping despite the strict guild limits."),
        ("exp_rw_x1_12", "Hard", "Battery engineers can boost electric vehicle range simply by packing larger lithium cells inside the chassis. ______, heavier battery packs strain suspension components and slow braking distances.", "Contrast", [("A", "At the same time"), ("B", "Consequently"), ("C", "To illustrate"), ("D", "Indeed")], "A", "Balanced tradeoff/tension between benefit and drawback occurring concurrently."),
        ("exp_rw_x1_13", "Hard", "Classical Greek statues appear stark white limestone and marble in modern museum galleries. ______, ultraviolet spectroscopy detects traces of bright cinnabar red and Egyptian blue pigments on many surfaces.", "Contrast", [("A", "However"), ("B", "Therefore"), ("C", "Likewise"), ("D", "In other words")], "A", "Contradicts the white-marble visual impression with spectroscopic evidence of vivid paint."),
        ("exp_rw_x1_14", "Hard", "Wildfires are often framed purely as destructive forces across temperate pine forests. ______, several pine species seal their cones with heat-sensitive resin that opens only after low-intensity ground fires.", "Concession/Nuance", [("A", "Therefore"), ("B", "Similarly"), ("C", "Yet"), ("D", "In conclusion")], "C", "Introduces biological evidence complicating the purely destructive framing."),
        ("exp_rw_x1_15", "Hard", "Satellite altimeters easily track sea-level rise along open ocean coastlines. ______, small tide-gauge stations remain indispensable for measuring localized land subsidence inside narrow harbors.", "Contrast/Complement", [("A", "Still"), ("B", "Thus"), ("C", "For instance"), ("D", "Incidentally")], "A", "Despite satellites' reach, local tide gauges remain essential."),
        ("exp_rw_x1_16", "Hard", "Prolonged drought stresses wild orchids enough to curb flowering across southern meadows. ______, cool misty mornings along coastal bluffs sustained near-normal bloom counts in 2024.", "Contrast", [("A", "By contrast"), ("B", "Accordingly"), ("C", "Moreover"), ("D", "That is")], "A", "Contrasts inland drought drop against normal coastal bluff blooms."),
    ])

    rw_items: list[dict[str, Any]] = []
    for row in transitions:
        qid, diff, passage, _tag, choices, ans, why = row
        traps = {l: f"Does not match the {why.lower()} relationship between the two sentences." for l, _ in choices if l != ans}
        rw_items.append(
            _rw_q(
                qid,
                "X1",
                diff,
                passage,
                "Which choice completes the text with the most logical transition?",
                choices,
                ans,
                why,
                traps,
            )
        )

    # X2: 16 Rhetorical Synthesis items (bulleted notes + strict goal-checking)
    synth_specs = [
        (
            "exp_rw_x2_01", "Easy",
            "- The Atacama Large Millimeter Array (ALMA) sits 5,000 meters above sea level in northern Chile.\n- Extreme altitude and arid air minimize atmospheric water vapor interference.\n- ALMA comprises 66 linked radio dishes spanning up to 16 kilometers.\n- It captured early submillimeter details of planet-forming dust disks.",
            "The student wants to explain why northern Chile was chosen as ALMA's location. Which choice most effectively uses relevant information from the notes to accomplish this goal?",
            [
                ("A", "Positioned 5,000 meters high in Chile's arid north, ALMA avoids water-vapor interference."),
                ("B", "Using 66 radio dishes spread across 16 kilometers, ALMA images planet-forming dust."),
                ("C", "Northern Chile hosts ALMA, a radio observatory with 66 linked dishes."),
                ("D", "ALMA captures sharp images of dust disks orbiting young stars."),
            ],
            "A",
            "Focuses directly on why Chile's altitude and dry climate were selected (minimizing water-vapor interference).",
        ),
        (
            "exp_rw_x2_02", "Easy",
            "- Ada Lovelace studied mathematics with Mary Somerville in nineteenth-century London.\n- In 1843, Lovelace translated Luigi Menabrea's sketch of Charles Babbage's Analytical Engine.\n- She added extensive notes more than twice as long as the original paper.\n- Note G contained a step-by-step algorithm to calculate Bernoulli numbers.",
            "The student wants to emphasize Lovelace's original contribution beyond mere translation. Which choice most effectively accomplishes this goal?",
            [
                ("A", "Trained by Mary Somerville, Ada Lovelace translated Luigi Menabrea's 1843 paper on the Analytical Engine."),
                ("B", "Lovelace expanded Menabrea's article with massive original notes, including a full Bernoulli-number algorithm."),
                ("C", "Charles Babbage designed the Analytical Engine, which Menabrea summarized in 1843."),
                ("D", "Born in London, mathematician Ada Lovelace worked alongside Mary Somerville."),
            ],
            "B",
            "Directly fulfills the goal of highlighting Lovelace's original additions and Note G algorithm rather than just her translation.",
        ),
        (
            "exp_rw_x2_03", "Easy",
            "- Sea otters lack thick insulating blubber common in seals and whales.\n- Their fur contains up to one million hairs per square inch.\n- Trapped air bubbles inside that dense coat keep icy Pacific water off their skin.\n- Otters spend hours daily grooming to keep air pockets intact.",
            "The student wants to explain how sea otters stay warm without blubber. Which choice most effectively accomplishes this goal?",
            [
                ("A", "Sea otters live in cold Pacific waters, unlike whales and seals that rely on blubber."),
                ("B", "Because sea otters lack blubber, they rely on ultra-dense fur holding up to a million hairs per square inch to trap insulating air."),
                ("C", "Unlike whales, sea otters groom their fur daily in coastal kelp forests."),
                ("D", "Seals and whales keep warm in cold oceans thanks to heavy layers of blubber."),
            ],
            "B",
            "Matches both elements of the goal: lack of blubber + mechanism (dense fur trapping insulating air).",
        ),
        (
            "exp_rw_x2_04", "Easy",
            "- Architect Francis Kéré grew up in Gando, Burkina Faso, where unshaded concrete classrooms overheated.\n- He trained in architecture in Germany and returned to design the Gando Primary School.\n- Kéré used local compressed clay bricks plus a raised corrugated roof overhang.\n- Cool air draws through the clay walls while hot air vents upward underneath the raised roof.",
            "The student wants to show how Kéré solved Gando's overheating problem. Which choice most effectively uses relevant information from the notes to accomplish this goal?",
            [
                ("A", "Trained in Germany, architect Francis Kéré returned home to Gando, Burkina Faso."),
                ("B", "By pairing local clay bricks with a raised ventilated roof overhang, Kéré kept Gando classrooms cool without air conditioning."),
                ("C", "Before Kéré returned to Burkina Faso, Gando students studied inside standard concrete rooms."),
                ("D", "The Gando Primary School earned international recognition for Francis Kéré."),
            ],
            "B",
            "Explains the exact cooling solution (clay bricks + raised venting roof overhang).",
        ),
        (
            "exp_rw_x2_05", "Medium",
            "- Marine sponges remain anchored on ocean reefs and cannot flee predators.\n- To deter fish, sponges synthesize potent chemical compounds in their tissues.\n- Pharmacologists isolated the nucleoside spongothymidine from a Caribbean sponge in 1951.\n- That discovery later inspired antiviral and leukemia drugs.",
            "The student wants to link sponge defense chemistry to modern medicine. Which choice best achieves this goal?",
            [
                ("A", "Immobile marine sponges manufacture harsh chemicals to ward off grazing reef fish."),
                ("B", "In 1951, researchers studying Caribbean reefs cataloged dozens of anchored sponge species."),
                ("C", "Defensive compounds that anchored sponges evolved against fish later sparked breakthrough antiviral and leukemia drugs."),
                ("D", "Antiviral medications are widely prescribed across modern hospitals today."),
            ],
            "C",
            "Explicitly connects sponge chemical defenses directly to pharmaceutical/medical breakthroughs.",
        ),
        (
            "exp_rw_x2_06", "Medium",
            "- Traditional lithium mining extracts brine from desert salt flats using huge evaporation ponds.\n- Direct Lithium Extraction (DLE) filters lithium selectively using reusable resin beads.\n- DLE cuts land disturbance by roughly 90 percent and returns depleted brine underground within hours.\n- Pilot DLE plants are still scaling up to match global battery demand.",
            "The student wants to compare DLE with traditional evaporation ponds while acknowledging a current limitation. Which choice most effectively accomplishes this goal?",
            [
                ("A", "Traditional desert brine ponds lose water slowly through open-air evaporation."),
                ("B", "Although DLE reduces land disturbance by ~90 percent and recycles brine quickly compared to traditional ponds, plants are still scaling to meet global demand."),
                ("C", "Reusing resin beads, DLE filters lithium far faster than desert evaporation flats."),
                ("D", "Global battery demand continues rising rapidly alongside lithium extraction projects."),
            ],
            "B",
            "Includes both the comparison against traditional ponds AND the current scaling limitation.",
        ),
        (
            "exp_rw_x2_07", "Medium",
            "- The Antikythera mechanism was recovered from a Greek shipwreck in 1901.\n- CT scans in 2006 revealed at least 30 precision interlocking bronze gears.\n- Turning a hand crank predicted lunar phases, solar eclipses, and Olympic four-year cycles.\n- Historians view it as the oldest known complex analog computer, built around 100 BCE.",
            "The student wants to specify what concrete evidence revealed the mechanism's complexity to modern scientists. Which choice best accomplishes this goal?",
            [
                ("A", "Discovered in a shipwreck in 1901, the Antikythera device tracked Greek Olympic cycles."),
                ("B", "Dated around 100 BCE, the device functioned as an ancient hand-cranked eclipse predictor."),
                ("C", "High-resolution 2006 CT scans exposed more than 30 precision bronze gears hidden inside the corroded artifact."),
                ("D", "Historians have long debated how ancient shipwrecks preserved bronze artifacts underwater."),
            ],
            "C",
            "Cites the concrete evidence (2006 CT scans revealing 30 bronze gears).",
        ),
        (
            "exp_rw_x2_08", "Medium",
            "- Compostable bioplastics like PLA break down rapidly inside 60°C industrial composters.\n- In backyard compost bins or cool ocean water, PLA degrades almost as slowly as conventional plastic.\n- Local municipal pickup programs often lack industrial-heat sorting lines.\n- Many eco-labeled PLA cups therefore end up in ordinary landfills.",
            "The student wants to explain why compostable PLA cups often fail to biodegrade in practice. Which choice best achieves this goal?",
            [
                ("A", "PLA melts reliably into harmless organic matter inside 60°C industrial facilities."),
                ("B", "Because PLA only breaks down rapidly at high industrial temperatures rarely reached in local bins or landfills, many compostable cups persist for years."),
                ("C", "Conventional plastics remain stable for centuries inside ocean waters."),
                ("D", "Consumers frequently prefer bioplastic cups labeled as compostable alternatives."),
            ],
            "B",
            "Explains the gap between 60°C industrial requirements and real-world municipal/backyard conditions.",
        ),
        (
            "exp_rw_x2_09", "Medium",
            "- In 1898, Agnes Pockels published kitchen-sink surface-tension measurements in the journal *Nature*.\n- Lacking formal university lab access as a woman in Germany, she built her own rectangular sliding-barrier trough.\n- Lord Rayleigh later praised her precise method and helped get her letter published.\n- Her trough evolved into the modern Langmuir–Blodgett monolayer instrument.",
            "The student wants to introduce Pockels to an audience unfamiliar with her by highlighting her resourcefulness and lasting scientific legacy. Which choice best meets this goal?",
            [
                ("A", "German pioneer Agnes Pockels invented a homemade sliding-barrier trough in her kitchen that later shaped modern monolayer surface-science instruments."),
                ("B", "Lord Rayleigh read a 1898 letter in *Nature* describing experiments performed in Germany."),
                ("C", "Universities in nineteenth-century Germany often barred women from laboratory spaces."),
                ("D", "The Langmuir–Blodgett instrument measures monomolecular films using sliding barriers."),
            ],
            "A",
            "Introduces who Pockels was, notes her homemade resourcefulness, and states her legacy in modern instruments.",
        ),
        (
            "exp_rw_x2_10", "Hard",
            "- Dark-sky ordinances require streetlights to point downward with amber LEDs instead of unshielded white bulbs.\n- Flagstaff, Arizona adopted strict lighting codes in 1958 to protect nearby Lowell Observatory.\n- Flagstaff became the world's first International Dark Sky City in 2001.\n- Studies show downward amber shields also cut skyglow interference with migrating insects.",
            "The student wants to broaden the relevance of Flagstaff's lighting policy beyond astronomy. Which choice best accomplishes this goal?",
            [
                ("A", "In 1958, Flagstaff passed dark-sky rules specifically so Lowell Observatory astronomers could photograph faint stars."),
                ("B", "Named an International Dark Sky City in 2001, Flagstaff pioneered lighting reforms during the 1950s."),
                ("C", "Originally enacted to protect Lowell Observatory in 1958, Flagstaff's downward amber shielding now protects nocturnal insects from light disruption as well."),
                ("D", "White LED streetlights emit wider blue-spectrum wavelengths than shielded amber fixtures."),
            ],
            "C",
            "Explicitly links Flagstaff's policy to ecological protection (nocturnal insects) beyond astronomy.",
        ),
        (
            "exp_rw_x2_11", "Hard",
            "- Prairie dogs emit distinct ultrasonic alarm barks for hawks, coyotes, and humans.\n- Dr. Con Slobodchikoff recorded barks while researchers walked past burrows wearing different-colored shirts.\n- Audio spectrograms showed measurable acoustic changes matching both shirt color and walker height.\n- Critics caution that subtle acoustic correlation needs double-blind playback tests before proving semantic 'words.'",
            "The student wants to present Slobodchikoff's finding while maintaining scientific caution. Which choice best accomplishes this goal?",
            [
                ("A", "Prairie dogs chirp sharply when spotting overhead hawks or ground coyotes."),
                ("B", "Spectrograms reveal prairie dog alarm calls shift systematically with observer color and height, though playback verification is needed before claiming full semantic language."),
                ("C", "Observers wearing brightly colored shirts recorded dozens of prairie dog cries in Arizona."),
                ("D", "Con Slobodchikoff proved conclusively that prairie dogs converse in complex color adjectives."),
            ],
            "B",
            "Reports the acoustic finding AND explicitly preserves the playback limitation noted in bullet 4.",
        ),
        (
            "exp_rw_x2_12", "Hard",
            "- Geopolymer concrete swaps traditional Portland cement for industrial fly ash or volcanic slag.\n- Producing Portland cement heats limestone to 1,450°C and causes roughly 8 percent of human CO2 emissions.\n- Geopolymer binders cure at much lower temperatures, cutting embodied carbon by 40 to 70 percent.\n- Building codes still test long-term freeze-thaw durability before approving wide bridge use.",
            "The student wants to emphasize the climate advantage of geopolymer concrete over Portland cement without overstating readiness. Which choice works best?",
            [
                ("A", "By replacing high-heat Portland cement with fly ash or slag, geopolymer concrete slashes carbon emissions by 40–70 percent, though durability testing for major bridges continues."),
                ("B", "Portland cement requires 1,450°C kilns and immediately accounts for 8 percent of emissions."),
                ("C", "Civil engineers have replaced Portland cement across nearly every modern highway bridge using geopolymers."),
                ("D", "Volcanic slag and fly ash are industrial materials examined in cement laboratories."),
            ],
            "A",
            "States both the carbon comparison AND the ongoing building-code qualification.",
        ),
        (
            "exp_rw_x2_13", "Hard",
            "- Tidal barrages trap incoming estuary tides behind concrete dams and spin turbines as water ebbs.\n- Tidal barrages generate highly predictable electricity regardless of cloud cover or wind drops.\n- However, solid concrete barrages silt up mudflats and block migratory salmon.\n- Newer underwater tidal stream turbines spin freely in open currents without damming estuaries.",
            "The student wants to explain why modern engineers favor open-current tidal turbines over older tidal barrages. Which choice best fulfills this goal?",
            [
                ("A", "Tidal barrages rely on reliable daily moon-driven ocean tides rather than shifting winds."),
                ("B", "Unlike concrete tidal barrages that block salmon and silt up estuaries, underwater open-current turbines harness predictable tides without damming the waterway."),
                ("C", "Salmon migrations require clean mudflats along temperate river estuaries."),
                ("D", "Concrete dams have operated safely on European estuaries for decades."),
            ],
            "B",
            "Directly contrasts open-current turbines against concrete barrages on ecological impact and dam-free operation.",
        ),
        (
            "exp_rw_x2_14", "Hard",
            "- Medieval Icelandic sagas describe iron-rich 'sunstones' used by Viking sailors on overcast days.\n- Iceland spar (transparent calcite) splits light beams into two polarized rays whose brightness equalizes only when aligned toward the Sun.\n- Optical experiments in 2011 showed trained observers could locate the Sun within two degrees even through heavy clouds.\n- No verified calcite crystal has yet been excavated directly aboard an early Viking longship.",
            "The student wants to weigh the experimental evidence for Viking calcite navigation against the archaeological record. Which choice achieves this goal?",
            [
                ("A", "Iceland spar splits sunlight into two rays that match brightness when rotated toward solar rays."),
                ("B", "Although 2011 tests confirmed calcite crystals accurately pinpoint an overcast Sun within two degrees, archaeologists have yet to unearth one from a Viking ship."),
                ("C", "Medieval Icelandic sagas frequently recount sea voyages across the foggy North Atlantic."),
                ("D", "Viking navigators relied exclusively on Iceland spar crystals aboard every longship."),
            ],
            "B",
            "Directly pairs the experimental optical validation against the missing archaeological ship evidence.",
        ),
        (
            "exp_rw_x2_15", "Hard",
            "- Urban heat islands leave shaded parks up to 5°C cooler than nearby blacktop avenues.\n- Satellite thermal maps in Phoenix showed low-income neighborhoods averaged half the tree canopy of affluent districts.\n- Canopy gaps widened peak summer indoor heat exposure in unshaded blocks.\n- City planners now rank extreme-heat census tracts first for free shade-tree planting.",
            "The student wants to explain how satellite data shifted urban policy in Phoenix. Which choice accomplishes this goal?",
            [
                ("A", "Urban parks across desert cities frequently stay cooler than unshaded asphalt roads."),
                ("B", "After thermal mapping exposed stark tree-canopy gaps amplifying summer heat in lower-income blocks, Phoenix prioritized those neighborhoods first for free tree planting."),
                ("C", "Satellite sensors measure surface heat differences between dark asphalt and irrigated grass."),
                ("D", "Phoenix planted shade trees across affluent districts possessing half as much asphalt."),
            ],
            "B",
            "Clearly shows the satellite finding causing the policy prioritization shift.",
        ),
        (
            "exp_rw_x2_16", "Hard",
            "- Silent-film scores in 1920s theaters were improvised live by house organists and small orchestras.\n- Because scores changed nightly, few exact accompaniment sheets survive today.\n- Modern film preservationists reconstruct vintage scores from cue-sheet snippets and theater diaries.\n- In 2022, an international archive streamed twenty restored silent comedies with live chamber scores.",
            "The student wants to highlight why modern restoration of silent-film music relies on detective work. Which choice best accomplishes this goal?",
            [
                ("A", "In 2022, a film archive streamed twenty restored silent comedies to remote audiences."),
                ("B", "Because 1920s theater organists improvised live and rarely left complete sheet music, modern restorers piece together vintage accompaniments from scattered cue sheets and diaries."),
                ("C", "Live orchestras in 1920s cinemas matched dramatic tempo shifts directly to on-screen chases."),
                ("D", "Film preservationists digitize brittle nitrate movie reels before storing them in vaults."),
            ],
            "B",
            "Captures both why original sheets are scarce AND how restorers piece them back together.",
        ),
    ]

    for item in synth_specs:
        qid, diff, passage, prompt, choices, ans, rat = item
        traps = {l: "Fails to satisfy every constraint stated in the student's specific goal." for l, _ in choices if l != ans}
        rw_items.append(_rw_q(qid, "X2", diff, passage, prompt, choices, ans, rat, traps))

    return rw_items


EXPANDED_RW_CONVENTIONS_EXPR: list[dict[str, Any]] = [
    *_build_conventions(),
    *_build_expression(),
]

assert len(EXPANDED_RW_CONVENTIONS_EXPR) == 72, f"Expected 72 items, got {len(EXPANDED_RW_CONVENTIONS_EXPR)}"
