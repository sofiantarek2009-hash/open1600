import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileArchive,
  FileDown,
  KeyRound,
  Lock,
  Puzzle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
  Wand2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api";
import { MathText } from "../components/MathText";
import { detectGeminiExtension, sendPromptToGeminiWeb } from "../lib/geminiBridge";
import {
  AI_PROVIDERS,
  callByokAI,
  getPreferredProvider,
  getUnlockedKeys,
  hasEncryptedVault,
  isVaultUnlocked,
  lockVaultInMemory,
  maskApiKey,
  saveEncryptedVault,
  savePreferences,
  saveSessionKey,
  unlockEncryptedVault,
  wipeAllVaultKeys,
} from "../lib/keyVault";
import { buildVariantPrompt, generateVerifiedVariant } from "../lib/variantEngine";
import type { AiProvider, AiSkillPlatform, ArchetypeDef, DashboardData, Question, SectionId } from "../types";

interface GeminiHubViewProps {
  dashboard: DashboardData;
  archetypes: ArchetypeDef[];
  onBankUpdated: () => void;
  onDashboardUpdated: (d: DashboardData) => void;
  onNotify: (msg: string) => void;
}

const COMMAND_CHEATSHEET = [
  { cmd: "/open1600-coach quiz", desc: "Start a targeted drill from your weak archetypes." },
  { cmd: "/open1600-coach module 1", desc: "Run a realistic Module 1 mix and check Hard Module 2 cutoff." },
  { cmd: "/open1600-coach gauntlet", desc: "Run Hard Module 2 questions under tight time pressure." },
  { cmd: "/open1600-coach generate variant", desc: "Re-skin any question with fresh numbers & double-checked solution." },
  { cmd: "/open1600-coach desmos M2", desc: "Copy-pasteable Desmos expressions first, algebraic sanity check second." },
  { cmd: "/open1600-coach diagnose", desc: "Audit slow archetypes vs accuracy and prescribe next 45-min block." },
  { cmd: "/open1600-coach sync", desc: "Print a SAT1600_SYNC JSON block to import results back into Open1600." },
];

