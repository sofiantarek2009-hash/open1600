/**
 * Open1600 Zero-Trust BYOK Key Vault
 *
 * Keys default to volatile memory / sessionStorage (cleared automatically on tab close).
 * Optional persistent vault uses standard Baseline Web Crypto:
 *   PBKDF2-HMAC-SHA256 (250,000 iterations, random 16-byte salt) -> AES-GCM-256 (random 12-byte IV).
 * Passphrases are never stored anywhere.
 */

import type { AiProvider } from "../types";

export interface ProviderPreset {
  id: AiProvider;
  label: string;
  defaultModel: string;
  models: string[];
  keyPlaceholder: string;
  docsUrl: string;
}

export const AI_PROVIDERS: Record<AiProvider, ProviderPreset> = {
  gemini: {
    id: "gemini",
    label: "Google Gemini",
    defaultModel: "gemini-2.5-flash",
    models: ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash"],
    keyPlaceholder: "AIza...",
    docsUrl: "https://aistudio.google.com/apikey",
  },
  openai: {
    id: "openai",
    label: "OpenAI",
    defaultModel: "gpt-4.1-mini",
    models: ["gpt-4.1-mini", "gpt-4.1", "o4-mini"],
    keyPlaceholder: "sk-proj-...",
    docsUrl: "https://platform.openai.com/api-keys",
  },
  anthropic: {
    id: "anthropic",
    label: "Anthropic Claude",
    defaultModel: "claude-sonnet-4-20250514",
    models: ["claude-sonnet-4-20250514", "claude-3-5-haiku-latest"],
    keyPlaceholder: "sk-ant-...",
    docsUrl: "https://console.anthropic.com/settings/keys",
  },
};

export interface VaultKeys {
  gemini?: string;
  openai?: string;
  anthropic?: string;
  activeProvider?: AiProvider;
  activeModel?: Record<AiProvider, string>;
}

interface EncryptedVaultBlob {
  v: 1;
  alg: "PBKDF2-AES-GCM";
  iter: number;
  salt: string;
  iv: string;
  ct: string;
}

const SESSION_KEY = "open1600_session_keys_v1";
const ENCRYPTED_STORAGE_KEY = "open1600_encrypted_vault_v1";
const PREFS_STORAGE_KEY = "open1600_ai_prefs_v1";
const PBKDF2_ITERATIONS = 250000;

let memoryKeys: VaultKeys = {};

function bytesToB64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function loadSessionFallback(): VaultKeys {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as VaultKeys;
      return { ...parsed };
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export function getUnlockedKeys(): VaultKeys {
  if (Object.keys(memoryKeys).length > 0) return memoryKeys;
  const sess = loadSessionFallback();
  if (Object.keys(sess).length > 0) {
    memoryKeys = sess;
  }
  return memoryKeys;
}

export function getPreferredProvider(): { provider: AiProvider; model: string } {
  const keys = getUnlockedKeys();
  try {
    const prefs = JSON.parse(localStorage.getItem(PREFS_STORAGE_KEY) || "{}") as {
      provider?: AiProvider;
      models?: Partial<Record<AiProvider, string>>;
    };
    const p: AiProvider =
      keys.activeProvider || prefs.provider || (keys.gemini ? "gemini" : keys.openai ? "openai" : keys.anthropic ? "anthropic" : "gemini");
    const m = keys.activeModel?.[p] || prefs.models?.[p] || AI_PROVIDERS[p].defaultModel;
    return { provider: p, model: m };
  } catch {
    return { provider: "gemini", model: AI_PROVIDERS.gemini.defaultModel };
  }
}

export function savePreferences(provider: AiProvider, model: string): void {
  try {
    const prev = JSON.parse(localStorage.getItem(PREFS_STORAGE_KEY) || "{}") as {
      provider?: AiProvider;
      models?: Partial<Record<AiProvider, string>>;
    };
    const next = {
      provider,
      models: { ...(prev.models || {}), [provider]: model },
    };
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function saveSessionKey(provider: AiProvider, apiKey: string, model?: string): void {
  const trimmed = apiKey.trim();
  const current = { ...getUnlockedKeys() };
  if (trimmed) {
    current[provider] = trimmed;
  } else {
    delete current[provider];
  }
  current.activeProvider = provider;
  current.activeModel = {
    gemini: current.activeModel?.gemini || AI_PROVIDERS.gemini.defaultModel,
    openai: current.activeModel?.openai || AI_PROVIDERS.openai.defaultModel,
    anthropic: current.activeModel?.anthropic || AI_PROVIDERS.anthropic.defaultModel,
    ...(model ? { [provider]: model } : {}),
  };
  memoryKeys = current;
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(current));
  } catch {
    // memory only
  }
  savePreferences(provider, current.activeModel[provider]);
}

async function deriveAesKey(passphrase: string, salt: Uint8Array, usages: KeyUsage[]): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(passphrase), "PBKDF2", false, [
    "deriveKey",
  ]);
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    usages
  );
}

