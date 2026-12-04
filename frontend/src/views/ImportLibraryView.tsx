import { Bookmark, CheckCircle2, Copy, FileText, FolderSearch, Image as ImageIcon, Play, Search, ShieldCheck, Trash2, Upload, Wand2 } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api";
import { ComprehensiveExplanation } from "../components/ComprehensiveExplanation";
import { GeminiActionMenu } from "../components/GeminiActionMenu";
import { MathText } from "../components/MathText";
import { ModalDialog } from "../components/ModalDialog";
import { PdfCropCanvas } from "../components/PdfCropCanvas";
import { isJsonlFile } from "../engine/browserJsonlParser";
import type { PdfParseProgress } from "../engine/browserPdfParser";
import { isVaultUnlocked } from "../lib/keyVault";
import { resolveMediaSrc } from "../lib/mediaUrl";
import { buildVariantPrompt, generateVerifiedVariant } from "../lib/variantEngine";
import type { ArchetypeDef, DashboardData, DesmosTrick, Question } from "../types";

interface ImportLibraryViewProps {
  dashboard: DashboardData;
  archetypes: ArchetypeDef[];
  desmosTricks?: DesmosTrick[];
  onStartDrill: (opts: Record<string, unknown>) => void;
  onBankUpdated: () => void;
  onDashboardUpdated: (d: DashboardData) => void;
  onNotify: (msg: string) => void;
}

