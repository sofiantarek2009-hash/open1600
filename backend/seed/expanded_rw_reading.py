"""80 original, exam-realistic Digital SAT Reading questions (Information & Ideas I1-I4, Craft & Structure C1-C3)."""

from __future__ import annotations

from typing import Any

from backend.archetypes import ARCHETYPE_MAP


def _rw_r(
    qid: str,
    arch_code: str,
    difficulty: str,
    passage: str,
    prompt: str,
    choices: list[tuple[str, str]],
    correct: str,
    rationale: str,
    trap_analysis: dict[str, str],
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
        "rule_tag": arch.name,
        "has_visual": 0,
    }


def _pack_rows(
    arch_code: str,
    rows: list[tuple[str, str, str, str, list[tuple[str, str]], str, str]],
) -> list[dict[str, Any]]:
    out = []
    for qid, diff, passage, prompt, choices, ans, rat in rows:
        traps = {l: f"Fails the exact textual constraint in the passage ({rat.split('.')[0]})." for l, _ in choices if l != ans}
        out.append(_rw_r(qid, arch_code, diff, passage, prompt, choices, ans, rat, traps))
    return out


def _build_info_ideas() -> list[dict[str, Any]]:
    # I1: Central Ideas & Details (11 items)
    i1_rows = [
        (
            "exp_rw_i1_01", "Easy",
            "Before refrigerated railcars transformed late-nineteenth-century shipping, urban dairies kept cattle inside crowded city barns. Reformers soon backed rural pasture cooperatives because cleaner ventilation and fresh forage sharply lowered bacterial spoilage during milk transport.",
            "Which choice best states the main idea of the text?",
            [
                ("A", "Refrigerated trains eliminated the need for pasture cooperatives entirely."),
                ("B", "Transitioning dairy sourcing from crowded city barns to rural cooperatives improved milk quality before widespread rail refrigeration."),
                ("C", "Bacterial spoilage occurred only inside rural farmhouses during winter months."),
                ("D", "Late-nineteenth-century railroads refused to transport perishable liquids."),
            ],
            "B",
            "Directly summarizes how reformers backed rural cooperatives to solve urban spoilage before refrigerated cars arrived.",
        ),
        (
            "exp_rw_i1_02", "Easy",
            "For decades, astronomers suspected Venus held cool cloudy valleys beneath its thick overcast sky. Microwave radiometry in 1962 overturned that view, showing surface temperatures exceeding 450 degrees Celsius—hot enough to melt lead.",
            "According to the text, what did 1962 microwave radiometry reveal about Venus?",
            [
                ("A", "Its cloud tops consist largely of crystallized lead vapors."),
                ("B", "Its surface is vastly hotter than astronomers had previously imagined."),
                ("C", "Cool temperate valleys lie hidden underneath the northern clouds."),
                ("D", "Radio signals cannot penetrate Venus's atmosphere."),
            ],
            "B",
            "Explicit detail: 1962 microwave measurements proved surface heat exceeded 450°C, overturning earlier guesses of cool valleys.",
        ),
        (
            "exp_rw_i1_03", "Easy",
            "Mangrove forests anchor coastal mudflats with tangled aerial roots that slow incoming typhoon storm surges. Yet their underwater root labyrinths also double as calm nursery shelters where juvenile snapper and shrimp escape open-ocean predators.",
            "Which choice best captures the central idea of the passage?",
            [
                ("A", "Mangrove forests primarily supply lumber for typhoon reconstruction."),
                ("B", "Mangroves simultaneously buffer shorelines against storm waves and protect young marine animals."),
                ("C", "Juvenile shrimp migrate to deep pelagic waters before typhoons arrive."),
                ("D", "Ocean predators easily strip away aerial mangrove roots."),
            ],
            "B",
            "Captures both stated ecological functions: shoreline storm buffering and nursery habitat protection.",
        ),
        (
            "exp_rw_i1_04", "Medium",
            "When Japanese potter Soetsu Yanagi championed *mingei* (folk craft) in the 1920s, he broke from museum conventions celebrating rare gilded court vases. Instead, Yanagi argued that everyday rice bowls thrown briskly by anonymous rural artisans possessed unstudied honesty lost in self-conscious luxury art.",
            "Which statement best expresses Yanagi's view of *mingei* pottery?",
            [
                ("A", "Anonymous utility bowls achieve a natural vitality lacking in ornate aristocratic ceramics."),
                ("B", "Only wealthy collectors possess the training required to judge rural craftsmanship."),
                ("C", "Rural potters copied gold-inlaid court motifs directly from Kyoto palaces."),
                ("D", "Twentieth-century museums completely stopped displaying luxury vases after 1920."),
            ],
            "A",
            "Yanagi praised everyday anonymous folk vessels over self-conscious luxury court wares.",
        ),
        (
            "exp_rw_i1_05", "Medium",
            "Unlike steel bridges that rust swiftly along salty fjords, timber arch spans treated with natural pine tar shed freezing spray when covered by protective wooden siding. Several covered timber viaducts built in Norway during the 1870s still carry regional rail freight today.",
            "Based on the text, why have Norway's 1870s timber rail viaducts endured so well?",
            [
                ("A", "Norway's coastal fjords contain minimal airborne saltwater mist."),
                ("B", "Wood siding and pine-tar treatment shielded their timber frames from harsh coastal moisture."),
                ("C", "Steel bridges built before 1900 lacked sufficient load strength for locomotives."),
                ("D", "Regional trains stopped crossing timber bridges cleanly in the twentieth century."),
            ],
            "B",
            "Text directly credits pine-tar treatment plus protective wooden siding for shedding salty spray.",
        ),
        (
            "exp_rw_i1_06", "Medium",
            "In 1903, Annie Jump Cannon revised Harvard's stellar classification scheme into the sequence O, B, A, F, G, K, M based directly on hydrogen absorption lines and surface color temperature. Over four decades, she visually cataloged more than 350,000 stars, establishing standards astrophysicists still use.",
            "What is the main focus of the text?",
            [
                ("A", "The mechanical failure of early photographic glass plates at Harvard Observatory"),
                ("B", "Annie Jump Cannon's enduring reordering and vast cataloging of stellar spectral classes"),
                ("C", "Why modern telescopes only observe blue O-type stars rather than red M-type stars"),
                ("D", "Debates between European astronomers over planetary orbital periods"),
            ],
            "B",
            "Covers Cannon's enduring O–M temperature classification scheme and massive stellar catalog.",
        ),
        (
            "exp_rw_i1_07", "Medium",
            "Urban sociologists often measure neighborhood cohesion using survey responses alone, which can reflect momentary mood rather than lasting mutual aid. Analyzing maintenance logs from shared community tool sheds across twelve districts, Elena Vargas found tool return rates predicted block-level storm-recovery speed far better than attitude polls.",
            "What did Vargas's research demonstrate?",
            [
                ("A", "Districts with frequent storms rarely build shared tool libraries."),
                ("B", "Behavioral records of shared tool returns measured real community resilience more reliably than opinion surveys."),
                ("C", "Opinion surveys are completely useless in every sociological study."),
                ("D", "Hardware store ownership slows neighborhood storm cleanup."),
            ],
            "B",
            "Compares behavioral tool-shed logs directly against attitude polls for predicting recovery speed.",
        ),
        (
            "exp_rw_i1_08", "Hard",
            "Medieval cartographers placing Jerusalem at the center of circular *mappaemundi* were not attempting GPS-style road navigation across Europe. Rather, those parchment wall charts functioned like visual encyclopedias weaving biblical history, classical geography, and moral cosmology onto one surface.",
            "Which choice best characterizes the purpose of *mappaemundi* as described in the text?",
            [
                ("A", "They failed due to medieval sailors' inability to measure northern latitudes."),
                ("B", "They served as symbolic historical and cosmological summaries rather than literal travel guides."),
                ("C", "Cartographers hid coastal trade ports intentionally from rival merchants."),
                ("D", "Parchment maps were discarded quickly once compass navigation began."),
            ],
            "B",
            "Explains they were visual encyclopedias blending history and cosmology rather than road-navigation tools.",
        ),
        (
            "exp_rw_i1_09", "Hard",
            "While lithium-ion cells excel at compact mobile power, their volatile organic electrolytes require thermal monitoring during utility-scale storage surges. Flow batteries pump water-based vanadium solutions through external tanks, trading bulkier footprints for twenty-year cycle life and virtually zero thermal runaway risk.",
            "Which distinction between battery technologies does the text emphasize?",
            [
                ("A", "Flow batteries fit easily inside handheld smartphones thanks to water-based electrolytes."),
                ("B", "Flow batteries sacrifice compactness in exchange for superior durability and fire safety on stationary grids."),
                ("C", "Lithium-ion packs last longer than vanadium flow tanks across twenty-year cycles."),
                ("D", "Both battery chemistries rely on identical volatile organic solvents."),
            ],
            "B",
            "Explicit tradeoff: bulkier footprint vs 20-year durability and safety.",
        ),
        (
            "exp_rw_i1_10", "Hard",
            "Conventional wisdom holds that early domesticators selected wild einkorn wheat solely for plump kernels. Yet archaeological chaff caches show semi-tough stalks that stayed attached during sickle harvesting—a structural trait sparing farmers from gathering fallen seeds off dusty ground—appeared rapidly before grain size changed noticeably.",
            "According to the passage, archaeological chaff caches indicate what about early wheat domestication?",
            [
                ("A", "Large seed kernels evolved centuries before sturdy stalks appeared."),
                ("B", "Harvesting convenience from non-shattering stalks preceded dramatic increases in kernel size."),
                ("C", "Sickle blades were rarely used before Bronze Age metallurgy."),
                ("D", "Early farmers abandoned einkorn wheat due to dusty harvest soil."),
            ],
            "B",
            "Stalk retention traits appeared rapidly before noticeable changes in grain size.",
        ),
        (
            "exp_rw_i1_11", "Hard",
            "Theater historians reading nineteenth-century playbills often overlook stage carpenters' cue books clipped behind prompt scripts. Those ink-smudged notebooks reveal how touring troupes dismantled gaslight footbridges and painted canvas drops in under four hours—proving regional stages rivaled London houses in mechanical agility.",
            "What is the main point of the passage?",
            [
                ("A", "London theaters copied their stage scripts from small provincial companies."),
                ("B", "Overlooked backstage cue notebooks show regional Victorian theaters matched metropolitan technical speed."),
                ("C", "Gaslight footbridges caused frequent fire closures across touring troupes."),
                ("D", "Nineteenth-century playbills always omitted cast biographies."),
            ],
            "B",
            "Centers on cue notebooks proving regional mechanical agility rivaled London houses.",
        ),
    ]

    # I2: Inferences (11 items)
    i2_rows = [
        (
            "exp_rw_i2_01", "Easy",
            "Honeybees perform waggle dances inside dark hives to indicate nectar patches up to several kilometers away. When researchers attached tiny reflective mirrors to shade hive walls so scout bees could no longer feel gravity's downward pull on a vertical comb, dance angles grew scrambled and foragers scattered randomly. Consequently, researchers concluded that ______",
            "Which choice most logically completes the text?",
            [
                ("A", "nectar sweetness alters the acoustic pitch of honeybee wingbeats."),
                ("B", "gravity provides the spatial reference frame scout bees rely on to encode direction accurately."),
                ("C", "bright light kills foraging instincts during afternoon cloud cover."),
                ("D", "honeybees prefer feeding within fifty meters of their hives."),
            ],
            "B",
            "Disrupting vertical gravity sensing scrambled directional dance angles, establishing gravity as the reference frame.",
        ),
        (
            "exp_rw_i2_02", "Easy",
            "Dry-stone terrace walls built along steep Mediterranean hillsides trap mineral soil and slow erosive winter runoff. In valleys where landowners replaced traditional unmortared walls with sealed concrete retaining barriers, winter rains backed up behind impermeable walls and triggered sudden mudslides. This suggests that the effectiveness of dry-stone walls depends partly on ______",
            "Which choice most logically completes the text?",
            [
                ("A", "gaps between loose stones letting excess water filter through while soil remains anchored."),
                ("B", "concrete barriers costing less labor to assemble than quarried limestone."),
                ("C", "winter rainfall falling evenly throughout every mountain month."),
                ("D", "modern machinery compacting terrace fields beneath topsoil."),
            ],
            "A",
            "Impermeable concrete backed water up and caused slides, implying unmortared gaps allow crucial drainage.",
        ),
        (
            "exp_rw_i2_03", "Easy",
            "Botanist Linnea Holm tested germination among tundra poppies across cold alpine ridges. Seeds kept at freezing temperatures all year stayed dormant, whereas seeds chilled for eight weeks and then warmed to 15°C sprouted cleanly within days; seeds warmed to 15°C *without* prior chilling barely germinated at all. Thus, the tundra poppies appear to use prolonged chilling followed by warmth as a safeguard ensuring ______",
            "Which choice most logically completes the text?",
            [
                ("A", "seeds germinate after genuine spring thaw rather than during a brief autumn warm spell."),
                ("B", "polar herbivores avoid chewing dormant alpine capsules."),
                ("C", "poppies bloom solely beneath deep winter snowpack."),
                ("D", "soil microbes digest outer seed coats during summer droughts."),
            ],
            "A",
            "Requiring both chilling and warmth prevents sprouting during deceptive autumn warmth before winter arrives.",
        ),
        (
            "exp_rw_i2_04", "Medium",
            "At archaeological digs near ancient Roman glassworks, chemists measured tiny strontium isotope variations matching sand quarries along the Nile Delta, even inside glassware excavated from northern Gaul. Because finished vessels in Gaul also carried local clay furnace stamps near melted cullet heaps, historians infer that Roman glassmakers in Gaul likely ______",
            "Which choice most logically completes the text?",
            [
                ("A", "shipped bulk raw glass blocks from Egypt to re-melt and blow into local vessels."),
                ("B", "exported French sand back to coastal workshops in Alexandria."),
                ("C", "banned imported glass tableware throughout northern provinces."),
                ("D", "manufactured crystal lenses strictly for military signaling towers."),
            ],
            "A",
            "Egyptian sand isotopes + local Gallic furnace stamps + cullet heaps point directly to importing raw Egyptian glass to shape locally.",
        ),
        (
            "exp_rw_i2_05", "Medium",
            "Octopuses edit unusually large portions of their RNA messages in neural tissues compared with mammals, allowing flexible protein tuning as water temperatures swing. However, because rampant RNA recoding restricts the rate at which helpful DNA mutations accumulate over generations, marine geneticists suggest that cephalopods gained short-term neural adaptability at the evolutionary cost of ______",
            "Which choice most logically completes the text?",
            [
                ("A", "slower long-term DNA genome evolution across deep geological time."),
                ("B", "complete inability to sense sudden coastal cold currents."),
                ("C", "losing camouflage chromatophore cells in shallow reefs."),
                ("D", "rapid DNA mutation rates exceeding vertebrate mammals."),
            ],
            "A",
            "Following the passage strictly, restricting the accumulation of helpful DNA mutations directly translates to slower long-term DNA genome evolution.",
        ),
        (
            "exp_rw_i2_06", "Medium",
            "Many songbirds sing quieter, higher-pitched dawn phrases along noisy city boulevards than forest birds of the exact same species do. Yet when urban nestlings were hand-raised inside soundproof aviaries alongside recorded forest tutors, those birds sang low-pitched forest songs cleanly as adults. This finding implies that the higher-pitched urban song is primarily ______",
            "Which choice most logically completes the text?",
            [
                ("A", "a flexible learned acoustic response to traffic noise rather than a fixed genetic shift."),
                ("B", "a permanent genetic mutation separating city and rural bird subspecies."),
                ("C", "caused by urban diets lacking forest beetle proteins."),
                ("D", "inaudible to adult female songbirds near busy highways."),
            ],
            "A",
            "Urban chicks adopting low-pitched forest songs in quiet aviaries proves the difference is learned/plastic rather than permanently genetic.",
        ),
        (
            "exp_rw_i2_07", "Medium",
            "Electric grid operators traditionally reserve idle natural-gas peaker plants to absorb brief late-afternoon spikes when office AC loads peak. In regions adding large grid batteries paired with time-of-use utility billing, households shifted dishwasher runs past midnight and batteries discharged during dusk. Consequently, utilities observed that peak peaker-plant activation dropped far below forecasts built solely on total battery gigawatt capacity—suggesting that ______",
            "Which choice most logically completes the text?",
            [
                ("A", "consumer pricing incentives reinforced physical battery storage to smooth peak demand further."),
                ("B", "household appliances consume more total energy after midnight than at noon."),
                ("C", "grid batteries degrade twice as quickly when charged with natural gas."),
                ("D", "late-afternoon cooling loads disappeared permanently once smart meters launched."),
            ],
            "A",
            "Peaker use fell even further than battery capacity alone predicted because time-of-use pricing shifted demand simultaneously.",
        ),
        (
            "exp_rw_i2_08", "Hard",
            "Museum textile curators noticed that eighteenth-century silk brocades dyed with weld (yellow) and madder (red) remained crisp under glass galleries, whereas weighted black silks treated with iron-tannin salts became brittle and tore along folds even inside dark climate-controlled storage. Therefore, museum conservation teams concluded that the deterioration of weighted black silks stems primarily from ______",
            "Which choice most logically completes the text?",
            [
                ("A", "internal chemical breakdown catalyzed by the iron-tannin dye treatment rather than gallery light exposure."),
                ("B", "visitors brushing against velvet ropes near unglazed display frames."),
                ("C", "inferior silk cocoons spun by eighteenth-century European worms."),
                ("D", "excessive humidity inside illuminated glass exhibition cases."),
            ],
            "A",
            "Degrading even in dark climate-controlled vaults rules out gallery light/humidity and isolates the iron-tannin chemistry.",
        ),
        (
            "exp_rw_i2_09", "Hard",
            "In 1995, wolves were reintroduced to Yellowstone's northern range, shrinking overpopulated elk herds and pushing remaining elk away from steep narrow riverbanks where ambush risk was high. Within a decade, streamside willows—previously browsed down to ankle height each winter—shot upward to shade clear riffles used by cold-water trout. Ecologists therefore point to Yellowstone as classic proof that ______",
            "Which choice most logically completes the text?",
            [
                ("A", "apex predators can reshape vegetation and physical stream conditions across multiple trophic levels."),
                ("B", "wolves hunt stream trout directly whenever winter snow slows elk herds."),
                ("C", "riverbank willows require regular winter pruning by elk to survive."),
                ("D", "removing grazing herds always lowers fish diversity in rocky rivers."),
            ],
            "A",
            "Demonstrates a classic multi-level trophic cascade linking wolves -> elk behavior -> willow growth -> stream shade/trout.",
        ),
        (
            "exp_rw_i2_10", "Hard",
            "Historian Tomas Vega studied patent filings across nineteen European cities between 1870 and 1910. He noted that independent machine-shop tinkers filed fewer patents once massive corporate labs opened—yet regional patents for specialized precision tools actually surged whenever corporate factories settled nearby and contracted out parts. Vega argues that large factories did not simply crowd out small innovators; rather, ______",
            "Which choice most logically completes the text?",
            [
                ("A", "industrial supply chains created specialized niches that spurred targeted small-shop invention."),
                ("B", "patent examiners lowered filing fees exclusively for regional machine shops."),
                ("C", "corporate labs relied purely on nineteenth-century agricultural crafts."),
                ("D", "independent inventors completely stopped licensing mechanical designs after 1900."),
            ],
            "A",
            "Directly supported by contracted part-making stimulating specialized precision-tool patents nearby.",
        ),
        (
            "exp_rw_i2_11", "Hard",
            "Oceanographers deploying autonomous drifter floats across the Southern Ocean found winter carbon uptake readings noticeably weaker when ships returned with satellite updates than computer models built purely on sunny summer ship cruises had predicted. Because storm-tossed winter waves stir deep CO2-rich water upward toward the surface, climatologists concluded that models tuned solely to calm summer measurements likely ______",
            "Which choice most logically completes the text?",
            [
                ("A", "overestimate how much net atmospheric carbon the Southern Ocean sequesters over a full year."),
                ("B", "underestimate winter sea-ice thickness near Antarctic research stations."),
                ("C", "assume summer winds mix deeper ocean layers than fierce winter gales do."),
                ("D", "rely on autonomous floats that malfunction permanently above freezing temperatures."),
            ],
            "A",
            "Calm-summer-only tuning missed winter deep-water outgassing, overestimating annual net uptake.",
        ),
    ]

    # I3: Command of Evidence: Textual (11 items)
    i3_rows = [
        (
            "exp_rw_i3_01", "Easy",
            "Urban planners claim that converting crowded two-lane downtown avenues into shaded pedestrian-only plazas lifts sales for adjacent family restaurants rather than hurting foot traffic.",
            "Which finding, if true, would most directly **support** the urban planners' claim?",
            [
                ("A", "Monthly tax receipts at restaurants bordering a newly car-free plaza rose 24% compared with identical months before pedestrianization."),
                ("B", "Drivers reported taking three extra minutes to loop around the downtown bypass on weekdays."),
                ("C", "Cities across coastal provinces planted native elm trees along residential cul-de-sacs."),
                ("D", "Delivery trucks were restricted to unloading crates between 6:00 a.m. and 9:00 a.m."),
            ],
            "A",
            "Direct revenue increase (+24%) on a converted plaza supports the claim that car-free plazas lift nearby restaurant sales.",
        ),
        (
            "exp_rw_i3_02", "Easy",
            "Musicologists have long argued that acoustic violins carved in Cremona around 1715 project clearer high overtones than modern workshop instruments due solely to aged Alpine spruce varnish.",
            "Which finding, if true, would most directly **weaken** this hypothesis?",
            [
                ("A", "Experienced concert soloists in a double-blind stage test rated brand-new modern spruce violins equal or superior in overtone projection to 1715 Cremona instruments."),
                ("B", "Chemists identified microscopic mineral salts inside varnishes scraped from broken Cremona scrolls."),
                ("C", "Several eighteenth-century Cremona workshops trained dozens of Italian apprentices."),
                ("D", "High humidity softens unvarnished cello bridges during summer outdoor concerts."),
            ],
            "A",
            "Blind tests showing new instruments match or beat Cremona violins undercuts the claim that Cremona's antique varnish gives unique projection.",
        ),
        (
            "exp_rw_i3_03", "Easy",
            "Marine biologists hypothesize that humpback whales travel along straight seasonal routes between breeding lagoons and polar feeding grounds by reading Earth's geomagnetic field lines.",
            "Which observation, if true, would most strongly **support** the researchers' hypothesis?",
            [
                ("A", "Satellite-tagged whales adjusted their swim headings consistently wherever local undersea volcanic ridges distorted magnetic field anomalies while sun and wave angles stayed flat."),
                ("B", "Pod mothers teach young calves coastal bay landmarks along shallow Alaskan coastlines."),
                ("C", "Krill swarms dense enough to sustain whales bloom mainly during polar summer daylight."),
                ("D", "Migrating whales surface roughly every twelve minutes to breathe cleanly."),
            ],
            "A",
            "Whales altering headings specifically around geomagnetic distortions while other cues remain constant directly tests and supports magnetic navigation.",
        ),
        (
            "exp_rw_i3_04", "Medium",
            "Educational psychologists assert that spacing four short math practice sets across two weeks improves delayed problem-solving transfer substantially more than cramming all four sets into one marathon evening, even when total minutes studied match.",
            "Which finding would most directly **support** this assertion?",
            [
                ("A", "On a surprise unannounced test three weeks later, students who spread four sets across fourteen days outscored matched peers who finished four sets in one night by 22 percentage points."),
                ("B", "Students in the cramming group reported feeling confident immediately upon closing their notebooks."),
                ("C", "Shorter homework worksheets contained larger font sizes and clearer diagrams."),
                ("D", "Top-scoring students spent two extra hours hiring private weekend tutors."),
            ],
            "A",
            "Equal study volume with spaced vs massed schedule producing a +22 point delayed advantage directly validates the spacing claim.",
        ),
        (
            "exp_rw_i3_05", "Medium",
            "Geologists once assumed that colossal river deltas grow mostly during steady calm summer sediment deposition rather than rare extreme floods.",
            "Which finding would most strongly **challenge** that long-standing assumption?",
            [
                ("A", "Sediment cores from three major Asian deltas reveal more than 75 percent of stacked sand layers formed during brief multi-century typhoon floods lasting days rather than normal summers."),
                ("B", "Quiet summer rivers carry fine dissolved nutrients toward coastal oyster beds."),
                ("C", "Upstream reservoirs lower winter stream flow speed near hydroelectric turbines."),
                ("D", "Coastal marsh grasses stabilize muddy delta islands against mild waves."),
            ],
            "A",
            "Direct stratigraphic evidence that 75%+ of delta build-up occurred during extreme brief floods challenges the calm-summer model.",
        ),
        (
            "exp_rw_i3_06", "Medium",
            "In Herman Melville's novel *Moby-Dick*, Ishmael remarks that though he ships aboard a whaler partly out of restlessness, sea voyages restore his steadiness of spirit whenever terrestrial gloom settles over his mind.",
            "Which quotation from a comparable literary meditation best parallels Ishmael's stated reason for going to sea?",
            [
                ("A", "\"Whenever damp drizzle dims city lamps and my thoughts grow heavy indoors, stepping onto open salt decks clears the fog cleanly from my blood.\""),
                ("B", "\"Hard oak planks groan steadily beneath heavy oil casks every long watch from midnight until dawn.\""),
                ("C", "\"Veteran captains tally whale-oil barrels calmly once icy autumn gales sweep past the Nantucket pier.\""),
                ("D", "\"Sharp salt winds blister ungloved hands along frozen rigging throughout fierce January squalls.\""),
            ],
            "A",
            "Captures both elements directly: terrestrial gloom driving the speaker out to open ocean decks to restore mental clarity.",
        ),
        (
            "exp_rw_i3_07", "Medium",
            "Economic historians propose that nineteenth-century textile towns with access to cheap coal-fired steam engines expanded output faster after 1850 than water-mill towns constrained by frozen winter rivers.",
            "Which evidence would most effectively **support** the historians' proposal?",
            [
                ("A", "Factory ledgers from 1850–1880 show steam-powered mills running uninterrupted across freezing January stretches doubled annual loom yardage compared with adjacent water-powered mills idling during river freezes."),
                ("B", "Railroad tariffs lowered shipping costs on raw cotton bales reaching inland depots."),
                ("C", "Steam engineers required advanced boiler safety apprenticeships before earning licenses."),
                ("D", "Water wheels dated back centuries to rustic flour mills throughout mountain valleys."),
            ],
            "A",
            "Shows year-round coal-steam output doubling relative to ice-halted water mills after 1850.",
        ),
        (
            "exp_rw_i3_08", "Hard",
            "Microbiologists suggest that deep underground microbes survive millennia without sunlight by oxidizing hydrogen gas released when radioactive minerals slowly split trapped pore water inside ancient granite cracks.",
            "Which observation would most strongly **corroborate** this metabolic hypothesis?",
            [
                ("A", "Closed granite fracture water samples two kilometers underground show live microbe density tracking directly with dissolved radiolytic hydrogen rates while photosynthetic carbon traces remain zero."),
                ("B", "Surface forest streams host dense mats of green algae under sunny summer canopies."),
                ("C", "Deep mining shafts pump warm geothermal steam toward commercial turbine generators."),
                ("D", "Granite quarry blocks resist acid rain far longer than limestone monuments."),
            ],
            "A",
            "Direct link between subsurface microbial density and radiolytic H2 rates with zero sunlight carbon isolates and confirms the hypothesis.",
        ),
        (
            "exp_rw_i3_09", "Hard",
            "Literary scholar David Park contends that early detective short stories gained suspense not from hiding physical clues completely from readers, but from embedding decisive facts inside casual, seemingly decorative household dialogue.",
            "Which finding across early detective fiction best supports Park's contention?",
            [
                ("A", "In foundational stories by Poe and Doyle, the critical time inconsistency solving each mystery appears openly inside polite parlor banter well before the detective's final speech."),
                ("B", "Victorian magazines serialized cliffhanger chapters across twelve monthly issues to maintain paid subscribers."),
                ("C", "Print editors tightened column margins to fit longer courtroom verdicts onto broadsheet pages."),
                ("D", "Modern screen adaptations frequently trim slow parlor scenes in favor of street chases."),
            ],
            "A",
            "Shows key clues hidden in plain sight inside casual parlor dialogue rather than withheld entirely.",
        ),
        (
            "exp_rw_i3_10", "Hard",
            "Archaeologists previously thought prehistoric Polynesian canoe navigators drifted east across the Pacific mainly by chance currents whenever storms blew fishermen off course. Navigator Nainoa Thompson and wind-simulation scientists argue instead that double-hulled voyaging canoes launched deliberately into rare seasonal wind reversals so failed scouts could catch steady trade winds safely back home.",
            "Which finding would most directly **support** Thompson and the wind-simulation scientists' argument?",
            [
                ("A", "Meteorological reconstructions confirm crews sailing east during brief El Niño westerly wind windows had guaranteed brisk easterly tailwinds back to their home archipelagos if islands failed to appear."),
                ("B", "Driftwood trunks washed eastward across ocean gyres carry small barnacles over several months."),
                ("C", "Double-hulled vessels carry twice as many ceramic water jars as coastal outrigger canoes."),
                ("D", "Contemporary island weavers braid pandanus sails using traditional geometric borders."),
            ],
            "A",
            "Confirms wind-reversal launch timing provided a safe tailwind return guarantee—supporting deliberate planned exploration over accidental drift.",
        ),
        (
            "exp_rw_i3_11", "Hard",
            "Chemist Priya Nair claims that biodegradable food-wrap films blended from shrimp-shell chitosan and citrus pectin block oxygen permeation nearly as effectively as petroleum plastic—meaning fruit wrapped in the film stays firm longer without plastic waste.",
            "Which experimental outcome would most directly **weaken** Nair's claim?",
            [
                ("A", "Sliced strawberries sealed inside chitosan-pectin wrap browned and softened just as rapidly as uncovered air-exposed berries while petroleum-wrapped berries stayed fresh for six extra days."),
                ("B", "Commercial crab-processing plants generate millions of tons of shell waste each autumn."),
                ("C", "Pure citrus pectin dissolves smoothly when heated in neutral kitchen water."),
                ("D", "Consumer surveys show shoppers prefer transparent wrapping over opaque cardboard."),
            ],
            "A",
            "Directly falsifies the real-world preservation claim against petroleum plastic and exposed controls.",
        ),
    ]

    # I4: Command of Evidence: Quantitative (11 items with crisp data tables!)
    i4_rows = [
        (
            "exp_rw_i4_01", "Easy",
            "Environmental monitors tracked wetland nesting bird pairs before and after clearing invasive reed thickets across four ponds:\n\n| Pond | 2020 Pairs (Pre-Clearing) | 2023 Pairs (Post-Clearing) |\n| :--- | :---: | :---: |\n| Willow Pond | 14 | 31 |\n| Heron Marsh | 22 | 48 |\n| Cedar Basin | 9 | 21 |\n| Alder Flats | 18 | 39 |\n\nA conservation volunteer claims that clearing invasive reeds consistently more than doubled nesting bird populations across every monitored pond.",
            "Which choice uses data from the table to **most accurately** evaluate the volunteer's claim?",
            [
                ("A", "Every single pond showed higher pair counts in 2023 than in 2020, and all four ponds at least doubled: Willow grew from 14 to 31, Heron from 22 to 48, Cedar from 9 to 21, and Alder from 18 to 39."),
                ("B", "Only Willow Pond and Heron Marsh increased because Alder Flats stayed flat at 18 pairs."),
                ("C", "Heron Marsh declined slightly while Cedar Basin dropped from 21 to 9 pairs."),
                ("D", "Total nesting pairs stayed nearly identical across both years because reeds shaded out insects."),
            ],
            "A",
            "Check each row: 31 > 2*14 (28), 48 > 2*22 (44), 21 > 2*9 (18), and 39 > 2*18 (36). Every single pond truly more than doubled.",
        ),
        (
            "exp_rw_i4_02", "Easy",
            "A coffee roaster compared extraction yield (%) across brew temperatures using an identical Ethiopian bean roast:\n\n| Brew Temp (°C) | Light Extraction (%) | Acidic Clarity Score (1-10) | Bitterness Rating (1-10) |\n| :---: | :---: | :---: | :---: |\n| 86 | 17.2 | 6.4 | 1.8 |\n| 90 | 19.6 | 8.5 | 2.4 |\n| 94 | 21.4 | 8.2 | 4.6 |\n| 98 | 22.8 | 6.1 | 7.9 |\n\nThe head barista claims higher temperatures boost extraction steadily, yet pushes bitterness up steeply beyond 90°C.",
            "Which statement best uses values from the table to support the barista's claim?",
            [
                ("A", "Extraction climbed monotonically from 17.2% at 86°C to 22.8% at 98°C, whereas bitterness jumped sharply from 2.4 at 90°C to 7.9 at 98°C."),
                ("B", "Acidic clarity peaked at 98°C alongside the lowest bitterness score in the study."),
                ("C", "Extraction fell sharply from 21.4% to 19.6% when water heated above 90°C."),
                ("D", "Bitterness fell steadily from 7.9 to 1.8 as temperature climbed toward boiling."),
            ],
            "A",
            "Every figure matches the table strictly (17.2 -> 22.8% extraction, and bitterness jumping 2.4 -> 4.6 -> 7.9 above 90°C).",
        ),
        (
            "exp_rw_i4_03", "Easy",
            "City transit analysts measured weekly rider volume (in thousands) along four commuter lines before and after implementing 6-minute bus headways:\n\n| Corridor | Before Headway Fix | 3 Months After | 12 Months After |\n| :--- | :---: | :---: | :---: |\n| Blue Line | 42 | 56 | 71 |\n| Green Line | 35 | 44 | 53 |\n| Red Line | 60 | 74 | 92 |\n| Gold Line | 28 | 31 | 30 |\n\nA city councilor argues that 6-minute headways sustained steady ridership growth through Month 12 across all four corridors.",
            "Which choice uses data from the table to **weakens/qualifies** the councilor's universal claim?",
            [
                ("A", "Although Blue, Green, and Red Lines climbed steadily through 12 months, Gold Line dipped slightly from 31,000 at 3 months to 30,000 at 12 months."),
                ("B", "Blue Line carried fewer riders at 12 months than Gold Line carried before the change."),
                ("C", "Red Line fell from 92,000 down to 60,000 after buses sped up."),
                ("D", "All four routes finished below their pre-change baseline by Month 12."),
            ],
            "A",
            "Gold Line drops from 31k to 30k between Months 3 and 12, directly qualifying 'sustained growth across all four corridors.'",
        ),
        (
            "exp_rw_i4_04", "Medium",
            "Agronomists measured average wheat yield (tons/hectare) across irrigated vs rain-fed plots under three nitrogen rates:\n\n| Nitrogen Added (kg/ha) | Rain-Fed Plot Yield | Irrigated Plot Yield |\n| :---: | :---: | :---: |\n| 0 | 2.1 | 3.0 |\n| 60 | 2.9 | 4.8 |\n| 120 | 3.0 | 6.2 |\n\nAn agricultural adviser argues that heavy fertilizer boosts wheat yield sharply only when adequate water is present.",
            "Which comparison from the table best illustrates the adviser's point?",
            [
                ("A", "Raising nitrogen from 60 to 120 kg/ha lifted irrigated yield substantially from 4.8 to 6.2 tons/ha, while rain-fed yield barely shifted from 2.9 to 3.0 tons/ha."),
                ("B", "With zero nitrogen added, rain-fed plots produced 3.0 tons/ha compared with 2.1 on irrigated fields."),
                ("C", "Rain-fed fields outyielded irrigated fields at every nitrogen dosage tested."),
                ("D", "Both rain-fed and irrigated yields dropped sharply once fertilizer passed 60 kg/ha."),
            ],
            "A",
            "Compares 60 -> 120 kg/ha cleanly: +1.4 tons/ha irrigated vs +0.1 tons/ha rain-fed.",
        ),
        (
            "exp_rw_i4_05", "Medium",
            "Astronomers tabulated the orbital periods and equilibrium temperatures of four newly confirmed exoplanets:\n\n| Planet | Host Star Type | Orbit Period (days) | Est. Surface Temp (K) |\n| :--- | :---: | :---: | :---: |\n| Kepler-A | G-dwarf | 112 | 310 |\n| K2-B | M-dwarf | 14 | 295 |\n| TOI-C | M-dwarf | 9 | 380 |\n| Ross-D | K-dwarf | 45 | 335 |\n\nTo explain why a planet with a tiny 14-day orbit stays cooler than Kepler-A's 112-day orbit, a student notes star brightness differences.",
            "Which data pairing from the table supports the student's observation that cool dim host stars permit warm habitats at remarkably tight orbits?",
            [
                ("A", "K2-B orbits an M-dwarf in just 14 days yet maintains an estimated 295 K, slightly cooler than Kepler-A's 310 K across a 112-day orbit around a brighter G-dwarf."),
                ("B", "TOI-C orbits a G-dwarf in 112 days at 380 K, proving hotter stars host cooler close-in worlds."),
                ("C", "Ross-D is cooler than K2-B despite having a 45-day period."),
                ("D", "M-dwarf planets all stay strictly frozen below 200 K regardless of orbit."),
            ],
            "A",
            "Matches K2-B (M-dwarf, 14d, 295K) vs Kepler-A (G-dwarf, 112d, 310K) accurately.",
        ),
        (
            "exp_rw_i4_06", "Medium",
            "Hospital safety engineers logged daily hand-hygiene compliance (%) alongside hospital-acquired infection rates across three wings:\n\n| Wing | Hygiene Compliance (%) | Infection Cases / 1,000 Patient-Days |\n| :--- | :---: | :---: |\n| Pediatrics | 91% | 1.8 |\n| Orthopedics | 84% | 3.4 |\n| Cardiology | 76% | 5.9 |\n\nAn administrator writes: 'Across our three monitored wings, higher staff hand-hygiene compliance corresponds inversely with hospital infection rates—specifically, ______'",
            "Which completion cites the table accurately to finish the sentence?",
            [
                ("A", "Pediatrics achieved 91% compliance and recorded just 1.8 cases per 1,000 patient-days, whereas Cardiology logged 76% compliance and 5.9 cases."),
                ("B", "Cardiology led all wings at 91% compliance while recording the lowest infection rate at 1.8."),
                ("C", "Orthopedics dropped to zero infections once compliance exceeded 80%."),
                ("D", "All three wings experienced identical infection incidence regardless of hygiene scores."),
            ],
            "A",
            "Accurately pairs both extreme rows (Pediatrics 91%/1.8 vs Cardiology 76%/5.9) without swapping figures.",
        ),
        (
            "exp_rw_i4_07", "Medium",
            "Materials testers recorded tensile strength (MPa) and moisture swelling (%) for four recycled-wood composite panels:\n\n| Panel Blend | Tensile Strength (MPa) | 24h Swelling (%) |\n| :--- | :---: | :---: |\n| Untreated Pine | 28 | 14.5 |\n| Steamed Oak | 39 | 8.2 |\n| Wax-Sealed Pine | 36 | 2.1 |\n| Resin-Cured Maple | 47 | 3.9 |\n\nFurniture builders seeking **both** strength above 35 MPa and minimal water swelling below 3% can use the table to rule out multiple blends.",
            "Which panel alone meets **both** requirements simultaneously?",
            [
                ("A", "Wax-Sealed Pine, which combines 36 MPa strength with 2.1% 24-hour swelling."),
                ("B", "Resin-Cured Maple, which delivers 47 MPa strength and 1.9% swelling."),
                ("C", "Steamed Oak, which hits 39 MPa strength and 2.8% swelling."),
                ("D", "Untreated Pine, which meets the 2.1% swelling threshold cleanly."),
            ],
            "A",
            "Check both cutoffs (>35 MPa and <3% swelling): Resin-Cured Maple fails swelling (3.9% > 3%); Steamed Oak fails swelling (8.2% > 3%); Untreated Pine fails both; ONLY Wax-Sealed Pine (36 MPa, 2.1%) satisfies both!",
        ),
        (
            "exp_rw_i4_08", "Hard",
            "Psycholinguists tracked median reaction times (milliseconds) when bilingual participants read color words printed in matching or clashing ink colors across two trials:\n\n| Trial Condition | Native Language (ms) | Second Language (ms) |\n| :--- | :---: | :---: |\n| Matching Ink (Easy) | 540 | 575 |\n| Clashing Ink (Hard) | 710 | 690 |\n\nInspecting the interference shift (Clashing minus Matching), native-language reading slowed by 170 ms whereas second-language reading slowed by 115 ms.",
            "Which conclusion is directly supported by the data in the table?",
            [
                ("A", "Bilingual readers experienced smaller clashing-ink Stroop interference (115 ms jump) in their second language than in their native language (170 ms jump), even though baseline matching speed was slightly slower in the second language."),
                ("B", "Participants responded faster overall on matching ink in their second language than in their native tongue."),
                ("C", "Clashing ink had zero measurable effect on reading reaction time in either language."),
                ("D", "Native reading became faster when word meanings clashed directly with printed ink color."),
            ],
            "A",
            "Matches every detail: 575 > 540 baseline, yet 710 - 540 = 170 ms vs 690 - 575 = 115 ms interference.",
        ),
        (
            "exp_rw_i4_09", "Hard",
            "Geographers compared solar-panel power output (kWh/m²/yr) against rooftop dust accumulation across four arid cities with different annual rain days:\n\n| City | Annual Rain Days | Unwashed Output | Biweekly-Rinsed Output |\n| :--- | :---: | :---: | :---: |\n| Mesa Vista | 42 | 1,920 | 1,970 |\n| Dry Gulch | 6 | 1,540 | 2,120 |\n| Sun Ridge | 14 | 1,810 | 2,060 |\n| Alkali Flat | 9 | 1,620 | 2,090 |\n\nA plant manager claims biweekly washing delivers its largest relative output rescue in hyper-arid cities experiencing under 10 rainy days per year.",
            "Which data point best supports the manager's claim?",
            [
                ("A", "Dry Gulch (6 rain days) jumped by 580 kWh/m²/yr when rinsed, and Alkali Flat (9 rain days) gained 470, whereas wetter Mesa Vista (42 rain days) gained only 50."),
                ("B", "Mesa Vista generated higher unwashed output than any city produced even after biweekly rinsing."),
                ("C", "Sun Ridge produced less power after rinsing than Dry Gulch generated unwashed."),
                ("D", "Rainy days lowered biweekly-rinsed panel efficiency uniformly below 1,600 kWh."),
            ],
            "A",
            "Check exact differences: Dry Gulch +580, Alkali Flat +470 vs Sun Ridge +250 and Mesa Vista +50!",
        ),
        (
            "exp_rw_i4_10", "Hard",
            "Marine economists tabulated lobster catch values per trap haul before and after setting an upper size limit sparing oversized breeding females:\n\n| Harvest Season | Rule | Catch Value / Trap (USD) | Juvenile Count / Trap |\n| :--- | :--- | :---: | :---: |\n| Year 0 (Baseline) | No upper limit | 42 | 11 |\n| Year 2 (Post-Cap) | Protect breeders >127mm | 39 | 19 |\n| Year 4 (Post-Cap) | Protect breeders >127mm | 54 | 31 |\n\nCritics initially warned the cap would depress trap revenue permanently without replenishing young stock.",
            "Which choice best uses data from the table to refute the critics' warning?",
            [
                ("A", "After dipping briefly from \\$42 to \\$39 in Year 2, catch value rebounded to \\$54 per trap by Year 4 alongside nearly tripled juvenile counts (31 vs 11)."),
                ("B", "Revenue climbed immediately to \\$54 in Year 2 before settling back down to \\$39 by Year 4."),
                ("C", "Juvenile counts remained stagnant at 11 per trap even four years after enacting the cap."),
                ("D", "Baseline revenue without caps exceeded Year 4 revenue across every coastal cove."),
            ],
            "A",
            "Accurately contrasts the temporary Year 2 dip (\\$39) against the Year 4 rebound (\\$54) and juvenile surge (11 -> 31).",
        ),
    ]
    i4_rows.append(
        (
            "exp_rw_i4_11", "Hard",
            "Software reliability engineers logged bug-fix turnaround (median hours) across two code-review protocols sorted by pull-request size:\n\n| PR Change Size | Async Text Review Only (hrs) | Live 10-Min Walkthrough + Text (hrs) |\n| :--- | :---: | :---: |\n| Small (<50 lines) | 4.2 | 5.1 |\n| Medium (50–250 lines) | 18.4 | 7.6 |\n| Large (>250 lines) | 52.0 | 14.3 |\n\nA tech lead recommends reserving live walkthroughs specifically for medium and large patches rather than forcing live calls on tiny fixes.",
            "Which pattern in the table most directly supports the tech lead's selective policy?",
            [
                ("A", "For small (<50-line) patches, live walkthroughs actually slowed turnaround slightly (5.1 vs 4.2 hrs), whereas on medium and large patches they slashed resolution time by more than half."),
                ("B", "Async text review resolved large (>250-line) patches in 14.3 hours, beating live walkthroughs cleanly."),
                ("C", "Live walkthroughs slowed medium patches to 18.4 hours compared with 7.6 hours for text."),
                ("D", "Small fixes took longer than large fixes under both review protocols."),
            ],
            "A",
            "Accurately captures the crossover: 4.2 < 5.1 on small fixes (so async wins tiny patches), while live walkthroughs crush medium (7.6 vs 18.4) and large (14.3 vs 52.0).",
        )
    )

    return [
        *_pack_rows("I1", i1_rows),
        *_pack_rows("I2", i2_rows),
        *_pack_rows("I3", i3_rows),
        *_pack_rows("I4", i4_rows),
    ]