export function hasEncryptedVault(): boolean {
  try {
    return Boolean(localStorage.getItem(ENCRYPTED_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function isVaultUnlocked(): boolean {
  const keys = getUnlockedKeys();
  return Boolean(keys.gemini || keys.openai || keys.anthropic);
}

export async function saveEncryptedVault(passphrase: string, keysToSave?: VaultKeys): Promise<void> {
  if (!passphrase || passphrase.length < 4) {
    throw new Error("Passphrase must be at least 4 characters.");
  }
  if (!window.crypto?.subtle) {
    throw new Error("Web Crypto API is unavailable in this browser context.");
  }
  const payload = keysToSave || getUnlockedKeys();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aesKey = await deriveAesKey(passphrase, salt, ["encrypt"]);
  const plainBytes = new TextEncoder().encode(JSON.stringify(payload));
  const cipherBuf = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource }, aesKey, plainBytes);
  const blob: EncryptedVaultBlob = {
    v: 1,
    alg: "PBKDF2-AES-GCM",
    iter: PBKDF2_ITERATIONS,
    salt: bytesToB64(salt),
    iv: bytesToB64(iv),
    ct: bytesToB64(new Uint8Array(cipherBuf)),
  };
  localStorage.setItem(ENCRYPTED_STORAGE_KEY, JSON.stringify(blob));
}

export async function unlockEncryptedVault(passphrase: string): Promise<VaultKeys> {
  const raw = localStorage.getItem(ENCRYPTED_STORAGE_KEY);
  if (!raw) throw new Error("No encrypted key vault found.");
  const blob = JSON.parse(raw) as EncryptedVaultBlob;
  const salt = b64ToBytes(blob.salt);
  const iv = b64ToBytes(blob.iv);
  const ct = b64ToBytes(blob.ct);
  const aesKey = await deriveAesKey(passphrase, salt, ["decrypt"]);
  try {
    const plainBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv: iv as BufferSource }, aesKey, ct as BufferSource);
    const decoded = JSON.parse(new TextDecoder().decode(plainBuf)) as VaultKeys;
    memoryKeys = decoded;
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(decoded));
    } catch {
      // ignore
    }
    return decoded;
  } catch {
    throw new Error("Incorrect passphrase or corrupted encrypted vault.");
  }
}

export function lockVaultInMemory(): void {
  memoryKeys = {};
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export function wipeAllVaultKeys(): void {
  lockVaultInMemory();
  try {
    localStorage.removeItem(ENCRYPTED_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function maskApiKey(key?: string): string {
  if (!key || key.length < 8) return "";
  return `${key.slice(0, 4)}••••${key.slice(-4)}`;
}

async function callProviderDirect(
  provider: AiProvider,
  model: string,
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
  temperature: number,
  maxTokens: number
): Promise<string> {
  if (provider === "gemini") {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          ...(systemPrompt ? { systemInstruction: { parts: [{ text: systemPrompt }] } } : {}),
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: { temperature, maxOutputTokens: maxTokens },
        }),
      }
    );
    const data = (await resp.json()) as {
      error?: { message?: string };
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    if (!resp.ok) throw new Error(data.error?.message || `Gemini HTTP ${resp.status}`);
    return (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("\n").trim();
  }

  if (provider === "openai") {
    const resp = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature,
        max_tokens: maxTokens,
        messages: [
          ...(systemPrompt ? [{ role: "system", content: systemPrompt }] : []),
          { role: "user", content: userPrompt },
        ],
      }),
    });
    const data = (await resp.json()) as {
      error?: { message?: string };
      choices?: Array<{ message?: { content?: string } }>;
    };
    if (!resp.ok) throw new Error(data.error?.message || `OpenAI HTTP ${resp.status}`);
    return data.choices?.[0]?.message?.content?.trim() || "";
  }

  throw new Error(
    "Anthropic calls from static preview require /api/ai-proxy (automatically active on Vercel and local ./start.sh)."
  );
}

export async function callByokAI(opts: {
  provider?: AiProvider;
  model?: string;
  systemPrompt?: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
}): Promise<{ text: string; provider: AiProvider; model: string }> {
  const pref = getPreferredProvider();
  const provider = opts.provider || pref.provider;
  const model = opts.model || pref.model || AI_PROVIDERS[provider].defaultModel;
  const keys = getUnlockedKeys();
  const apiKey = (keys[provider] || "").trim();

  if (!apiKey) {
    throw new Error(
      `No ${AI_PROVIDERS[provider].label} API key is loaded. Add your key in AI Coach & Skills -> BYOK Vault (or use Free Multi-AI Skill export).`
    );
  }

  const temperature = opts.temperature ?? 0.35;
  const maxTokens = opts.maxTokens ?? 2048;
  const systemPrompt = opts.systemPrompt || "";

  // Prefer stateless same-origin /api/ai-proxy (works on Vercel & localhost ./start.sh)
  try {
    const proxyResp = await fetch("/api/ai-proxy", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-User-API-Key": apiKey,
      },
      body: JSON.stringify({
        provider,
        model,
        systemPrompt,
        userPrompt: opts.userPrompt,
        temperature,
        maxTokens,
      }),
    });

    if (proxyResp.status !== 404 && proxyResp.status !== 405) {
      const data = (await proxyResp.json()) as { text?: string; error?: string };
      if (!proxyResp.ok) {
        throw new Error(data.error || `AI request failed (${proxyResp.status})`);
      }
      return { text: data.text || "", provider, model };
    }
  } catch (err) {
    if (provider === "anthropic") {
      throw err instanceof Error ? err : new Error("Anthropic proxy request failed.");
    }
  }

  // Fallback for vite preview (without Vercel /api/ai-proxy) for CORS-capable endpoints
  const text = await callProviderDirect(provider, model, apiKey, systemPrompt, opts.userPrompt, temperature, maxTokens);
  return { text, provider, model };
}