export function GeminiHubView({
  dashboard,
  archetypes,
  onBankUpdated,
  onDashboardUpdated,
  onNotify,
}: GeminiHubViewProps) {
  const [tab, setTab] = useState<"skills" | "byok" | "packs">("skills");
  const [extConnected, setExtConnected] = useState<boolean | null>(null);
  const [masterPrompt, setMasterPrompt] = useState("");
  const [busy, setBusy] = useState(false);

  // Quiz Designer
  const [quizSection, setQuizSection] = useState<"" | SectionId>("");
  const [quizModuleMode, setQuizModuleMode] = useState<"custom" | "module_1" | "module_2_hard" | "module_2_easy">("custom");
  const [quizArchs, setQuizArchs] = useState<string[]>(["A1", "A3"]);
  const [quizDiffs, setQuizDiffs] = useState<string[]>(["Medium", "Hard"]);
  const [quizGoal, setQuizGoal] = useState("drill");
  const [quizCount, setQuizCount] = useState(10);
  const [quizPrompt, setQuizPrompt] = useState("");

  // Sync Back
  const [importText, setImportText] = useState("");

  // Focused PDF
  const [packDomain, setPackDomain] = useState("algebra");
  const [packArch, setPackArch] = useState("");
  const [packDiff, setPackDiff] = useState("");
  const [packLimit, setPackLimit] = useState(20);
  const [packAnswers, setPackAnswers] = useState(true);

  // BYOK Vault State
  const pref = getPreferredProvider();
  const [byokProvider, setByokProvider] = useState<AiProvider>(pref.provider);
  const [byokModel, setByokModel] = useState<string>(pref.model);
  const [byokKeyInput, setByokKeyInput] = useState("");
  const [vaultPassphrase, setVaultPassphrase] = useState("");
  const [unlockPassphrase, setUnlockPassphrase] = useState("");
  const [vaultTick, setVaultTick] = useState(0);
  const [variantArch, setVariantArch] = useState("A1");
  const [variantHarder, setVariantHarder] = useState(true);
  const [variantOutput, setVariantOutput] = useState<{ q: Question; checks: string[] } | null>(null);

  useEffect(() => {
    void detectGeminiExtension(350).then(setExtConnected);
  }, []);

  const unlocked = isVaultUnlocked();
  const encryptedExists = hasEncryptedVault();
  const currentKeys = getUnlockedKeys();
  const visibleArchs = archetypes.filter((a) => !quizSection || a.section === quizSection);

  const toggleArr = (arr: string[], val: string, setter: (v: string[]) => void) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const downloadPlatformSkill = async (platform: AiSkillPlatform) => {
    setBusy(true);
    try {
      await api.downloadSkillZip(platform, dashboard.timeframe_days || 7);
      onBankUpdated();
      onNotify(`Downloaded live ${platform.toUpperCase()} Skill package synced to your scores!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to build skill zip");
    } finally {
      setBusy(false);
    }
  };

  const launchMasterCoach = async () => {
    setBusy(true);
    try {
      const res = await api.generateGeminiPrompt({ kind: "master_coach" });
      setMasterPrompt(res.prompt);
      const launch = await sendPromptToGeminiWeb(res.prompt, { mode: "master_coach" });
      onNotify(
        launch.via === "extension"
          ? "Coach prompt sent into Gemini Web."
          : "Coach prompt copied & Gemini Web opened — paste with Cmd+V."
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to build coach prompt");
    } finally {
      setBusy(false);
    }
  };

  const buildQuizPrompt = async (openWeb: boolean) => {
    setBusy(true);
    try {
      const res = await api.generateQuizPrompt({
        archetype_codes: quizArchs,
        section: quizSection || undefined,
        module_mode: quizModuleMode,
        difficulties: quizDiffs,
        goal: quizGoal,
        count: quizCount,
      });
      setQuizPrompt(res.prompt);
      if (openWeb) {
        const launch = await sendPromptToGeminiWeb(res.prompt, { mode: "design_quiz" });
        onNotify(launch.via === "extension" ? "Quiz prompt sent into Gemini Web." : "Quiz prompt copied & Gemini Web opened.");
      } else {
        await navigator.clipboard.writeText(res.prompt);
        onNotify("Copied Quiz Designer prompt to clipboard.");
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to build quiz prompt");
    } finally {
      setBusy(false);
    }
  };

  const syncOrImportBack = async () => {
    if (!importText.trim()) return;
    setBusy(true);
    try {
      const res = await api.importGeminiNote({ content: importText, import_questions_if_json: true });
      if (res.type === "synced_session" && "synced_attempts" in res) {
        if ("dashboard" in res && res.dashboard) onDashboardUpdated(res.dashboard as DashboardData);
        else onBankUpdated();
        onNotify(`Synced ${Number(res.synced_attempts || 0)} result(s) (${Number(("mistakes_added" in res ? res.mistakes_added : 0) || 0)} added to Mistakes).`);
      } else if (res.type === "imported_questions") {
        onBankUpdated();
        onNotify(`Added ${Number(("added" in res ? res.added : 0) || 0)} new question(s) into Question Bank.`);
      } else {
        onNotify("Saved note to your local log.");
      }
      setImportText("");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to import AI output");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSessionKey = async (encryptVault: boolean) => {
    if (!byokKeyInput.trim()) return;
    saveSessionKey(byokProvider, byokKeyInput, byokModel);
    if (encryptVault) {
      try {
        await saveEncryptedVault(vaultPassphrase);
        setVaultPassphrase("");
        onNotify(`Saved & AES-GCM encrypted your ${AI_PROVIDERS[byokProvider].label} key.`);
      } catch (err) {
        onNotify(err instanceof Error ? err.message : "Encryption failed");
        return;
      }
    } else {
      onNotify(`Loaded ${AI_PROVIDERS[byokProvider].label} key in session memory (clears when tab closes).`);
    }
    setByokKeyInput("");
    setVaultTick((t) => t + 1);
  };

  const handleUnlockVault = async () => {
    try {
      await unlockEncryptedVault(unlockPassphrase);
      setUnlockPassphrase("");
      setVaultTick((t) => t + 1);
      onNotify("Unlocked encrypted BYOK key vault.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Wrong passphrase");
    }
  };

  const handleTestByokConnection = async () => {
    setBusy(true);
    try {
      savePreferences(byokProvider, byokModel);
      const res = await callByokAI({
        provider: byokProvider,
        model: byokModel,
        userPrompt: "Reply with strictly the word: READY",
        temperature: 0,
        maxTokens: 32,
      });
      onNotify(`${AI_PROVIDERS[res.provider].label} (${res.model}) responded: ${res.text.slice(0, 30)}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Connection test failed");
    } finally {
      setBusy(false);
    }
  };

  const handleStudioGenerateVariant = async () => {
    setBusy(true);
    try {
      const qRes = await api.getQuestions({ archetype_code: variantArch, include_non_official: dashboard.include_non_official, limit: 5 });
      const sample = qRes.items[0] || (await api.getQuestions({ limit: 5 })).items[0];
      if (!sample) throw new Error("No sample question found.");
      if (!isVaultUnlocked()) {
        await navigator.clipboard.writeText(buildVariantPrompt(sample, variantHarder));
        onNotify("No BYOK key unlocked — copied verified Variant Prompt to clipboard.");
        return;
      }
      const res = await generateVerifiedVariant(sample, { harder: variantHarder });
      await api.saveGeneratedVariant(res.question);
      setVariantOutput({ q: res.question, checks: res.report.checksPassed });
      onBankUpdated();
      onNotify(`Created verified ${res.question.difficulty} variant (${res.question.id})!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Variant generation failed");
    } finally {
      setBusy(false);
    }
  };

  const exportDrillPdf = async () => {
    setBusy(true);
    try {
      const domName = dashboard.domains.find((d) => d.id === packDomain)?.name || "SAT";
      await api.downloadDrillPack({
        title: `${domName}${packArch ? ` ${packArch}` : ""} (${packDiff || "Mixed"}) Study Pack`,
        domain_ids: packDomain ? [packDomain] : [],
        archetype_codes: packArch ? [packArch] : [],
        difficulties: packDiff ? [packDiff] : [],
        exclude_bluebook: dashboard.exclude_bluebook,
        include_non_official: dashboard.include_non_official,
        include_answers: packAnswers,
        limit: packLimit,
      });
      onNotify("Exported drill pack.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Export failed");
    } finally {
      setBusy(false);
    }
  };

  void vaultTick;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <header className="card">
        <div className="page-header">
          <div>
            <span className="pill pill-easy">100% Free Multi-AI Skills · Optional Zero-Trust BYOK Vault</span>
            <h1 className="page-title" style={{ marginTop: "8px" }}>
              AI Coach, Multi-Platform Skills &amp; Encrypted BYOK Vault
            </h1>
            <p className="page-subtitle">
              Works directly on free web chats (<strong>Gemini</strong>, <strong>Claude</strong>, <strong>ChatGPT</strong>) with no extension required — OR plug your own API key into the encrypted BYOK Vault to generate infinite verified variants and tutor explanations directly inside Open1600.
            </p>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void launchMasterCoach()}>
              <Sparkles size={14} /> Open Gemini Coach
            </button>
          </div>
        </div>

        <div className="cb-tabs" role="tablist" style={{ marginTop: "12px" }}>
          <button type="button" role="tab" aria-selected={tab === "skills"} className={`cb-tab ${tab === "skills" ? "active" : ""}`} onClick={() => setTab("skills")}>
            Free Multi-AI Skills &amp; Sync
          </button>
          <button type="button" role="tab" aria-selected={tab === "byok"} className={`cb-tab ${tab === "byok" ? "active" : ""}`} onClick={() => setTab("byok")}>
            BYOK Key Vault &amp; Variant Generator
          </button>
          <button type="button" role="tab" aria-selected={tab === "packs"} className={`cb-tab ${tab === "packs" ? "active" : ""}`} onClick={() => setTab("packs")}>
            Study PDFs &amp; Extension
          </button>
        </div>
      </header>

      {tab === "skills" && (
        <>
          <section className="grid-2">
            <article className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "12px" }}>
              <div>
                <span className="pill pill-blue">Synced to {dashboard.timeframe_days}-Day Plan &amp; Live Scores</span>
                <h2 style={{ margin: "8px 0 6px", fontSize: "1.08rem", display: "flex", alignItems: "center", gap: "8px" }}>
                  <FileArchive size={18} /> Export Live Skill Package (Free AI Chats)
                </h2>
                <p style={{ margin: "0 0 10px", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                  Every `.zip` bundles <code>SKILL.md</code> + your live 8-domain bars, analytics speed gaps, 46 archetypes, Desmos handbook, grammar rules, CSV index, and bank questions.
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void downloadPlatformSkill("gemini")}>
                    <Download size={14} /> Gemini Web Skill (<code>open1600-gemini-skill.zip</code>)
                  </button>
                  <button type="button" className="btn" disabled={busy} onClick={() => void downloadPlatformSkill("claude")}>
                    <Download size={14} /> Claude Skill / Project (<code>open1600-claude-project.zip</code>)
                  </button>
                  <button type="button" className="btn" disabled={busy} onClick={() => void downloadPlatformSkill("chatgpt")}>
                    <Download size={14} /> ChatGPT Custom GPT Kit (<code>open1600-chatgpt-kit.zip</code>)
                  </button>
                </div>
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                Upload in Gemini (<strong>Customize → Skills → Upload</strong>), Claude Projects/Skills, or ChatGPT Projects.
              </div>
            </article>

            <article className="card" style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <strong style={{ fontSize: "0.98rem" }}>AI Coach Commands (Click to Copy)</strong>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", maxHeight: "260px", overflowY: "auto" }}>
                {COMMAND_CHEATSHEET.map((item) => (
                  <button
                    key={item.cmd}
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(item.cmd);
                      onNotify(`Copied: ${item.cmd}`);
                    }}
                    style={{
                      textAlign: "left",
                      padding: "7px 10px",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border-subtle)",
                      background: "var(--bg-subtle)",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <code style={{ fontSize: "0.78rem", color: "var(--brand-primary)", fontWeight: 650 }}>{item.cmd}</code>
                      <Copy size={12} color="var(--text-muted)" />
                    </div>
                    <div style={{ fontSize: "0.77rem", color: "var(--text-secondary)", marginTop: "2px" }}>{item.desc}</div>
                  </button>
                ))}
              </div>
            </article>
          </section>

          <section className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <h2 style={{ margin: 0, fontSize: "1.06rem" }}>Custom Quiz Designer (Any AI Web Chat)</h2>
            <div className="grid-4">
              <label style={{ fontSize: "0.8rem", fontWeight: 650 }}>
                Section
                <select className="select" value={quizSection} onChange={(e) => setQuizSection(e.target.value as typeof quizSection)}>
                  <option value="">Mixed</option>
                  <option value="reading_writing">Reading &amp; Writing</option>
                  <option value="math">Math</option>
                </select>
              </label>
              <label style={{ fontSize: "0.8rem", fontWeight: 650 }}>
                Module Tier
                <select className="select" value={quizModuleMode} onChange={(e) => setQuizModuleMode(e.target.value as typeof quizModuleMode)}>
                  <option value="custom">Custom Mix</option>
                  <option value="module_1">Module 1 Cutoff</option>
                  <option value="module_2_hard">Hard Module 2</option>
                  <option value="module_2_easy">Standard Module 2</option>
                </select>
              </label>
              <label style={{ fontSize: "0.8rem", fontWeight: 650 }}>
                Goal
                <select className="select" value={quizGoal} onChange={(e) => setQuizGoal(e.target.value)}>
                  <option value="drill">Interactive Drill</option>
                  <option value="speed">Speed Pacing</option>
                  <option value="hard_push">1550 → 1600 Push</option>
                </select>
              </label>
              <label style={{ fontSize: "0.8rem", fontWeight: 650 }}>
                Count
                <select className="select" value={quizCount} onChange={(e) => setQuizCount(Number(e.target.value))}>
                  {[5, 8, 10, 15, 22].map((n) => (
                    <option key={n} value={n}>
                      {n} Questions
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 650 }}>Difficulty:</span>
              {(["Easy", "Medium", "Hard"] as const).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  className={`archetype-chip ${quizDiffs.includes(diff) ? "selected" : ""}`}
                  onClick={() => toggleArr(quizDiffs, diff, setQuizDiffs)}
                >
                  {diff}
                </button>
              ))}
            </div>

            <div style={{ maxHeight: "120px", overflowY: "auto", padding: "8px", background: "var(--bg-subtle)", borderRadius: "var(--radius-sm)", display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {visibleArchs.map((a) => (
                <button
                  key={a.code}
                  type="button"
                  className={`archetype-chip ${quizArchs.includes(a.code) ? "selected" : ""}`}
                  onClick={() => toggleArr(quizArchs, a.code, setQuizArchs)}
                >
                  <strong>{a.code}</strong>
                  <span>{a.name}</span>
                </button>
              ))}
            </div>

            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void buildQuizPrompt(true)}>
                <Sparkles size={14} /> Open in Gemini Web
              </button>
              <button type="button" className="btn" disabled={busy} onClick={() => void buildQuizPrompt(false)}>
                <Copy size={14} /> Generate &amp; Copy for Any AI
              </button>
            </div>

            {quizPrompt && <textarea className="textarea" rows={5} readOnly value={quizPrompt} style={{ fontFamily: "monospace", fontSize: "0.78rem" }} />}
          </section>

          <section className="grid-2">
            <article className="card" style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <strong style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <RefreshCw size={15} /> Two-Way Sync Back (<code>SAT1600_SYNC</code> &amp; Question JSON)
              </strong>
              <textarea
                className="textarea"
                rows={6}
                placeholder='Paste SAT1600_SYNC JSON block or ```json [...] ``` generated questions...'
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                style={{ fontFamily: "monospace", fontSize: "0.78rem" }}
              />
              <button type="button" className="btn btn-primary" disabled={busy || !importText.trim()} onClick={() => void syncOrImportBack()}>
                Sync Results / Import Questions
              </button>
            </article>

            <article className="card" style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>Universal Coaching Prompt (Zero Uploads)</strong>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={async () => {
                    const text = masterPrompt || (await api.generateGeminiPrompt({ kind: "master_coach" })).prompt;
                    setMasterPrompt(text);
                    await navigator.clipboard.writeText(text);
                    onNotify("Copied Master Prompt.");
                  }}
                >
                  <Copy size={13} /> Copy
                </button>
              </div>
              <textarea
                className="textarea"
                rows={6}
                readOnly
                placeholder="Click Copy or Open Gemini Coach above to generate a standalone profile prompt..."
                value={masterPrompt}
                style={{ fontFamily: "monospace", fontSize: "0.78rem" }}
              />
            </article>
          </section>
        </>
      )}

      {tab === "byok" && (
        <>
          <section className="card" style={{ borderColor: "var(--brand-primary)", display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: "1.08rem", display: "flex", alignItems: "center", gap: "7px" }}>
                  <ShieldCheck size={18} color="var(--success)" /> Zero-Trust BYOK Security Architecture
                </h2>
                <p style={{ margin: "4px 0 0", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                  Your API keys never touch Open1600 servers or logs. Session-only keys live strictly in browser memory/sessionStorage. Optional encrypted persistence uses <strong>Web Crypto PBKDF2-SHA256 (250k rounds) + AES-GCM-256</strong> with a passphrase only you know.
                </p>
              </div>
              <span className={`pill ${unlocked ? "pill-easy" : encryptedExists ? "pill-medium" : "pill"}`}>
                {unlocked ? "Vault Unlocked" : encryptedExists ? "Encrypted Vault Locked" : "No Key Set"}
              </span>
            </div>

            <div className="grid-3">
              <label style={{ fontSize: "0.82rem", fontWeight: 650 }}>
                AI Provider
                <select
                  className="select"
                  value={byokProvider}
                  onChange={(e) => {
                    const next = e.target.value as AiProvider;
                    setByokProvider(next);
                    setByokModel(AI_PROVIDERS[next].defaultModel);
                  }}
                >
                  {Object.values(AI_PROVIDERS).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label} {currentKeys[p.id] ? `(${maskApiKey(currentKeys[p.id])})` : ""}
                    </option>
                  ))}
                </select>
              </label>

              <label style={{ fontSize: "0.82rem", fontWeight: 650 }}>
                Model
                <select className="select" value={byokModel} onChange={(e) => setByokModel(e.target.value)}>
                  {AI_PROVIDERS[byokProvider].models.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>

              <div style={{ display: "flex", alignItems: "flex-end" }}>
                <a href={AI_PROVIDERS[byokProvider].docsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm" style={{ width: "100%" }}>
                  Get {AI_PROVIDERS[byokProvider].label} Key <ExternalLink size={12} />
                </a>
              </div>
            </div>

            <div className="grid-2">
              <label style={{ fontSize: "0.82rem", fontWeight: 650 }}>
                Paste API Key (never stored plaintext on disk)
                <input
                  type="password"
                  autoComplete="off"
                  className="input"
                  placeholder={AI_PROVIDERS[byokProvider].keyPlaceholder}
                  value={byokKeyInput}
                  onChange={(e) => setByokKeyInput(e.target.value)}
                />
              </label>
              <label style={{ fontSize: "0.82rem", fontWeight: 650 }}>
                Optional Passphrase (only if saving encrypted vault across restarts)
                <input
                  type="password"
                  autoComplete="new-password"
                  className="input"
                  placeholder="Min 4 chars (leave blank for session-only)"
                  value={vaultPassphrase}
                  onChange={(e) => setVaultPassphrase(e.target.value)}
                />
              </label>
            </div>

            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
              <button type="button" className="btn btn-primary btn-sm" disabled={!byokKeyInput.trim()} onClick={() => void handleSaveSessionKey(false)}>
                <KeyRound size={13} /> Use for This Session Only
              </button>
              <button
                type="button"
                className="btn btn-sm"
                disabled={!byokKeyInput.trim() || vaultPassphrase.length < 4}
                onClick={() => void handleSaveSessionKey(true)}
              >
                <Lock size={13} /> Save Encrypted (AES-GCM)
              </button>
              <button type="button" className="btn btn-sm" disabled={!unlocked || busy} onClick={() => void handleTestByokConnection()}>
                <CheckCircle2 size={13} /> Test Connection
              </button>
              <button
                type="button"
                className="btn btn-sm"
                disabled={!unlocked}
                onClick={() => {
                  lockVaultInMemory();
                  setVaultTick((t) => t + 1);
                  onNotify("Cleared unlocked keys from session memory.");
                }}
              >
                Lock Session
              </button>
              <button
                type="button"
                className="btn btn-sm btn-danger"
                onClick={() => {
                  wipeAllVaultKeys();
                  setVaultTick((t) => t + 1);
                  onNotify("Wiped all keys from memory, sessionStorage, and encrypted vault.");
                }}
              >
                <Trash2 size={13} /> Wipe All Keys
              </button>
            </div>

            {encryptedExists && !unlocked && (
              <div style={{ display: "flex", gap: "8px", alignItems: "center", paddingTop: "8px", borderTop: "1px solid var(--border-subtle)" }}>
                <input
                  type="password"
                  className="input"
                  style={{ maxWidth: "280px" }}
                  placeholder="Enter passphrase to unlock saved keys..."
                  value={unlockPassphrase}
                  onChange={(e) => setUnlockPassphrase(e.target.value)}
                />
                <button type="button" className="btn btn-primary btn-sm" disabled={!unlockPassphrase} onClick={() => void handleUnlockVault()}>
                  <Unlock size={13} /> Unlock Vault
                </button>
              </div>
            )}
          </section>

          {/* Infinite Verified Variant Studio */}
          <section className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <h2 style={{ margin: 0, fontSize: "1.06rem", display: "flex", alignItems: "center", gap: "7px" }}>
              <Wand2 size={17} color="var(--gemini-accent)" /> Infinite Verified Question Variant Generator
            </h2>
            <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--text-secondary)" }}>
              Done with official College Board questions? Generate fresh, re-skinned clones for any archetype — preserving SAT logic while validating unique choices, LaTeX delimiters, and a second-pass accuracy verification before saving into Question Bank.
            </p>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
              <select className="select" style={{ maxWidth: "340px" }} value={variantArch} onChange={(e) => setVariantArch(e.target.value)}>
                {archetypes.map((a) => (
                  <option key={a.code} value={a.code}>
                    {a.code} · {a.name}
                  </option>
                ))}
              </select>
              <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "0.84rem" }}>
                <input type="checkbox" checked={variantHarder} onChange={(e) => setVariantHarder(e.target.checked)} />
                Push Harder (Module 2 Rigor)
              </label>
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void handleStudioGenerateVariant()}>
                <Wand2 size={14} /> {unlocked ? (busy ? "Generating & Verifying..." : "Generate Verified Variant") : "Copy Variant Prompt (Free)"}
              </button>
            </div>

            {variantOutput && (
              <div className="card" style={{ borderColor: "var(--success)", background: "var(--success-bg)" }}>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "8px" }}>
                  <span className="pill pill-easy">Verified &amp; Saved ({variantOutput.q.id})</span>
                  {variantOutput.checks.map((c) => (
                    <span key={c} className="pill">
                      {c}
                    </span>
                  ))}
                </div>
                {variantOutput.q.passage && <MathText text={variantOutput.q.passage} />}
                <MathText text={variantOutput.q.prompt} />
                {variantOutput.q.choices.length > 0 && (
                  <ul style={{ margin: "6px 0", paddingLeft: "18px", fontSize: "0.86rem" }}>
                    {variantOutput.q.choices.map((c) => (
                      <li key={c.label}>
                        <strong>{c.label}.</strong> <MathText text={c.text} />
                      </li>
                    ))}
                  </ul>
                )}
                <div style={{ fontSize: "0.85rem", marginTop: "6px" }}>
                  <strong>Answer:</strong> {variantOutput.q.correct_answer}
                  <MathText text={variantOutput.q.rationale} />
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {tab === "packs" && (
        <section className="grid-2">
          <article className="card" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <h2 style={{ margin: 0, fontSize: "1.05rem", display: "flex", alignItems: "center", gap: "7px" }}>
              <FileDown size={17} /> Export Study Pack (PDF locally / Markdown on Vercel)
            </h2>
            <div className="grid-2">
              <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
                Domain
                <select className="select" value={packDomain} onChange={(e) => setPackDomain(e.target.value)}>
                  <option value="">All 8 Domains</option>
                  {dashboard.domains.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.bars}/7)
                    </option>
                  ))}
                </select>
              </label>
              <label style={{ fontSize: "0.8rem", fontWeight: 600 }}>
                Archetype
                <select className="select" value={packArch} onChange={(e) => setPackArch(e.target.value)}>
                  <option value="">Any Archetype</option>
                  {archetypes.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.code} · {a.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
              <select className="select" style={{ width: "140px" }} value={packDiff} onChange={(e) => setPackDiff(e.target.value)}>
                <option value="">All Difficulties</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
              <input type="number" min={5} max={40} className="input" style={{ width: "80px" }} value={packLimit} onChange={(e) => setPackLimit(Math.max(1, Math.min(40, Number(e.target.value))))} />
              <label style={{ fontSize: "0.82rem", display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <input type="checkbox" checked={packAnswers} onChange={(e) => setPackAnswers(e.target.checked)} /> Answer Key
              </label>
            </div>
            <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => void exportDrillPdf()}>
              <Download size={14} /> Download Study Pack
            </button>
          </article>

          <article className="card" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0, fontSize: "1.05rem", display: "flex", alignItems: "center", gap: "7px" }}>
                <Puzzle size={17} /> Optional Chrome Extension Bridge
              </h2>
              <span className={`pill ${extConnected ? "pill-easy" : "pill"}`}>
                <CheckCircle2 size={12} /> {extConnected ? "Connected" : "Optional"}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: "0.83rem", color: "var(--text-secondary)" }}>
              Optional helper for 1-click prompt auto-pasting on <code>gemini.google.com</code> + a floating <strong>Save to Open1600</strong> pill.
            </p>
            <ol style={{ margin: 0, paddingLeft: "18px", fontSize: "0.82rem" }}>
              <li>Open <code>chrome://extensions</code> and turn on <strong>Developer mode</strong>.</li>
              <li>Click <strong>Load unpacked</strong> and pick <code>chrome-extension/</code>.</li>
            </ol>
          </article>
        </section>
      )}
    </div>
  );
}