def _build_craft_structure() -> list[dict[str, Any]]:
    # C1: Words in Context (12 items)
    c1_rows = [
        (
            "exp_rw_c1_01", "Easy",
            "Though the harbor breakwater looks fragile from shoreline cliffs, engineers note its interlocking granite blocks remain remarkably ______, absorbing decades of winter gale pounding without shifting an inch.",
            "Which choice completes the text with the most logical and precise word or phrase?",
            [("A", "resilient"), ("B", "brittle"), ("C", "transparent"), ("D", "arbitrary")],
            "A",
            "'Though ... looks fragile ... without shifting an inch' cues toughness/durability: 'resilient'.",
        ),
        (
            "exp_rw_c1_02", "Easy",
            "Biographers of naturalist Maria Sibylla Merian remark that she avoided writing ______ travel accounts; instead of exaggerating island dangers for dramatic effect, her 1705 Suriname volume recorded plant-insect cycles with crisp precision.",
            "Which choice completes the text with the most logical and precise word?",
            [("A", "sensational"), ("B", "methodical"), ("C", "concise"), ("D", "mundane")],
            "A",
            "Directly contrasted against precision and paired with 'exaggerating island dangers for dramatic effect': 'sensational'.",
        ),
        (
            "exp_rw_c1_03", "Easy",
            "Rather than imposing a ______ dress code that prescribed identical aprons across every shop, the nineteenth-century weavers' guild permitted broad regional variation in colors and hems.",
            "Which choice completes the text with the most logical and precise word?",
            [("A", "rigid"), ("B", "generous"), ("C", "festive"), ("D", "casual")],
            "A",
            "Prescribing identical aprons contrasts with 'broad regional variation': 'rigid'.",
        ),
        (
            "exp_rw_c1_04", "Easy",
            "Before radio weather buoys operated offshore, small fishing fleets relied on barometers to ______ approaching squalls hours before dark storm clouds appeared on the horizon.",
            "Which choice completes the text with the most logical and precise word?",
            [("A", "anticipate"), ("B", "imitate"), ("C", "prevent"), ("D", "dismiss")],
            "A",
            "Detecting squalls hours *before* clouds appear means to foresee or 'anticipate' them.",
        ),
        (
            "exp_rw_c1_05", "Medium",
            "Early commentators dismissed Margaret Cavendish's 1666 philosophical essays as erratic, yet contemporary scholars emphasize the ______ coherence beneath her unconventional literary dialogues.",
            "Which choice completes the text with the most logical and precise word?",
            [("A", "underlying"), ("B", "superficial"), ("C", "sporadic"), ("D", "obsolete")],
            "A",
            "'dismissed ... as erratic, yet ... beneath her unconventional dialogues' points directly to 'underlying'.",
        ),
        (
            "exp_rw_c1_06", "Medium",
            "While early fossil casts hinted that feathered dinosaurs glided passively between tall conifers, well-preserved Liaoning stone slabs later ______ that portrait by revealing asymmetrical flight feathers built for powered lift.",
            "Which choice completes the text with the most logical and precise word?",
            [("A", "refined"), ("B", "erased"), ("C", "halted"), ("D", "concealed")],
            "A",
            "Adding precise new structural details sharpens or 'refined' the initial sketch without claiming total erasure of feather function.",
        ),
        (
            "exp_rw_c1_07", "Medium",
            "To prevent rare illuminated manuscripts from fading under intense museum spotlights, curators limit gallery display to brief three-month rotations before returning volumes to ______ storage vaults.",
            "Which choice completes the text with the most logical and precise word?",
            [("A", "lightless"), ("B", "ornate"), ("C", "chaotic"), ("D", "public")],
            "A",
            "Opposed to 'intense museum spotlights' to stop light fading: 'lightless'.",
        ),
        (
            "exp_rw_c1_08", "Medium",
            "Negotiators praised mediator Helen Ortiz for keeping late-night contract talks ______ even when factory closures and wage cuts seemed certain to spark bitter deadlock.",
            "Which choice completes the text with the most logical and precise word?",
            [("A", "amicable"), ("B", "hostile"), ("C", "unpredictable"), ("D", "secretive")],
            "A",
            "'even when ... certain to spark bitter deadlock' sets up a direct contrast calling for cordial/peaceful: 'amicable'.",
        ),
        (
            "exp_rw_c1_09", "Hard",
            "Astronomers found the dwarf planet's uneven methane ice sheen puzzling until spectroscopy showed bright frosty streaks ______ the darker hydrocarbon plains along steep equatorial craters.",
            "Which choice completes the text with the most logical and precise word?",
            [("A", "punctuating"), ("B", "concealing"), ("C", "dissolving"), ("D", "uniformly")],
            "A",
            "Notice grammar + sense: bright streaks set contrastingly across dark plains -> 'punctuating' ('uniformly' is an adverb anyway!).",
        ),
        (
            "exp_rw_c1_10", "Hard",
            "Though the composer's symphonic suites sound effortless in concert halls, her margin sketches expose a ______ creative process marked by months of scrapped fugue drafts and crossed-out rhythms.",
            "Which choice completes the text with the most logical and precise word?",
            [("A", "laborious"), ("B", "spontaneous"), ("C", "perfunctory"), ("D", "lucrative")],
            "A",
            "Contrasts 'sound effortless' against 'months of scrapped fugue drafts': arduous/painstaking -> 'laborious'.",
        ),
        (
            "exp_rw_c1_11", "Hard",
            "Policy analysts caution against treating a single city's bike-lane boom as ______ proof of national commuting shifts, noting local topography and winter snowfall differ dramatically from region to region.",
            "Which choice completes the text with the most logical and precise word?",
            [("A", "conclusive"), ("B", "marginal"), ("C", "incidental"), ("D", "fragile")],
            "A",
            "Because local climate/hills vary, one city cannot provide decisive or 'conclusive' nationwide proof.",
        ),
        (
            "exp_rw_c1_12", "Hard",
            "Rather than offering a dry chronological catalog of brick kilns, architectural critic James Baldwin Brooks weaves oral histories and brickmakers' songs to ______ the forgotten craftspeople behind nineteenth-century row houses.",
            "Which choice completes the text with the most logical and precise word?",
            [("A", "foreground"), ("B", "marginalize"), ("C", "discredit"), ("D", "quantify")],
            "A",
            "Using oral histories and work songs brings overlooked craftspeople into prominence ('foreground').",
        ),
    ]

    # C2: Text Structure and Purpose (12 items)
    c2_rows = [
        (
            "exp_rw_c2_01", "Easy",
            "Many desert tortoises spend over ninety percent of their lives inside cool underground burrows. *However, during brief monsoon rains, tortoises emerge hastily to lap fresh puddles from natural rock depressions before sandy soil drains the water away.* Why does the author include the second sentence?",
            "Which choice best describes the function of the italicized sentence?",
            [
                ("A", "To explain an important behavioral exception to the animal's mostly subterranean routine"),
                ("B", "To argue that rock depressions prevent desert storms from eroding soil"),
                ("C", "To criticize ranchers whose livestock drink from seasonal rain puddles"),
                ("D", "To demonstrate that tortoises stay inactive year-round regardless of rainfall"),
            ],
            "A",
            "The first sentence establishes underground dormancy; 'However...' pivots to the critical exception when rain falls.",
        ),
        (
            "exp_rw_c2_02", "Easy",
            "In 1922, archaeologist Howard Carter peered by candle flame into Tutankhamun's sealed antechamber. In his field notes, Carter recalled 'strange animals, statues, and gold—everywhere the glint of gold' emerging out of darkness as onlookers fell silent.",
            "Which choice best states the overall structure of the text?",
            [
                ("A", "It introduces a historic archaeological moment and quotes eyewitness notes to convey its initial visual impact."),
                ("B", "It outlines chemical steps used to clean tarnished gold artifacts before exhibition."),
                ("C", "It contrasts rival British and French museum funding decrees in 1922."),
                ("D", "It argues that modern laser scanners render field diaries unnecessary."),
            ],
            "A",
            "Names the 1922 moment first, then quotes Carter's own eyewitness impression.",
        ),
        (
            "exp_rw_c2_03", "Easy",
            "Unlike incandescent lamps that waste nearly ninety percent of drawn electricity as heat, light-emitting diodes excite semiconductor junctions to emit photons directly. As municipal grids switched streetlights to LEDs over the last decade, city electric lighting bills dropped sharply nationwide.",
            "What is the primary purpose of the text?",
            [
                ("A", "To explain why LED technology operates efficiently and note its broad municipal cost impact"),
                ("B", "To detail step-by-step silicon wafer doping techniques used in factories"),
                ("C", "To compare orange sodium bulbs favorably against incandescent bulbs"),
                ("D", "To question whether municipal budgets actually fell after LED installations"),
            ],
            "A",
            "Explains the basic efficiency difference first, then cites municipal savings.",
        ),
        (
            "exp_rw_c2_04", "Medium",
            "Textbooks often frame Benjamin Franklin's kite experiment as reckless improvisation during a sudden squall. *Yet Franklin's private letters reveal he prepared insulated silk ribbons, stationed himself sheltered inside a doorway rather than standing exposed in a field, and verified atmospheric charge safely with a Leyden jar.*",
            "Which choice best describes the function of the italicized portion?",
            [
                ("A", "It introduces archival details that counter a popular characterization of Franklin's experiment as careless."),
                ("B", "It recounts how Benjamin Franklin invented silk insulation for underwater telegraph wires."),
                ("C", "It confirms that bystanders filmed early eighteenth-century lightning strikes."),
                ("D", "It shows Franklin abandoned electrical research immediately following his 1752 test."),
            ],
            "A",
            "Directly counters the stereotype in sentence 1 using specific primary precautions.",
        ),
        (
            "exp_rw_c2_05", "Medium",
            "Until recently, paleoclimatologists relied heavily on Greenland ice cores that capture clean Northern Hemisphere atmospheric bubbles dating back 120,000 years. Now, researchers drilling deep blue-ice trenches in Antarctica's Allan Hills have recovered intact trapped air bubbles stretching back 2.7 million years—extending direct climate archives twentyfold.",
            "Which choice best states the overall structure of the text?",
            [
                ("A", "It identifies an established research record's time limit and highlights a breakthrough finding that extends that timeline."),
                ("B", "It challenges the accuracy of every Northern Hemisphere atmospheric temperature estimate."),
                ("C", "It traces how industrial soot melts polar glacier surfaces worldwide."),
                ("D", "It describes tourism safety rules inside Antarctic research camps."),
            ],
            "A",
            "120k Greenland baseline -> 'Now...' 2.7M-year Antarctic Allan Hills breakthrough.",
        ),
        (
            "exp_rw_c2_06", "Medium",
            "Architect Eileen Gray designed lacquered folding screens in Paris before pivoting toward sunlit modernist villas along the French Riviera. Rather than treating furniture and concrete walls as separate crafts, Gray shaped custom built-in desks, pivoted shutters, and curved railings as one continuous living machine.",
            "Which choice best describes the main purpose of the text?",
            [
                ("A", "To show how Gray carried an integrated design philosophy from craft objects into architecture"),
                ("B", "To argue that Parisian furniture salons banned coastal modernist villas"),
                ("C", "To explain structural flaws inside unreinforced Riviera concrete balconies"),
                ("D", "To chronicle Gray's childhood in rural Ireland"),
            ],
            "A",
            "Shows continuity from lacquered screens to integrated villa architecture.",
        ),
        (
            "exp_rw_c2_07", "Medium",
            "Critics reviewing novelist Toni Morrison's *Beloved* often celebrate its haunted poetic prose first. *Yet close archival inspection of Morrison's drafts shows how systematically she tightened sentence cadence, cutting ornamental adjectives repeatedly so historical trauma lands with austere force.*",
            "What role does the italicized sentence play in the passage?",
            [
                ("A", "It shifts focus from readers' general praise to the disciplined revision craft producing that effect."),
                ("B", "It argues Morrison disliked historical fiction compared with journalism."),
                ("C", "It lists printers' typesetting errors in first-edition hardcovers."),
                ("D", "It contends Morrison relied primarily on unedited oral transcripts."),
            ],
            "A",
            "Deepens general critical admiration by examining concrete drafting restraint.",
        ),
        (
            "exp_rw_c2_08", "Hard",
            "Behavioral economists observe that hotel guests reuse bath towels far more consistently when bathroom cards note that *most previous guests in that exact room* reused theirs than when cards urge saving the planet generally. The finding suggests localized peer norms often outweigh abstract moral appeals during routine daily choices.",
            "Which choice best describes the structure of the text?",
            [
                ("A", "It presents a concrete experimental observation and draws a broader principle about social persuasion from it."),
                ("B", "It compares hotel laundry detergent costs across three coastal tourist chains."),
                ("C", "It questions whether hotel signage influences linen budgets at all."),
                ("D", "It recommends banning paper signs inside commercial bathrooms."),
            ],
            "A",
            "Empirical hotel card comparison -> broader behavioral principle.",
        ),
        (
            "exp_rw_c2_09", "Hard",
            "Deep-sea explorers long mapped trenches strictly via sonar bounces from ship hulls—missing soft jellyfish and delicate chemical plumes hovering meters above rocky vents. *By mounting gentle low-light holographic cameras onto silent gliders, marine roboticists now image transparent deep-sea drifters intact inside their natural water columns.*",
            "What does the italicized sentence accomplish in context?",
            [
                ("A", "It explains how a newer robotic tool overcomes the blind spots of conventional ship-hull sonar."),
                ("B", "It claims sonar maps distort volcanic seafloor mountain elevations."),
                ("C", "It criticizes silent gliders for frightening transparent drifters away."),
                ("D", "It asserts acoustic beacons no longer function below ocean thermoclines."),
            ],
            "A",
            "Addresses the specific limitations raised in sentence 1 (soft organisms missed by sonar).",
        ),
        (
            "exp_rw_c2_10", "Hard",
            "To measure regional wage inequality before tax records were digitized, economic historians once trusted crude probate asset valuations left by wealthy merchants alone. Today, by digitizing nineteenth-century bricklayers' pay books and harbor dock rosters, scholars uncover nuanced seasonal pay dips among everyday laborers invisible inside estates of the elite.",
            "Which choice best describes the function of the text as a whole?",
            [
                ("A", "It contrasts older narrow historical sources with newly digitized working-class records that deepen economic insight."),
                ("B", "It details tax fraud penalties levied on nineteenth-century maritime merchants."),
                ("C", "It maintains that probate wills overestimate seasonal wages among urban dockworkers."),
                ("D", "It describes software glitches during early census optical scanning."),
            ],
            "A",
            "Contrasts elite probate bias against pay books and dock rosters revealing laborer wage dynamics.",
        ),
        (
            "exp_rw_c2_11", "Hard",
            "Astronomer Cecilia Payne-Gaposchkin calculated in her 1925 doctoral thesis that stars consist overwhelmingly of hydrogen and helium rather than the Earth-like mix of heavy metals astronomers then assumed. *Advised by skeptical senior mentor Henry Norris Russell to soften her claim as possibly anomalous, she hedged the conclusion in print—even though Russell himself verified four years later using independent tests that hydrogen truly dominates stellar matter.*",
            "Why does the author include the italicized sentence?",
            [
                ("A", "To illustrate how established scientific consensus initially delayed recognition of Payne-Gaposchkin's correct finding"),
                ("B", "To show that Henry Norris Russell independently proposed the heavy-metal theory in 1929"),
                ("C", "To fault Payne-Gaposchkin for failing to calibrate photographic spectrographs cleanly"),
                ("D", "To argue that modern stars contain substantially more iron than sunspots in 1925"),
            ],
            "A",
            "Explains why a landmark breakthrough was hedged initially under mentor skepticism before vindication.",
        ),
        (
            "exp_rw_c2_12", "Hard",
            "Botanist George Washington Carver is celebrated widely for developing hundreds of peanut products. *Fewer histories recall, however, his mobile farm wagons—traveling classrooms dubbed Jesup Agricultural Wagons that taught southern sharecroppers practical soil conservation, composting, and cowpea rotation right at rural crossroads.*",
            "Which choice best explains the function of the italicized sentence?",
            [
                ("A", "It highlights an underappreciated outreach effort that complements Carver's famous laboratory reputation."),
                ("B", "It minimizes the economic importance of legume crop rotation in depleted southern soils."),
                ("C", "It corrects a myth by showing Carver did not conduct chemical experiments at Tuskegee."),
                ("D", "It describes rail freight rates charged to transport farm wagons across Alabama."),
            ],
            "A",
            "Broadens the reader's view from famous lab peanut inventions to his mobile teaching outreach.",
        ),
    ]

    # C3: Cross-Text Connections (12 items with **Text 1** and **Text 2**)
    c3_rows = [
        (
            "exp_rw_c3_01", "Easy",
            "**Text 1**\nArchitect Maya Lin argues that public memorials work best when sculpted smoothly into natural landscapes, inviting visitors to walk quietly through shifting light and shadow rather than gazing up at towering bronze statues.\n\n**Text 2**\nMonument scholar Paul Ortiz maintains that classical bronze figures perched on high granite pedestals remain vital in crowded town squares because unmistakable focal statues anchor civic ceremonies even amidst heavy city noise.",
            "Based on the texts, how would Ortiz (Text 2) most likely respond to Lin's approach (Text 1)?",
            [
                ("A", "He would argue that high pedestal statues serve busy urban gathering squares more effectively than subtle landscape incisions."),
                ("B", "He would completely agree that traditional bronze statues fail in public civic plazas."),
                ("C", "He would recommend covering granite pedestals permanently with clipped grass berms."),
                ("D", "He would contend that Lin's designs exclusively appear inside private indoor museums."),
            ],
            "A",
            "Ortiz specifically defends pedestal bronze figures in crowded urban squares where focal height anchors gatherings.",
        ),
        (
            "exp_rw_c3_02", "Easy",
            "**Text 1**\nWildlife ecologist Samira Patel contends that backyard birdfeeders rarely disrupt healthy songbird migrations because birds still forage primarily on natural insects and wild berries whenever temperatures remain mild.\n\n**Text 2**\nBritish ornithologists tracking tagged blackcaps over thirty winters found that consistent garden peanut feeders in southern England allowed northern birds to skip long Mediterranean flights entirely and still thrive back on German breeding grounds in spring.",
            "Based on the texts, how do the findings in Text 2 relate to Patel's view in Text 1?",
            [
                ("A", "Text 2 presents evidence showing steady winter feeders actually can reshape long-distance migration patterns under certain conditions."),
                ("B", "Text 2 proves songbirds ignore garden peanut feeders whenever mild English rain arrives."),
                ("C", "Text 2 directly confirms that European blackcaps prefer insect diets over backyard seeds year-round."),
                ("D", "Text 2 shows tagged blackcaps forgot German nesting sites completely."),
            ],
            "A",
            "Blackcaps skipping Mediterranean migration due to English feeders directly qualifies Patel's claim that feeders rarely disrupt migration.",
        ),
        (
            "exp_rw_c3_03", "Easy",
            "**Text 1**\nSoftware historian Claire Bennett holds that early graphical desktop icons caught on in 1984 mostly because playful sketches of trash cans and folders softened intimidating green-screen computer terminals.\n\n**Text 2**\nHuman-factors engineer Mateo Diaz attributes desktop adoption less to playful charm than to spatial memory: dragging files into visual folders cut working-memory burden compared with typing dozens of exact text commands.",
            "What point of disagreement separates Bennett (Text 1) and Diaz (Text 2)?",
            [
                ("A", "Whether aesthetic warmth or reduced working-memory demands primarily explains why early graphical desktops succeeded"),
                ("B", "Whether 1980s terminals displayed monochrome green text before graphical interfaces launched"),
                ("C", "Whether graphical icons became common on personal computers by the mid-1980s"),
                ("D", "Whether file folders still appear on modern office computer monitors"),
            ],
            "A",
            "Text 1 credits aesthetic softness/charm; Text 2 credits cognitive spatial memory.",
        ),
        (
            "exp_rw_c3_04", "Medium",
            "**Text 1**\nPalaeoanthropologist Nina Sorensen suggests early Homo sapiens prevailed over rival hominins primarily thanks to tailored bone sewing needles enabling cold-weather parkas during harsh glacial advances.\n\n**Text 2**\nLinguist Tariq Mansour agrees cold survival mattered, yet argues broader long-distance clan trade networks sharing scarce flint blades and emergency food obligations during famines—not stitching gear alone—explained rapid demographic resilience.",
            "How would Mansour (Text 2) most likely characterize Sorensen's hypothesis (Text 1)?",
            [
                ("A", "As highlighting a real adaptation (tailored clothing) while understating the decisive role of wide social trade networks"),
                ("B", "As proving sewn parkas mattered zero percent during glacial periods"),
                ("C", "As demonstrating that early bone needles were crafted exclusively for decorative jewelry"),
                ("D", "As showing Neanderthals dominated long-distance Mediterranean flint shipping"),
            ],
            "A",
            "Mansour explicitly concedes cold survival mattered, then widens the explanation to social networks ('not stitching gear alone').",
        ),
        (
            "exp_rw_c3_05", "Medium",
            "**Text 1**\nClassical pianist Yuki Tanaka notes that recording studios strip away the visceral risk of live halls because engineers splice twenty clean studio takes together into an unblemished, risk-free master track.\n\n**Text 2**\nProducer Leo Vance contends that thoughtful studio recording fosters daring musical choices impossible in one-shot halls, allowing performers to try delicate acoustic miking and extreme quiet dynamics without fearing ambient coughs.",
            "Both Tanaka (Text 1) and Vance (Text 2) would most likely agree with which statement?",
            [
                ("A", "The conditions of studio recording significantly alter how performers approach musical execution compared with live concert halls."),
                ("B", "Splicing studio takes lowers technical accuracy compared with one-shot performances."),
                ("C", "Quiet dynamic passages are completely inaudible on modern microphones."),
                ("D", "Live hall acoustics make delicate pianissimo playing effortless."),
            ],
            "A",
            "They disagree on whether the change is a net loss or creative gain, so both clearly agree studio conditions significantly reshape execution.",
        ),
        (
            "exp_rw_c3_06", "Medium",
            "**Text 1**\nSolar engineer Hannah Kim advocates placing floating photovoltaic panels across calm drinking-water reservoirs, noting water evaporation drops sharply underneath the shaded panels while cooler air under water keeps silicon cells generating 8 percent higher output.\n\n**Text 2**\nFreshwater limnologist Arthur Reid welcomes evaporation savings but warns that blocking sunlight across more than 40 percent of shallow reservoir surface slows wind-driven surface mixing, reducing dissolved oxygen needed by bottom-dwelling organisms.",
            "Which choice best describes the relationship between Text 1 and Text 2?",
            [
                ("A", "Text 2 acknowledges one benefit praised in Text 1 while warning about an ecological drawback if coverage becomes excessive."),
                ("B", "Text 2 disputes Text 1's physics claim that cool water air raises photovoltaic efficiency."),
                ("C", "Text 2 argues that land-based solar panels waste twice as much fresh drinking water."),
                ("D", "Text 1 warns that shaded silicon panels trigger rapid reservoir oxygen collapse."),
            ],
            "A",
            "Reid grants evaporation benefits ('welcomes evaporation savings') while introducing the >40% oxygen-mixing concern.",
        ),
        (
            "exp_rw_c3_07", "Medium",
            "**Text 1**\nEconomic commentator Derek Cho insists that municipal rent-stabilization laws uniformly stall apartment repairs because landlords lose short-term profit incentives to upgrade plumbing and roofs.\n\n**Text 2**\nIn a ten-year housing audit comparing stabilized and market-rate buildings across Montreal and Vienna, urban researchers found landlords maintained structural roofs identically whenever housing ordinances tied modest permissible rent increases explicitly to verified capital repair receipts.",
            "How does the research in Text 2 directly bear on Cho's claim in Text 1?",
            [
                ("A", "It shows that specific policy design linking increases to verified repairs prevents the universal repair freeze Cho claims."),
                ("B", "It confirms landlords neglect every stabilized apartment building regardless of legal incentives."),
                ("C", "It proves unregulated landlords spend zero money on plumbing maintenance."),
                ("D", "It indicates Vienna abolished municipal housing codes after ten years."),
            ],
            "A",
            "Text 2 directly refutes 'uniformly stall' by demonstrating structured repair-linked caps preserve maintenance.",
        ),
        (
            "exp_rw_c3_08", "Hard",
            "**Text 1**\nNeuroscientist Grace Liu hypothesizes that REM-phase dreams consolidate emotional memories by replaying waking events with stress hormones shut off, letting the brain strip sharp panic out of awkward recollections.\n\n**Text 2**\nSleep clinician Omar Farooq doubts emotional replay drives every vivid dream, pointing out that brain-scan studies show bizarre REM dreams often fire random brainstem signals before cortical regions hastily stitch disparate memories together to make sense of nonsense.",
            "What do Liu (Text 1) and Farooq (Text 2) disagree about?",
            [
                ("A", "Whether REM dreaming primarily follows structured emotional reprocessing or ad-hoc cortical storytelling over random brainstem sparks"),
                ("B", "Whether neuroimaging monitors can record brain activity during REM sleep stages"),
                ("C", "Whether human brains sleep soundly without dreaming across childhood"),
                ("D", "Whether stress hormones drop completely during waking afternoon naps"),
            ],
            "A",
            "Text 1 views REM dreams as targeted stress-off emotional replay; Text 2 views them as post-hoc cortical stitching of random brainstem bursts.",
        ),
        (
            "exp_rw_c3_09", "Hard",
            "**Text 1**\nArt restorer Clara Voss defends digitally projecting missing crimson pigment onto damaged Renaissance frescoes during night tours, arguing light projections preserve delicate original plaster untouched while helping visitors grasp the painter's intended harmony.\n\n**Text 2**\nArt historian Martin Lindqvist cautions that soothing projected illusions train museum audiences to prefer polished modern reconstructions over confronting authentic fragmentation, weakening public willingness to fund slow conservation of subtle surviving strokes.",
            "How would Lindqvist (Text 2) respond to Voss's justification (Text 1) for projection tours?",
            [
                ("A", "Leaving physical plaster untouched is not enough if virtual reconstructions alter visitors' aesthetic expectations and undermine real preservation support."),
                ("B", "Projecting optical light damages centuries-old lime plaster chemically within minutes."),
                ("C", "Renaissance painters intentionally left half their fresco walls unpainted."),
                ("D", "Visitors enjoy fragmentary cracked plaster more than finished chromatic compositions."),
            ],
            "A",
            "Lindqvist's critique targets viewer psychology and preservation funding even when physical plaster remains untouched.",
        ),
        (
            "exp_rw_c3_10", "Hard",
            "**Text 1**\nGeophysicist Keiko Watanabe argues that forecasting earthquakes decades ahead with statistical fault-stress maps offers cities reliable building-code targets—far wiser than chasing fleeting days-ahead warning signals that fail repeatedly.\n\n**Text 2**\nTelemetry engineer David Okafor acknowledges decades-scale maps guide concrete building codes, yet maintains dense fiber-optic seafloor strain sensors catching slow micro-slip foreshocks hours before main ruptures warrant continued funding for early automated train and gas-valve shutoffs.",
            "Based on both passages, where do Watanabe and Okafor agree?",
            [
                ("A", "Multi-decade fault-stress mapping plays a sound, practical role in guiding urban building standards."),
                ("B", "Seafloor fiber-optic sensors reliably forecast major earthquakes years in advance."),
                ("C", "Automated gas-valve shutoffs prevent structural buildings from swaying."),
                ("D", "Short-term warning sensor networks have wasted engineering resources across coastal zones."),
            ],
            "A",
            "Text 1 calls fault-stress maps reliable for building-code targets, and Text 2 explicitly agrees ('acknowledges decades-scale maps guide concrete building codes').",
        ),
        (
            "exp_rw_c3_11", "Hard",
            "**Text 1**\nHistorian Elena Morales celebrates nineteenth-century penny-post stamps for democratizing personal correspondence, letting factory clerks mail family letters reliably across empires for one uniform coin.\n\n**Text 2**\nLegal scholar Ben Harker notes uniform penny postage did widen personal reach, yet warns imperial postmasters simultaneously centralized sorting hubs that gained vast unprecedented power to intercept or catalog suspicious political mail.",
            "Which choice best states how Harker's account (Text 2) extends Morales's assessment (Text 1)?",
            [
                ("A", "By accepting expanded everyday access while highlighting the new state surveillance capacity centralized postal networks enabled"),
                ("B", "By proving factory clerks continued using private horse couriers rather than penny stamps"),
                ("C", "By contending postage rates actually tripled for rural families after centralization"),
                ("D", "By demonstrating telegraph lines replaced every stamped paper envelope before 1850"),
            ],
            "A",
            "Text 2 grants Morales's access point ('did widen personal reach') and layers in the surveillance tradeoff.",
        ),
        (
            "exp_rw_c3_12", "Hard",
            "**Text 1**\nBotanist Rachel Green asserts that mycorrhizal forest networks act like equitable resource cooperatives, where towering old mother firs shuttle abundant carbon down into shaded forest-floor seedlings to sustain future groves.\n\n**Text 2**\nForest physiologist Lucas Weber contends the 'cooperative forest' metaphor overstates conscious tree altruism; isotopic tracing shows fungal threads themselves steer nutrients selectively toward healthy host roots likely to pay back phosphorus most reliably.",
            "Which option accurately captures the debate between Green and Weber?",
            [
                ("A", "Whether underground carbon movement reflects mutualistic tree generosity or fungi optimizing their own nutrient returns"),
                ("B", "Whether underground fungal threads physically link fir roots inside conifer forests"),
                ("C", "Whether isotopes can track carbon compounds flowing between shaded seedlings"),
                ("D", "Whether mature fir trees photosynthesize more sunlight than shaded ground mosses"),
            ],
            "A",
            "Both acknowledge fungal transfer occurs, debating the mechanism/framing (equitable tree sharing vs fungal self-interest).",
        ),
    ]

    return [
        *_pack_rows("C1", c1_rows),
        *_pack_rows("C2", c2_rows),
        *_pack_rows("C3", c3_rows),
    ]


EXPANDED_RW_READING: list[dict[str, Any]] = [
    *_build_info_ideas(),
    *_build_craft_structure(),
]

assert len(EXPANDED_RW_READING) == 80, f"Expected 80 reading questions, got {len(EXPANDED_RW_READING)}"
