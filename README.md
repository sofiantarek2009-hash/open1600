# Open1600 — Free, Open-Source Digital SAT Prep & Multi-AI Coach

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Built with React + TypeScript](https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript-0284c7.svg)](frontend/)
[![Backend: FastAPI + SQLite](https://img.shields.io/badge/Local%20Backend-FastAPI%20%2B%20SQLite-059669.svg)](backend/)
[![Runs 100% Free on Vercel or Local](https://img.shields.io/badge/Hosting-Browser--Native%20Vercel%20%2B%20Local-111827.svg)](#quick-start)

**Open1600** is a completely free, open-source, privacy-first Digital SAT preparation platform engineered to bridge the gap from a baseline diagnostic score up to **1580–1600** on a customizable **7-to-30-day schedule** — with **zero paywalls, zero paid subscriptions, and full local privacy**.

It runs **100% client-side in any modern browser** (ready for free static deployment on Vercel) or **locally with Python FastAPI + SQLite + PyMuPDF**, and connects seamlessly to **Gemini Web**, **Claude**, and **ChatGPT** via downloadable skill packages (`SKILL.md`) or encrypted Bring-Your-Own-Key (BYOK) coaching.

---

## Live Web App

- **Live Web App (Zero Setup):** https://open1600.vercel.app
- **Source Code (MIT License):** https://github.com/sofiantarek2009-hash/open1600

Open **https://open1600.vercel.app** and start solving immediately across **500 built-in original SAT questions** (`300` Math + `200` R&W) with **no login, no PDF upload required, and zero blocking setup modals**. Everything runs inside your browser using `localStorage`, Web Crypto (`PBKDF2` + `AES-GCM`), JSZip, KaTeX, and `pdfjs-dist`.

---

## Why Open1600 Exists (vs. Paid Prep Platforms)

Most SAT prep sites charge monthly fees, lock explanations behind paywalls, hide timing bottlenecks when accuracy reaches 90%+, or treat every math miss as generic "Algebra." Open1600 fixes all of those:

- **Adaptive Digital SAT Simulation:** Simulates official Module 1 → Hard/Standard Module 2 adaptive routing (score equating) plus targeted **Module 1 Cutoff**, **Module 2 Hard**, **Module 2 Standard**, and **Rapid Drill** modes.
- **8-Domain 7-Bar Tracker & 46 Specific Archetypes:** Maps every item to the official College Board 8 domains (`R&W`: Information & Ideas, Craft & Structure, Expression of Ideas, Standard English Conventions; `Math`: Algebra, Advanced Math, Problem-Solving & Data Analysis, Geometry & Trigonometry) and drills down into **46 recurring archetypes** (`A1–A8`, `M1–M9`, `S1–S7`, `G1–G8`, `E1–E5`, `X1–X2`, `I1–I4`, `C1–C3`).
- **Simple & Deep Timing Analytics + Missing-to-1600 Engine:**
  - Tracks speed vs. official budgets (`71s/Q` R&W, `95s/Q` Math) so a `1550` scorer who spends `150s` on `M8` Systems or `G4` Circles gets concrete speed prescriptions instead of generic praise.
  - Interactive **Accuracy × Speed Quadrant**, **Confidence Calibration** (blind-spot detection on missed High-Confidence items), **Desmos vs. Algebraic Speed Delta**, and **What-If Domain Score Simulator**.
- **1600 Hard Gauntlet, 3-Lives Survival & Time-Pressure Modes:** Train under tighter time multipliers (`1.0x`, `0.85x`, `0.75x`, `0.60x`) and 3-Lives Survival gauntlets so official test pacing feels relaxed.
- **Compressed SM-2 Spaced Mistakes Clinic:** Automatically schedules missed items on a `2h → 8h → 24h → 72h` accelerated curve with Confidence & Solve Method tags and a collapsible Scratchpad drawer.
- **Built-In Site Manual & 39-Term Searchable Glossary (`ManualView.tsx`):** Every score bar, SAT timing rule, analytics bottleneck metric, shortcut key, and AI concept is defined clearly inside **How to Use & Glossary**, with 1-click drill links directly inside each guide.
- **Interactive Desmos Lab & Study Guides:** Step-by-step Desmos shortcuts (`~` regression, random-`X` list equivalence checks, circle intersections, Degree-mode alerts), Top 12 Hard Module traps, Decision Tree, Test-Day Checklist, and curated **free external resources**.
- **Multi-AI Skill Exporter (Gemini / Claude / ChatGPT) + Two-Way `SAT1600_SYNC`:**
  - Downloads self-contained skill ZIP kits (`SKILL.md`, `CLAUDE_PROJECT_INSTRUCTIONS.md`, `CHATGPT_CUSTOM_GPT_INSTRUCTIONS.md`) containing your live domain profile, archetype playbook, Desmos handbook, grammar rules, math formulas, CSV index, and bank — **100% free** on web chat UIs.
  - Paste any `SAT1600_SYNC` JSON block back into Open1600 to update local progress, analytics, and mistake logs.
- **Client-Side & Local PDF Ingestion:** Parse your own legally downloaded College Board SAT Suite Question Bank PDFs directly in the browser (`pdfjs-dist`) on Vercel, or locally with PyMuPDF (`pymupdf`) for high-DPI diagram crops.
- **Verified AI Question Variant Generator (BYOK):** Once you finish the question bank, optionally generate fresh isomorphic variants with strict structural, balanced-LaTeX, and single-correct-choice checks before saving.
- **Strict Opt-In Gate for Non-Official Questions:** Ships with **500** built-in starter questions (`300` Math + `200` R&W covering all 8 domains and 46 archetypes) active immediately by default, plus **32** clearly labeled **Non-Official Hard Module 2** practice items (`20` Math + `12` R&W; `532` total when enabled) that remain **OFF** (`include_non_official = false`) unless explicitly opted in.

---

## Security & Zero-Trust BYOK Architecture

Open1600 treats user API keys as untrusted to store anywhere in plaintext or server logs. See [SECURITY.md](SECURITY.md) for the full threat model and cryptographic details:

- **Client-Side Encrypted Vault (`frontend/src/lib/keyVault.ts`):** When you choose to persist a key across browser sessions, it is encrypted locally using **Web Crypto `PBKDF2-HMAC-SHA256` (250,000 iterations + random 16-byte salt)** and **`AES-GCM-256` (random 12-byte IV)** — passphrase-protected, with a 1-click **Lock** and **Wipe All Keys** control.
- **Session-Only Option:** Optionally keep keys strictly in `sessionStorage` so closing the tab erases them immediately.
- **Zero-Logging Stateless Proxy (`api/ai-proxy.js`):** Forwards BYOK calls for Anthropic, OpenAI, and Google Gemini via the `X-User-API-Key` header strictly in memory — zero key persistence, zero `localStorage` key dumps on the server, `64 KB` payload cap, `Sec-Fetch-Site` check, and `Cache-Control: no-store`.
- **Hash-Based Content Security Policy (`vercel.json`):** No `'unsafe-inline'` scripts (`script-src 'self' 'sha256-...'`), strict `object-src 'none'`, `frame-ancestors 'none'`, `X-Frame-Options: DENY`, and scoped `connect-src` / `frame-src`.

---

## Start From Zero

A fresh install or first visit shows **no projected score** and no pre-filled data. Everything (score, bars, progress) is stored only in your browser. To personalize it, open **Set Starting Point** and enter your practice-test score and the 0–7 bars for each of the 8 domains, or just start solving.

## Tech Stack

| Layer | Tools |
| --- | --- |
| Web app | React 18, TypeScript, Vite, KaTeX, pdfjs-dist (in-browser PDF import) |
| Local mode | Python 3.12, FastAPI, SQLite, PyMuPDF, pytest |
| Hosting | Vercel (static site + one stateless serverless BYOK proxy) |
| Browser add-on | Chrome Manifest V3 extension (Gemini Web companion dock) |
| Study logic | Bayesian 8-domain bar mastery, SM-2 spaced repetition, adaptive module routing |

```mermaid
flowchart LR
  A[Browser UI] --> B[Local engine + IndexedDB/localStorage]
  A -->|optional BYOK| C[Vercel AI proxy]
  D[Chrome extension] <--> A
  D --> E[Gemini Web]
  F[FastAPI + SQLite + PyMuPDF] -.local mode.-> A
```

## Importing a Question-Bank File

On the Import page you can drop a `.jsonl` or `.jsonl.gz` file (one `{"id","source","raw"}` record per line) as well as PDFs. It is parsed in your browser and stored only on your device; nothing is uploaded and no question data is in this repository. Math questions whose equations are images in the source file are skipped, because their text is incomplete.

## Question Counts (Honest Version)

- **500** original questions ship with the app (all active by default), plus **32** optional non-official hard questions (off by default).
- The official College Board Educator Question Bank is much larger (roughly 2,650–3,500+ questions). It is copyrighted, so it is not bundled: export the PDFs yourself and import them in the app (in-browser or `./start.sh` mode).
- After that, an AI key (BYOK) can generate unlimited similar variants.

## Gemini Web Hookup

Export the skill ZIP from the app and upload it to Gemini, ChatGPT, or Claude: tutoring, grading, Desmos methods and study guides all run inside the chat. The Chrome extension adds a timer, a Desmos button, prompt shortcuts and sync with the app. Gemini Web cannot run the app's UI itself, so the app (dashboard, saved progress) and the chat stay linked through the extension and exported files.

## Quick Start

### Option 1: Instant Web App (Vercel / Browser-Only)
Open **https://open1600.vercel.app** — **zero installation or account needed**.

1. Click **Start Solving Now**, **Full Adaptive SAT Test**, or **Hard Module 2 Gauntlet** directly from Overview to begin practicing across all **500 built-in questions**.
2. Open **How to Use & Glossary** in the sidebar anytime for clear explanations, keyboard shortcuts, and definitions, or click **Set My Baseline** when you want to enter your own score bars.
3. Optionally expand the **PDF / JSON Importer** inside **Question Bank** to parse your own College Board Question Bank PDFs locally in the browser (`pdfjs-dist`), or download your free **Gemini**, **Claude**, or **ChatGPT** Skill ZIP under **AI Coach & Skills**.

### Option 2: Run Locally with Python FastAPI + SQLite + PyMuPDF
Ideal if you want crisp PyMuPDF visual diagram cropping on imported College Board PDFs and SQLite persistence:

```bash
chmod +x start.sh
./start.sh
```

Then open **http://127.0.0.1:8000** in your browser.

### Optional Chrome Extension (`chrome-extension/`)
Adds optional 1-click prompt auto-pasting on `gemini.google.com` and a floating **Save to Open1600** button (supports both localhost and `*.vercel.app`):
1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select the `chrome-extension/` folder.

---

## CLI Commands (Local Mode)

```bash
uv run python -m backend.cli stats
uv run python -m backend.cli ingest raw_pdfs/
uv run python -m backend.cli export-skill --out data/exports/open1600-coach.zip
uv run python -m backend.cli export-packs --out data/exports/open1600-domain-packs.zip
uv run python -m backend.cli export-drill --domain algebra --difficulty Hard --limit 20 --out data/exports/algebra-hard.pdf
uv run python -m backend.export_web_seed
```

---

## Exporting Your Own Official Digital SAT PDFs (Free)

1. Visit [satsuitequestionbank.collegeboard.org](https://satsuitequestionbank.collegeboard.org/).
2. Select **Assessment: SAT** and choose each of the **8 Domains**.
3. Check **Exclude Active Questions** so official Bluebook practice tests remain unspoiled, export PDFs with **Correct Answer & Rationale**, and drag them into **Question Bank** inside Open1600.

> **Copyright Notice:** This repository contains **zero** copyrighted College Board PDFs, scraped Bluebook practice tests, or personal user data (`raw_pdfs/`, `data/*.db*`, and `data/exports/` are excluded via `.gitignore`). All included starter and practice items are original educational material designed strictly for schema completeness and baseline calibration; users ingest their own official PDFs locally or client-side.

---

## Trademark & Non-Affiliation Disclaimer

**Open1600** is an independent, free, open-source educational software project. It is **not** affiliated with, sponsored by, endorsed by, or officially connected with **College Board**, **SAT®**, **Bluebook™**, **Desmos®**, **Google / Gemini**, **Anthropic / Claude**, or **OpenAI / ChatGPT**. All trademarks belong to their respective owners and are used solely for descriptive interoperability.

---

## License & Author

- **License:** [MIT License](LICENSE) — free for students, teachers, and contributors everywhere.
- **Created by:** **Sofian Mousa** — [@sofiantarek2009-hash](https://github.com/sofiantarek2009-hash) · `sofiantarek2009@gmail.com`
- Contributions and PRs are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md).