export function ImportLibraryView({
  dashboard,
  archetypes,
  desmosTricks = [],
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
  const [parseProgress, setParseProgress] = useState<PdfParseProgress | null>(null);
  const [importResult, setImportResult] = useState<string>("");
  const [importWarnings, setImportWarnings] = useState<string[]>([]);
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
    setImportWarnings([]);
    setParseProgress(null);
    try {
      const pdfOrJsonl: File[] = [];
      const textFiles: File[] = [];
      for (const f of Array.from(files)) {
        const lower = f.name.toLowerCase();
        if (lower.endsWith(".pdf") || isJsonlFile(lower)) pdfOrJsonl.push(f);
        else textFiles.push(f);
      }

      let added = 0;
      let updated = 0;
      let skipped = 0;
      const messages: string[] = [];
      const allWarnings: string[] = [];

      if (pdfOrJsonl.length > 0) {
        const res = await api.uploadPdfs(pdfOrJsonl, (info) => setParseProgress(info));
        added += res.total_added;
        updated += res.total_updated;
        skipped += res.total_skipped;
        messages.push(`Files processed: ${res.files_processed}`);
        for (const r of res.reports) {
          const w = r.warnings;
          if (Array.isArray(w)) {
            for (const msg of w) {
              if (typeof msg === "string" && msg.trim()) allWarnings.push(msg);
            }
          }
        }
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

      setImportResult(`Added ${added.toLocaleString()} • Updated ${updated.toLocaleString()} • Skipped ${skipped} (${messages.join(", ")})`);
      setImportWarnings(allWarnings);
      onNotify(`Imported ${added.toLocaleString()} new question(s)${updated ? `, updated ${updated}` : ""}.`);
      onBankUpdated();
      await loadQuestions();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      setImportResult(`Error: ${msg}`);
      onNotify(msg);
    } finally {
      setUploading(false);
      setParseProgress(null);
    }
  };

  const handleClearImportedCb = async () => {
    const d = await api.clearImportedCbBank();
    onDashboardUpdated(d);
    onBankUpdated();
    setImportResult("Cleared imported College Board questions from this browser.");
    setImportWarnings([]);
    await loadQuestions();
    onNotify("Cleared imported College Board questions.");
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

      <details className="card" open={dashboard.bank_summary.official_cb_imported === 0 || uploading}>
        <summary style={{ cursor: "pointer", fontWeight: 700, fontSize: "0.96rem", listStylePosition: "inside" }}>
          Import Your Own Official College Board PDFs, JSONL/GZ, CSV, or AI JSON ({dashboard.bank_summary.official_cb_imported} imported so far)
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
              minHeight: "190px",
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void handleFiles(e.dataTransfer.files);
            }}
          >
            <Upload size={26} color="var(--brand-primary)" />
            <div>
              <strong>Drop College Board PDFs (or .jsonl / .jsonl.gz / .json / .csv) here</strong>
              <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                Runs 100% locally in your browser (IndexedDB): extracts all questions, domains, choices, answers, rationales, and renders crisp Math equations straight from PDFs.
              </p>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", justifyContent: "center" }}>
              <label className="btn btn-primary" style={{ cursor: "pointer" }}>
                {uploading ? "Importing..." : "Select PDF / JSONL / JSON / CSV"}
                <input
                  type="file"
                  multiple
                  accept=".pdf,.json,.csv,.jsonl,.gz,.ndjson"
                  className="visually-hidden"
                  onChange={(e) => {
                    const fList = e.target.files;
                    void handleFiles(fList);
                    e.target.value = "";
                  }}
                />
              </label>
              {isLocalPy && (
                <button type="button" className="btn" disabled={uploading} onClick={() => void handleScanFolder()}>
                  <FolderSearch size={15} /> Scan raw_pdfs/
                </button>
              )}
              {dashboard.bank_summary.official_cb_imported > 0 && (
                <button type="button" className="btn btn-sm" disabled={uploading} onClick={() => void handleClearImportedCb()}>
                  <Trash2 size={13} /> Clear Imported CB
                </button>
              )}
            </div>
            {parseProgress && (
              <div style={{ width: "100%", maxWidth: "420px", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                  <span>{parseProgress.stage}</span>
                  <span className="tabular">
                    {parseProgress.totalPages > 0 ? `${Math.round((parseProgress.page / parseProgress.totalPages) * 100)}%` : ""}
                  </span>
                </div>
                <div style={{ height: "6px", background: "var(--bg-subtle)", borderRadius: "999px", overflow: "hidden" }}>
                  <div
                    style={{
                      width: `${parseProgress.totalPages > 0 ? Math.min(100, Math.round((parseProgress.page / parseProgress.totalPages) * 100)) : 20}%`,
                      height: "100%",
                      background: "var(--brand-primary)",
                      transition: "width 120ms linear",
                    }}
                  />
                </div>
              </div>
            )}
            {importResult && (
              <div className="pill pill-easy" style={{ borderRadius: "8px", padding: "6px 12px" }}>
                {importResult}
              </div>
            )}
            {importWarnings.length > 0 && (
              <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)", textAlign: "left", maxWidth: "460px" }}>
                {importWarnings.map((w, idx) => (
                  <div key={idx}>• {w}</div>
                ))}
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
          <button
            type="button"
            className={`btn btn-sm ${sourceFilter === "college_board_qb" ? "btn-primary" : ""}`}
            onClick={() => setSourceFilter(sourceFilter === "college_board_qb" ? "" : "college_board_qb")}
          >
            Official CB Only ({dashboard.bank_summary.official_cb_imported})
          </button>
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
                sources: sourceFilter ? [sourceFilter] : [],
                official_cb_only: sourceFilter === "college_board_qb" || sourceFilter === "college_board_linear",
                exclude_bluebook: sourceFilter === "college_board_qb" || sourceFilter === "college_board_linear" ? false : excludeBluebook,
                limit: 15,
                title: archetypeFilter
                  ? `${archetypeFilter} Bank Drill`
                  : domainFilter
                  ? `${dashboard.domains.find((d) => d.id === domainFilter)?.name || domainFilter} Drill`
                  : sourceFilter === "college_board_qb"
                  ? "Official CB Bank Drill"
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
                  {(q.source === "college_board_qb" || q.source === "college_board_linear") && (
                    <span className="pill pill-blue">Official CB</span>
                  )}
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
                {(selectedQ.source === "college_board_qb" || selectedQ.source === "college_board_linear") && (
                  <span className="pill pill-blue">Official CB</span>
                )}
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

            {selectedQ.pdf_ref && selectedQ.pdf_ref.stem_spans.length > 0 && (selectedQ.pdf_ref.has_vector_math || selectedQ.has_visual) && (
              <PdfCropCanvas pdfKey={selectedQ.pdf_ref.pdf_key} spans={selectedQ.pdf_ref.stem_spans} caption="Original College Board Question View" />
            )}
            {selectedQ.image_path && (
              <div
                style={{
                  background: "#ffffff",
                  padding: "10px",
                  borderRadius: "8px",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <img
                  src={resolveMediaSrc(selectedQ.image_path)}
                  alt={`Crop for ${selectedQ.id}`}
                  style={{ width: "100%", display: "block" }}
                />
              </div>
            )}
            {!(selectedQ.section === "math" && Boolean(selectedQ.image_path)) && (
              <>
                {selectedQ.passage && !(selectedQ.section === "reading_writing" && Boolean(selectedQ.image_path)) && (
                  <MathText text={selectedQ.passage} />
                )}
                <MathText text={selectedQ.prompt} />
                {selectedQ.choices.length > 0 && selectedQ.choices.some((c) => Boolean(c.text.trim())) && (
                  <ul style={{ margin: 0, paddingLeft: "18px" }}>
                    {selectedQ.choices.map((c) => (
                      <li key={c.label}>
                        <strong>{c.label}.</strong> <MathText text={c.text} />
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
            <ComprehensiveExplanation
              question={selectedQ}
              archetypes={archetypes}
              desmosTricks={desmosTricks}
            />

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
