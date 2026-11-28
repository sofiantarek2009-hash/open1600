# Contributing to Open1600

Thanks for helping keep Digital SAT preparation free, fast, and transparent for everyone.

## Ground Rules

- **No Copyrighted Material**: Do **not** commit official College Board PDFs, scraped Bluebook tests, or copyrighted third-party test prep passages/questions. Keep built-in items strictly original and let students import their own local PDFs in the browser.
- **No Trademark Infringement**: Refer to SAT® and Bluebook™ only descriptively with appropriate attribution; never imply official endorsement.
- **Code & Test Hygiene**: Run tests and production builds before opening a PR:
  ```bash
  uv run python -m backend.export_web_seed
  uv run pytest -v
  cd frontend && npm run build
  node --check api/ai-proxy.js chrome-extension/service-worker.js chrome-extension/content-localhost.js chrome-extension/content-gemini.js chrome-extension/popup/popup.js
  ```

## High-Impact Contribution Areas

- PDF parser edge cases (`backend/ingest/cb_pdf_parser.py` & `frontend/src/engine/browserPdfParser.ts`)
- Additional verified math/verbal walkthroughs and Desmos techniques
- Accessibility (WCAG AA/AAA, keyboard shortcuts, screen reader flow)
- Automated tests & performance optimizations

Open an issue or PR against `main`, or reach out via GitHub (`@sofiantarek2009-hash`) or `sofiantarek2009@gmail.com`.
