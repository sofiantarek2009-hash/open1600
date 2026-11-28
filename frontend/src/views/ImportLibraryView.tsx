import { Bookmark, CheckCircle2, Copy, FileText, FolderSearch, Image as ImageIcon, Play, Search, ShieldCheck, Upload, Wand2 } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api";
import { GeminiActionMenu } from "../components/GeminiActionMenu";
import { MathText } from "../components/MathText";
import { ModalDialog } from "../components/ModalDialog";
import { isVaultUnlocked } from "../lib/keyVault";
import { buildVariantPrompt, generateVerifiedVariant } from "../lib/variantEngine";
import type { ArchetypeDef, DashboardData, Question } from "../types";

interface ImportLibraryViewProps {
  dashboard: DashboardData;
  archetypes: ArchetypeDef[];
  onStartDrill: (opts: Record<string, unknown>) => void;
  onBankUpdated: () => void;
  onDashboardUpdated: (d: DashboardData) => void;
  onNotify: (msg: string) => void;
}

export function ImportLibraryView({
  dashboard,
  archetypes,
  onStartDrill,
  onBankUpdated,
  onDashboardUpdated,
  onNotify,
}: ImportLibraryViewProps) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [total, setTotal] = useState(0);
  const [domainFilter, setDomainFilter] = useState("");
  const [archetypeFilter, setArchetypeFilter] = useState("");
  const [diffFilter, setDiffFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [search, setSearch] = useState("");
  const [onlyVisual, setOnlyVisual] = useState(false);
  const [excludeBluebook, setExcludeBluebook] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [importResult, setImportResult] = useState<string>("");
  const [selectedQ, setSelectedQ] = useState<Question | null>(null);
  const [variantPreview, setVariantPreview] = useState<{ q: Question; checks: string[] } | null>(null);
  const [generatingVariant, setGeneratingVariant] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [isLocalPy, setIsLocalPy] = useState(false);

  useEffect(() => {
    void api.isLocalPythonMode().then(setIsLocalPy);
  }, []);

  const loadQuestions = async () => {
    try {
      const res = await api.getQuestions({
        domain_id: domainFilter || undefined,
        archetype_code: archetypeFilter || undefined,
        difficulty: diffFilter || undefined,
        source: sourceFilter || undefined,
        search: search || undefined,
        has_visual: onlyVisual || undefined,
        exclude_bluebook: excludeBluebook,
        include_non_official: dashboard.include_non_official,
        limit: 120,
      });
      setQuestions(res.items);
      setTotal(res.total);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to load question bank");
    }
  };

  useEffect(() => {
    void loadQuestions();
  }, [domainFilter, archetypeFilter, diffFilter, sourceFilter, onlyVisual, excludeBluebook, dashboard.include_non_official]);

  const toggleNonOfficial = async (checked: boolean) => {
    try {
      const updated = await api.updateDiagnostic({ include_non_official: checked });
      onDashboardUpdated(updated);
      onNotify(
        checked
          ? "Non-Official Extra Hard Questions enabled (32 added)."
          : "Non-Official Extra Hard Questions hidden."
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to update setting");
    }
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const pdfs: File[] = [];
      const textFiles: File[] = [];
      for (const f of Array.from(files)) {
        if (f.name.toLowerCase().endsWith(".pdf")) pdfs.push(f);
        else textFiles.push(f);
      }

      let added = 0;
      let updated = 0;
      let skipped = 0;
      const messages: string[] = [];

      if (pdfs.length > 0) {
        const res = await api.uploadPdfs(pdfs);
        added += res.total_added;
        updated += res.total_updated;
        skipped += res.total_skipped;
        messages.push(`PDFs processed: ${res.files_processed}`);
      }
      for (const tf of textFiles) {
        const raw = await tf.text();
        const ftype = tf.name.toLowerCase().endsWith(".csv") ? "csv" : "json";
        const res = await api.importStructured({
          raw_text: raw,
          file_type: ftype,
          filename: tf.name,
          source: "custom_import",
        });
        added += res.added;
        updated += res.updated;
        skipped += res.skipped;
        messages.push(`${tf.name}: +${res.added}`);
      }

      setImportResult(`Added ${added} • Updated ${updated} • Skipped ${skipped} (${messages.join(", ")})`);
      onNotify(`Imported ${added} new question(s).`);
      onBankUpdated();
      await loadQuestions();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleScanFolder = async () => {
    setUploading(true);
    try {
      const res = await api.scanRawFolder();
      setImportResult(`Scanned raw_pdfs/ (${res.files_processed} file(s)): Added ${res.total_added} • Updated ${res.total_updated}`);
      onNotify(`Folder scan complete: +${res.total_added} questions.`);
      onBankUpdated();
      await loadQuestions();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Folder scan unavailable");
    } finally {
      setUploading(false);
    }
  };

  const handlePasteImport = async () => {
    if (!pasteText.trim()) return;
    setUploading(true);
    try {
      const res = await api.importStructured({
        raw_text: pasteText,
        file_type: "markdown",
        filename: "pasted_json_import",
        source: "gemini_generated",
      });
      setImportResult(`Added ${res.added} • Updated ${res.updated} • Skipped ${res.skipped}`);
      setPasteText("");
      onNotify(`Imported ${res.added} question(s) into Question Bank.`);
      onBankUpdated();
      await loadQuestions();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Import failed");
    } finally {
      setUploading(false);
    }
  };

  const handleGenerateVariant = async (q: Question, harder: boolean) => {
    if (!isVaultUnlocked()) {
      await navigator.clipboard.writeText(buildVariantPrompt(q, harder));
      onNotify("No BYOK key set — copied verified Variant Prompt to clipboard for Gemini/Claude/ChatGPT.");
      return;
    }
    setGeneratingVariant(true);
    try {
      const res = await generateVerifiedVariant(q, { harder });
      await api.saveGeneratedVariant(res.question);
      setVariantPreview({ q: res.question, checks: res.report.checksPassed });
      onBankUpdated();
      await loadQuestions();
      onNotify("Generated & verified fresh variant saved into your bank.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to generate variant");
    } finally {
      setGeneratingVariant(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <section className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <div className="page-header">
          <div>
            <span className="pill pill-easy tabular">
              {dashboard.bank_summary.total_active_questions} Ready-to-Solve Built-In Questions — Zero Setup Needed
            </span>
            <h1 className="page-title" style={{ marginTop: "6px" }}>Question Bank &amp; Browser Explorer</h1>
            <p className="page-subtitle">
              Start solving any question immediately below or hit <strong>Practice Current Filter</strong>. Optionally, you can also drag in your own free PDFs from College Board&apos;s Educator Question Bank (~2,650–3,500+ total, ~970+ non-Bluebook)—parsed right inside your browser.
            </p>
          </div>
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 12px",
              borderRadius: "var(--radius-sm)",
              background: "var(--bg-subtle)",
              border: "1px solid var(--border-subtle)",
              fontSize: "0.83rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={dashboard.include_non_official}
              onChange={(e) => void toggleNonOfficial(e.target.checked)}
            />
            <span>Include Non-Official Extra Hard ({dashboard.bank_summary.community_hard_questions})</span>
            <span className="pill pill-non-official">{dashboard.include_non_official ? "ON" : "OFF"}</span>
          </label>
        </div>

        <div className="grid-4">
          <div className="overview-tile">
            <strong>{dashboard.bank_summary.total_active_questions}</strong>
            <span>Active Questions Ready</span>
          </div>
          <div className="overview-tile">
            <strong>{dashboard.bank_summary.builtin_questions}</strong>
            <span>Built-in Starter Bank</span>
          </div>
          <div className="overview-tile">
            <strong>{dashboard.bank_summary.official_cb_imported}</strong>
            <span>Imported Official CB PDF Qs</span>
          </div>
          <div className="overview-tile">
            <strong>
              {dashboard.include_non_official ? dashboard.bank_summary.community_hard_questions : 0}
              <span style={{ fontSize: "0.9rem", color: "var(--text-muted)" }}>
                {" "}
                / {dashboard.bank_summary.community_hard_questions}
              </span>
            </strong>
            <span>Non-Official Hard ({dashboard.include_non_official ? "Enabled" : "Off by default"})</span>
          </div>
        </div>
      </section>

      <details className="card">
        <summary style={{ cursor: "pointer", fontWeight: 700, fontSize: "0.96rem", listStylePosition: "inside" }}>
          Optional: Import Your Own Official College Board PDFs, CSV, or AI JSON ({dashboard.bank_summary.official_cb_imported} imported so far)
        </summary>
        <section className="grid-2" style={{ marginTop: "14px" }}>
          <div
            className="card"
            style={{
              border: "2px dashed var(--brand-primary)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              gap: "10px",
              minHeight: "180px",
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void handleFiles(e.dataTransfer.files);
            }}
          >
            <Upload size={26} color="var(--brand-primary)" />
            <div>
              <strong>Drop College Board PDFs (or JSON / CSV) here</strong>
              <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                Works directly in browser (Vercel &amp; Local): extracts IDs, domains, skills, archetypes, choices, and rationales.
              </p>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <label className="btn btn-primary" style={{ cursor: "pointer" }}>
                {uploading ? "Processing..." : "Select PDF / JSON / CSV Files"}
                <input type="file" multiple accept=".pdf,.json,.csv,.jsonl,.gz" className="visually-hidden" onChange={(e) => void handleFiles(e.target.files)} />
              </label>
              {isLocalPy && (
                <button type="button" className="btn" disabled={uploading} onClick={() => void handleScanFolder()}>
                  <FolderSearch size={15} /> Scan raw_pdfs/
                </button>
              )}
            </div>
            {importResult && (
              <div className="pill pill-easy" style={{ borderRadius: "8px", padding: "6px 12px" }}>
                {importResult}
              </div>
            )}
          </div>

          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <strong>Paste AI-Generated Questions or JSON Array</strong>
            <textarea
              className="textarea"
              rows={5}
              placeholder='Paste ```json [...] ``` questions from Gemini, ChatGPT, or Claude...'
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              style={{ fontFamily: "monospace", fontSize: "0.8rem" }}
            />
            <button type="button" className="btn btn-primary" disabled={uploading || !pasteText.trim()} onClick={() => void handlePasteImport()}>
              Import Pasted Questions
            </button>
          </div>
        </section>
      </details>

      <section className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
          <h2 className="tabular" style={{ margin: 0, fontSize: "1.1rem" }}>
            Question Explorer ({total} matching)
          </h2>
          <label style={{ display: "flex", gap: "12px", fontSize: "0.83rem", flexWrap: "wrap" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
              <input type="checkbox" checked={onlyVisual} onChange={(e) => setOnlyVisual(e.target.checked)} /> Diagrams Only
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
              <input type="checkbox" checked={excludeBluebook} onChange={(e) => setExcludeBluebook(e.target.checked)} /> Hide Bluebook Active
            </span>
          </label>
        </div>

        <div className="explorer-filter-bar">
          <input
            type="search"
            className="input"
            placeholder="Search ID, passage, prompt, archetype..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void loadQuestions()}
          />
          <select className="select" value={domainFilter} onChange={(e) => setDomainFilter(e.target.value)}>
            <option value="">All 8 Domains</option>
            {dashboard.domains.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <select className="select" value={archetypeFilter} onChange={(e) => setArchetypeFilter(e.target.value)}>
            <option value="">All {archetypes.length} Archetypes</option>
            {archetypes.map((a) => (
              <option key={a.code} value={a.code}>
                {a.code} · {a.name}
              </option>
            ))}
          </select>
          <select className="select" value={diffFilter} onChange={(e) => setDiffFilter(e.target.value)}>
            <option value="">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
          <select className="select" value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
            <option value="">All Enabled Sources</option>
            <option value="builtin">Built-in Starter Bank</option>
            <option value="college_board_qb">Imported CB Question Bank</option>
            <option value="college_board_linear">Imported CB Linear Test</option>
            {dashboard.include_non_official && <option value="community_hard">Non-Official Hard (32)</option>}
            <option value="gemini_generated">AI Variants &amp; Imports</option>
          </select>
          <button type="button" className="btn" onClick={() => void loadQuestions()}>
            <Search size={14} /> Filter
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              onStartDrill({
                mode: archetypeFilter ? "archetype_drill" : "rapid_drill",
                domain_ids: domainFilter ? [domainFilter] : [],
                archetype_codes: archetypeFilter ? [archetypeFilter] : [],
                difficulties: diffFilter ? [diffFilter] : [],
                exclude_bluebook: excludeBluebook,
                limit: 15,
                title: archetypeFilter
                  ? `${archetypeFilter} Bank Drill`
                  : domainFilter
                  ? `${dashboard.domains.find((d) => d.id === domainFilter)?.name || domainFilter} Drill`
                  : "Filtered Bank Practice",
              })
            }
          >
            <Play size={14} /> Practice Current Filter
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "480px", overflowY: "auto" }}>
          {questions.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => {
                setVariantPreview(null);
                setSelectedQ(q);
              }}
              style={{
                textAlign: "left",
                padding: "10px 12px",
                border: "1px solid var(--border-subtle)",
                borderRadius: "var(--radius-sm)",
                background: "var(--bg-surface)",
                cursor: "pointer",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <div style={{ overflow: "hidden", minWidth: 0 }}>
                <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap", fontSize: "0.75rem" }}>
                  <code>{q.id}</code>
                  <span className="pill pill-blue">{q.domain_name}</span>
                  {q.archetype_code && (
                    <span className="pill">
                      {q.archetype_code} · {q.archetype_name}
                    </span>
                  )}
                  <span className={`pill pill-${q.difficulty.toLowerCase()}`}>{q.difficulty}</span>
                  {q.is_non_official && <span className="pill pill-non-official">Non-Official</span>}
                  {q.variant_verified && <span className="pill pill-easy">Verified Variant</span>}
                  {q.has_visual && (
                    <span className="pill">
                      <ImageIcon size={11} /> Visual
                    </span>
                  )}
                  {q.bookmarked && <Bookmark size={12} color="var(--brand-primary)" />}
                </div>
                <div style={{ marginTop: "4px", fontSize: "0.86rem", overflow: "hidden", maxHeight: "2.8em" }}>
                  <MathText text={q.prompt} />
                </div>
              </div>
              <FileText size={16} color="var(--text-secondary)" style={{ flexShrink: 0 }} />
            </button>
          ))}
        </div>
      </section>

      <ModalDialog open={selectedQ !== null} onClose={() => setSelectedQ(null)} title={`Question ${selectedQ?.id || ""}`}>
        {selectedQ && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                <span className="pill pill-blue">{selectedQ.domain_name}</span>
                {selectedQ.archetype_code && (
                  <span className="pill">
                    {selectedQ.archetype_code} · {selectedQ.archetype_name}
                  </span>
                )}
                <span className={`pill pill-${selectedQ.difficulty.toLowerCase()}`}>{selectedQ.difficulty}</span>
                {selectedQ.is_non_official && <span className="pill pill-non-official">Non-Official</span>}
              </div>

              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                <button type="button" className="btn btn-sm btn-ai" disabled={generatingVariant} onClick={() => void handleGenerateVariant(selectedQ, false)}>
                  <Wand2 size={12} /> {generatingVariant ? "Generating..." : "Make Verified Variant"}
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={async () => {
                    await navigator.clipboard.writeText(buildVariantPrompt(selectedQ, true));
                    onNotify("Copied Variant Generator prompt for Gemini/Claude/ChatGPT.");
                  }}
                >
                  <Copy size={12} /> Copy Variant Prompt
                </button>
              </div>
            </div>

            {selectedQ.image_path && (
              <img
                src={`/api/media/${encodeURIComponent(selectedQ.image_path)}`}
                alt={`Crop for ${selectedQ.id}`}
                style={{ width: "100%", borderRadius: "8px", border: "1px solid var(--border-subtle)" }}
              />
            )}
            {selectedQ.passage && <MathText text={selectedQ.passage} />}
            <MathText text={selectedQ.prompt} />
            {selectedQ.choices.length > 0 && (
              <ul style={{ margin: 0, paddingLeft: "18px" }}>
                {selectedQ.choices.map((c) => (
                  <li key={c.label}>
                    <strong>{c.label}.</strong> <MathText text={c.text} />
                  </li>
                ))}
              </ul>
            )}
            <div className="card" style={{ background: "var(--bg-subtle)", padding: "10px 12px" }}>
              <strong>Answer:</strong> {selectedQ.correct_answer || "N/A"}
              {selectedQ.rationale && <MathText text={selectedQ.rationale} />}
              {selectedQ.desmos_tip && (
                <div style={{ marginTop: "8px", paddingTop: "8px", borderTop: "1px solid var(--border-subtle)" }}>
                  <strong style={{ color: "var(--brand-primary)" }}>Desmos Method:</strong>
                  <MathText text={selectedQ.desmos_tip} />
                </div>
              )}
            </div>

            {variantPreview && (
              <div className="card" style={{ borderColor: "var(--success)", background: "var(--success-bg)", padding: "12px" }}>
                <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap", marginBottom: "6px" }}>
                  <span className="pill pill-easy">
                    <ShieldCheck size={12} /> Fresh Verified Variant Created ({variantPreview.q.id})
                  </span>
                  {variantPreview.checks.map((chk) => (
                    <span key={chk} style={{ fontSize: "0.75rem", display: "inline-flex", alignItems: "center", gap: "3px" }}>
                      <CheckCircle2 size={11} /> {chk}
                    </span>
                  ))}
                </div>
                <MathText text={variantPreview.q.prompt} />
              </div>
            )}

            <GeminiActionMenu questionId={selectedQ.id} onNotify={onNotify} />
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
