import { ArrowRight, BookOpen, Play, Plus, RotateCw, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api";
import { MathText } from "../components/MathText";
import type { ArchetypeDef, CurriculumData, VocabCard } from "../types";

interface PlaybooksViewProps {
  curriculum: CurriculumData;
  archetypes: ArchetypeDef[];
  initialTab?: string;
  onStartDrill: (opts: Record<string, unknown>) => void;
  onNotify: (msg: string) => void;
}

export function PlaybooksView({
  curriculum,
  archetypes,
  initialTab,
  onStartDrill,
  onNotify,
}: PlaybooksViewProps) {
  const [tab, setTab] = useState<string>(initialTab || "sec_grammar");
  const [vocabCards, setVocabCards] = useState<VocabCard[]>(curriculum.vocab);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Add Weak Vocab Form
  const [newWord, setNewWord] = useState("");
  const [newDef, setNewDef] = useState("");
  const [newTrap, setNewTrap] = useState("");

  // Archetypes Reference Tab State
  const [archSectionFilter, setArchSectionFilter] = useState<"" | "reading_writing" | "math">("");
  const [archDomainFilter, setArchDomainFilter] = useState("");
  const [archSearch, setArchSearch] = useState("");

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setVocabCards(curriculum.vocab);
  }, [curriculum.vocab]);

  const currentCard = vocabCards[cardIdx];

  const rateVocab = async (rating: "again" | "hard" | "good" | "easy") => {
    if (!currentCard) return;
    try {
      await api.reviewVocab(currentCard.word, rating);
      setVocabCards((prev) =>
        prev.map((c, i) =>
          i === cardIdx
            ? {
                ...c,
                times_seen: c.times_seen + 1,
                mastery_level: rating === "again" ? 0 : Math.min(5, c.mastery_level + (rating === "easy" ? 2 : 1)),
              }
            : c
        )
      );
      setFlipped(false);
      setCardIdx((i) => (i + 1) % vocabCards.length);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to save vocab progress");
    }
  };

  const handleAddVocab = async () => {
    if (!newWord.trim() || !newDef.trim()) return;
    const card: VocabCard = {
      word: newWord.trim(),
      part_of_speech: "custom",
      definition: newDef.trim(),
      sat_context_sentence: "Added to personal Open1600 word deck.",
      synonyms: [],
      antonyms: [],
      common_trap: newTrap.trim() || "Watch secondary SAT usage in context.",
      mastery_level: 0,
      times_seen: 0,
      times_correct: 0,
    };
    await api.addCustomVocab(card);
    setVocabCards((prev) => [card, ...prev]);
    setCardIdx(0);
    setFlipped(false);
    setNewWord("");
    setNewDef("");
    setNewTrap("");
    onNotify(`Added "${card.word}" to your SAT vocab deck.`);
  };

  const renderRulesModule = (
    key: "sec_grammar" | "expression_of_ideas" | "hard_rw_800",
    drillDomain: string,
    drillLabel: string
  ) => {
    const pb = curriculum.playbooks[key];
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <div className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: "1.12rem" }}>{pb.title}</h2>
            <p className="measure" style={{ margin: "4px 0 0", color: "var(--text-secondary)", fontSize: "0.88rem" }}>
              {pb.subtitle}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              onStartDrill({
                mode: "domain_drill",
                domain_ids: [drillDomain],
                limit: 12,
                title: drillLabel,
              })
            }
          >
            {drillLabel} <ArrowRight size={14} />
          </button>
        </div>

        <div className="grid-2">
          {pb.modules.map((m) => (
            <article className="card" key={m.name}>
              <h3 style={{ margin: "0 0 10px", fontSize: "1.02rem", color: "var(--brand-primary)" }}>{m.name}</h3>
              <ul style={{ margin: 0, paddingLeft: "18px", display: "flex", flexDirection: "column", gap: "8px", fontSize: "0.88rem" }}>
                {m.rules.map((r, i) => (
                  <li key={i}>
                    <MathText text={r} />
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    );
  };

  const fv = curriculum.playbooks.math_formula_vault;
  const filteredArchetypes = archetypes.filter((a) => {
    if (archSectionFilter && a.section !== archSectionFilter) return false;
    if (archDomainFilter && a.domain_id !== archDomainFilter) return false;
    if (archSearch.trim()) {
      const q = archSearch.toLowerCase();
      return (
        a.code.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.skill.toLowerCase().includes(q) ||
        a.how_to_spot.toLowerCase().includes(q) ||
        a.method.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div className="card" style={{ paddingBottom: "12px" }}>
        <h1 className="page-title" style={{ margin: "0 0 10px", display: "flex", alignItems: "center", gap: "8px" }}>
          <BookOpen size={20} /> Rules, Formulas &amp; 46 Question Archetypes
        </h1>
        <div className="cb-tabs" role="tablist" style={{ marginBottom: 0 }}>
          {[
            ["sec_grammar", "Grammar Rules"],
            ["expression_of_ideas", "Transitions & Rhetoric"],
            ["hard_rw_800", "Hard Reading Guide"],
            ["math_formula_vault", "25 Math Formulas"],
            ["archetypes", `46 Question Archetypes (${archetypes.length})`],
            ["vocab", `SAT Vocabulary (${vocabCards.length})`],
          ].map(([k, lbl]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} className={`cb-tab ${tab === k ? "active" : ""}`} onClick={() => setTab(k)}>
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {tab === "sec_grammar" && renderRulesModule("sec_grammar", "standard_english", "Drill Grammar Rules")}
      {tab === "expression_of_ideas" && renderRulesModule("expression_of_ideas", "expression_ideas", "Drill Expression & Transitions")}
      {tab === "hard_rw_800" && renderRulesModule("hard_rw_800", "info_ideas", "Drill Hard Reading & Evidence")}

      {tab === "math_formula_vault" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div className="card">
            <h2 style={{ margin: "0 0 6px", fontSize: "1.12rem" }}>{fv.title}</h2>
            <p className="measure" style={{ margin: "0 0 10px", color: "var(--text-secondary)", fontSize: "0.88rem" }}>
              {fv.subtitle}
            </p>
            <div className="card" style={{ background: "var(--bg-subtle)", padding: "12px" }}>
              <strong style={{ fontSize: "0.85rem" }}>Already Provided on the Official Reference Sheet:</strong>
              <ul style={{ margin: "6px 0 0", paddingLeft: "18px", fontSize: "0.85rem" }}>
                {fv.given_on_reference_sheet.map((g, i) => (
                  <li key={i}>
                    <MathText text={g} />
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid-2">
            {fv.formulas.map((f) => (
              <article key={f.name} className="card" style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <strong>{f.name}</strong>
                  <span className="pill pill-blue">{f.domain}</span>
                </div>
                <div style={{ padding: "8px", background: "var(--bg-subtle)", borderRadius: "6px", overflowX: "auto" }}>
                  <MathText text={`$$${f.latex}$$`} />
                </div>
                <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                  <strong>Common Trap:</strong> <MathText text={f.trap} />
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === "archetypes" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div className="card explorer-filter-bar">
            <div style={{ position: "relative", flex: "1 1 220px", display: "flex", alignItems: "center" }}>
              <Search size={14} style={{ position: "absolute", left: "10px", color: "var(--text-muted)" }} />
              <input
                type="search"
                className="input"
                style={{ paddingLeft: "30px" }}
                placeholder="Search archetype code, topic, method, trap..."
                value={archSearch}
                onChange={(e) => setArchSearch(e.target.value)}
              />
            </div>
            <select
              className="select"
              value={archSectionFilter}
              onChange={(e) => {
                setArchSectionFilter(e.target.value as typeof archSectionFilter);
                setArchDomainFilter("");
              }}
            >
              <option value="">All Sections</option>
              <option value="reading_writing">Reading &amp; Writing</option>
              <option value="math">Math</option>
            </select>
            <select className="select" value={archDomainFilter} onChange={(e) => setArchDomainFilter(e.target.value)}>
              <option value="">All 8 Domains</option>
              {curriculum.domains
                .filter((d) => !archSectionFilter || d.section === archSectionFilter)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
            </select>
          </div>

          <div className="grid-2">
            {filteredArchetypes.map((a) => (
              <article key={a.code} className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "10px" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "7px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "6px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                      <span className="pill pill-blue">{a.code}</span>
                      <strong style={{ fontSize: "0.95rem" }}>{a.name}</strong>
                    </div>
                    <span className="pill tabular">
                      {a.question_count} Qs{a.accuracy_pct !== null ? ` · ${a.accuracy_pct}%` : ""}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                    {a.domain_name} • {a.skill}
                  </div>
                  <div style={{ fontSize: "0.84rem" }}>
                    <strong>How to spot:</strong> {a.how_to_spot}
                  </div>
                  <div style={{ fontSize: "0.84rem" }}>
                    <strong>Method:</strong> <MathText text={a.method} />
                  </div>
                  {a.desmos_shortcut && (
                    <div style={{ fontSize: "0.82rem", padding: "6px 9px", borderRadius: "var(--radius-sm)", background: "var(--cb-blue-soft)" }}>
                      <strong style={{ color: "var(--brand-primary)" }}>Desmos:</strong> <MathText text={a.desmos_shortcut} />
                    </div>
                  )}
                  <div style={{ fontSize: "0.82rem", color: "var(--warning)" }}>
                    <strong>Main trap:</strong> {a.main_trap}
                  </div>
                  {a.worked_example && (
                    <div style={{ fontSize: "0.81rem", color: "var(--text-secondary)", paddingLeft: "8px", borderLeft: "2px solid var(--border-strong)" }}>
                      <strong>Example:</strong> <MathText text={a.worked_example} />
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    disabled={a.question_count === 0}
                    onClick={() =>
                      onStartDrill({
                        mode: "archetype_drill",
                        archetype_codes: [a.code],
                        limit: 10,
                        title: `${a.code}: ${a.name}`,
                      })
                    }
                  >
                    <Play size={12} /> Drill {a.code} ({a.question_count})
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === "vocab" && currentCard && (
        <div style={{ maxWidth: "700px", margin: "0 auto", width: "100%", display: "flex", flexDirection: "column", gap: "14px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span className="pill pill-blue tabular">
              Card {cardIdx + 1} of {vocabCards.length} • Mastery {currentCard.mastery_level}/5
            </span>
            <button type="button" className="btn btn-sm" onClick={() => setFlipped((v) => !v)}>
              <RotateCw size={13} /> Flip Card
            </button>
          </div>

          <div
            className="card flashcard"
            role="button"
            tabIndex={0}
            onClick={() => setFlipped((v) => !v)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setFlipped((v) => !v);
              }
            }}
          >
            {!flipped ? (
              <div>
                <span className="pill">{currentCard.part_of_speech}</span>
                <h2 style={{ fontSize: "2.1rem", margin: "10px 0 6px" }}>{currentCard.word}</h2>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.88rem" }}>
                  Click card to reveal definition, context &amp; common trap
                </p>
              </div>
            ) : (
              <div style={{ textAlign: "left", width: "100%", display: "flex", flexDirection: "column", gap: "8px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ fontSize: "1.3rem" }}>{currentCard.word}</strong>
                  <span className="pill">{currentCard.part_of_speech}</span>
                </div>
                <p style={{ margin: 0, fontSize: "1rem" }}>{currentCard.definition}</p>
                <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-secondary)", fontStyle: "italic" }}>
                  &ldquo;{currentCard.sat_context_sentence}&rdquo;
                </p>
                {currentCard.synonyms.length > 0 && (
                  <div style={{ fontSize: "0.82rem" }}>
                    <strong>Synonyms:</strong> {currentCard.synonyms.join(", ")} • <strong>Antonyms:</strong> {currentCard.antonyms.join(", ")}
                  </div>
                )}
                <div className="pill pill-medium" style={{ borderRadius: "6px", padding: "6px 10px", justifyContent: "flex-start" }}>
                  <strong>Common Trap:</strong>&nbsp;{currentCard.common_trap}
                </div>
              </div>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "8px" }}>
            <button type="button" className="btn" onClick={() => void rateVocab("again")}>
              Again
            </button>
            <button type="button" className="btn" onClick={() => void rateVocab("hard")}>
              Hard
            </button>
            <button type="button" className="btn btn-primary" onClick={() => void rateVocab("good")}>
              Good
            </button>
            <button type="button" className="btn btn-success" onClick={() => void rateVocab("easy")}>
              Easy
            </button>
          </div>

          {/* Add Custom Weak SAT Word */}
          <div className="card" style={{ background: "var(--bg-subtle)", padding: "12px 14px", display: "flex", flexDirection: "column", gap: "8px" }}>
            <strong style={{ fontSize: "0.86rem" }}>Add Your Own Weak SAT Word to Flashcards</strong>
            <div className="grid-3">
              <input type="text" className="input" placeholder="Word (e.g. equanimity)" value={newWord} onChange={(e) => setNewWord(e.target.value)} />
              <input type="text" className="input" placeholder="Concise definition" value={newDef} onChange={(e) => setNewDef(e.target.value)} />
              <input type="text" className="input" placeholder="Context trap (optional)" value={newTrap} onChange={(e) => setNewTrap(e.target.value)} />
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="button" className="btn btn-sm btn-primary" disabled={!newWord.trim() || !newDef.trim()} onClick={() => void handleAddVocab()}>
                <Plus size={13} /> Add Card
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
