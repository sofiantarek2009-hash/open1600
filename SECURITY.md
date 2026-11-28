# Security Policy — Open1600

Open1600 is a free, open-source, browser-first Digital SAT preparation platform designed around a **zero-trust Bring-Your-Own-Key (BYOK)** architecture.

## Architecture & Security Guarantees

1. **Zero Server-Side Key Storage or Logging**
   - When using BYOK (Google Gemini, OpenAI, Anthropic), your API key never touches a database, disk, analytics tool, or server log.
   - The optional stateless proxy ([`api/ai-proxy.js`](api/ai-proxy.js) on Vercel, `/api/ai-proxy` locally) forwards your `X-User-API-Key` header strictly in memory to the official provider endpoint (`generativelanguage.googleapis.com`, `api.openai.com`, or `api.anthropic.com`), rejects unexpected `Sec-Fetch-Site` origins, caps payload size at 64 KB, and responds with `Cache-Control: no-store`.

2. **Browser Key Vault Encryption**
   - By default, API keys live only in volatile memory or `sessionStorage` and vanish when you close the tab.
   - If you opt into persistent encrypted storage, Open1600 encrypts keys locally in the browser using standard **Web Crypto API** primitives (**PBKDF2-HMAC-SHA256**, 250,000 iterations, random 16-byte salt -> **AES-GCM-256** with random 12-byte IV). Only the ciphertext is written to `localStorage`; your passphrase is never stored.
   - A one-click **Wipe All Keys** control immediately clears memory, `sessionStorage`, and encrypted vault ciphertext.

3. **Content Security Policy & DOM XSS Hardening**
   - Production Vercel headers ([`vercel.json`](vercel.json)) enforce `object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'none'`, `frame-src https://www.desmos.com`, and hash-pinned `script-src 'self' 'sha256-...'` (no `'unsafe-inline'` scripts).
   - `connect-src` restricts outbound browser requests strictly to `'self'` and the three official AI API origins (`generativelanguage.googleapis.com`, `api.openai.com`, `api.anthropic.com`).
   - User/AI Markdown and math pass through native `Element.setHTML()` (or a hardened DOMPurify fallback when `Element.setHTML` is unavailable) before KaTeX renders with `trust: false`.

## Reporting a Vulnerability

If you discover a security issue, please email **Sofian Mousa** at **sofiantarek2009@gmail.com** rather than posting exploit details in a public GitHub issue first. I will investigate and patch validated reports promptly.
