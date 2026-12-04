/**
 * IndexedDB persistent store for user-imported questions & PDF binary blobs.
 *
 * Replaces the previous localStorage bottleneck (which had a ~5 MB cap and
 * rewrote the entire state on every question). Supports storing thousands of
 * official College Board questions alongside the original PDF binary blobs for
 * crisp on-demand HiDPI <canvas> crop rendering.
 */

import type { Question } from "../types";

const DB_NAME = "open1600_imported_bank_v1";
const DB_VERSION = 1;
const STORE_QUESTIONS = "questions";
const STORE_PDF_BLOBS = "pdf_blobs";

export interface StoredPdfBlob {
  key: string;
  filename: string;
  bytes: ArrayBuffer;
  importedAt: string;
}

let importedQuestionsCache: Question[] = [];
let bundledCbQuestions: Question[] = [];
let hydrated = false;
let hydratePromise: Promise<Question[]> | null = null;
const memoryPdfBlobs = new Map<string, ArrayBuffer>();

function hasIndexedDb(): boolean {
  return typeof indexedDB !== "undefined";
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDb()) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_QUESTIONS)) {
        db.createObjectStore(STORE_QUESTIONS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_PDF_BLOBS)) {
        db.createObjectStore(STORE_PDF_BLOBS, { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Failed to open IndexedDB"));
  });
}

function txPromise<T>(tx: IDBTransaction, onCompleteValue: () => T): Promise<T> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(onCompleteValue());
    tx.onerror = () => reject(tx.error || new Error("IndexedDB transaction error"));
    tx.onabort = () => reject(tx.error || new Error("IndexedDB transaction aborted"));
  });
}

/**
 * Load all imported questions from IndexedDB into the synchronous memory cache.
 * Also migrates any legacy `custom_questions` stored in localStorage.
 */
export async function hydrateImportedBank(
  legacyQuestions?: Question[],
  onMigratedLegacy?: () => void,
  normalizeBundled?: (q: Question) => Question
): Promise<Question[]> {
  if (hydrated) {
    if (legacyQuestions && legacyQuestions.length > 0) {
      await upsertImportedQuestionsBatch(legacyQuestions);
      onMigratedLegacy?.();
    }
    return getImportedQuestionsSync();
  }
  if (hydratePromise) return hydratePromise;

  hydratePromise = (async () => {
    if (hasIndexedDb()) {
      try {
        const db = await openDb();
        const loaded = await new Promise<Question[]>((resolve, reject) => {
          const tx = db.transaction(STORE_QUESTIONS, "readonly");
          const store = tx.objectStore(STORE_QUESTIONS);
          const req = store.getAll();
          req.onsuccess = () => resolve((req.result as Question[]) || []);
          req.onerror = () => reject(req.error || new Error("Failed to read imported questions"));
        });
        db.close();
        importedQuestionsCache = loaded;
      } catch {
        // Ignore IndexedDB read failures and keep memory cache
      }
    }

    // Load bundled private College Board pack if present under /cb_pack/questions.json (zero IndexedDB duplication)
    if (typeof window !== "undefined" && typeof fetch === "function") {
      try {
        const resp = await fetch("/cb_pack/questions.json?v=5", { cache: "no-cache" });
        if (resp.ok) {
          const ct = resp.headers.get("content-type") || "";
          if (ct.includes("application/json") || ct.includes("text/plain")) {
            const parsed = (await resp.json()) as unknown;
            if (Array.isArray(parsed)) {
              const rawItems = parsed as Question[];
              bundledCbQuestions = normalizeBundled ? rawItems.map(normalizeBundled) : rawItems;
            }
          }
        }
      } catch {
        bundledCbQuestions = [];
      }
    }

    hydrated = true;

    if (legacyQuestions && legacyQuestions.length > 0) {
      await upsertImportedQuestionsBatch(legacyQuestions);
      onMigratedLegacy?.();
    }
    return getImportedQuestionsSync();
  })();

  return hydratePromise;
}

export function getUserUploadedQuestionsSync(): Question[] {
  return importedQuestionsCache;
}

const CB_SOURCE_SET = new Set(["college_board_qb", "college_board_linear"]);

export function canonicalCbId(id: string): string {
  const s = String(id || "").trim().toLowerCase();
  const m = /^(?:(?:cb|qb)[_-]+)+([0-9a-f]{6,12})$/i.exec(s);
  if (m) return m[1].toLowerCase();
  return s.replace(/^(?:cb|qb)[_-]+/i, "").replace(/^[_-]+/, "");
}

export function getBundledCbIdSet(): Set<string> {
  return new Set(bundledCbQuestions.map((q) => canonicalCbId(q.id)));
}

export function isShadowedOrCorruptedCbImport(q: Question, bundledIds = getBundledCbIdSet()): boolean {
  const cid = canonicalCbId(q.id);
  if (bundledIds.has(cid)) return true;
  if (/^(?:cb|qb)[_-]+/i.test(String(q.id || "").trim())) return true;
  if (!CB_SOURCE_SET.has(q.source)) return false;
  if (q.section === "math" && !q.image_path && (!q.pdf_ref || q.pdf_ref.stem_spans.length === 0)) {
    return true;
  }
  if (/\bAnswer\s+A\.\s*/i.test(q.prompt || "")) return true;
  return false;
}

export function getImportedQuestionsSync(): Question[] {
  if (bundledCbQuestions.length === 0) return importedQuestionsCache;
  if (importedQuestionsCache.length === 0) return bundledCbQuestions;
  // The curated bundled pack is authoritative for Official CB ids (including legacy cb_* / cb__* IndexedDB imports):
  // stale browser-parsed copies must never override or duplicate it.
  const bundledIds = getBundledCbIdSet();
  const out: Question[] = [...bundledCbQuestions];
  for (const q of importedQuestionsCache) {
    if (isShadowedOrCorruptedCbImport(q, bundledIds)) continue;
    out.push(q);
  }
  return out;
}

/** Drop stale or corrupted user-imported Official CB copies (including legacy cb__* IDs). */
export async function purgeShadowedCbImports(): Promise<number> {
  if (bundledCbQuestions.length === 0 || importedQuestionsCache.length === 0) return 0;
  const bundledIds = getBundledCbIdSet();
  const stale = importedQuestionsCache.filter((q) => isShadowedOrCorruptedCbImport(q, bundledIds));
  if (stale.length === 0) return 0;
  importedQuestionsCache = importedQuestionsCache.filter((q) => !isShadowedOrCorruptedCbImport(q, bundledIds));
  if (hasIndexedDb()) {
    try {
      const db = await openDb();
      const tx = db.transaction(STORE_QUESTIONS, "readwrite");
      const store = tx.objectStore(STORE_QUESTIONS);
      for (const q of stale) store.delete(q.id);
      await txPromise(tx, () => undefined);
      db.close();
    } catch {
      // cache already updated; ignore storage failure
    }
  }
  return stale.length;
}

export async function upsertImportedQuestionsBatch(
  items: Question[]
): Promise<{ added: number; updated: number }> {
  if (!items.length) return { added: 0, updated: 0 };

  const byId = new Map<string, Question>();
  for (const existing of importedQuestionsCache) {
    byId.set(existing.id, existing);
  }

  let added = 0;
  let updated = 0;
  for (const q of items) {
    if (byId.has(q.id)) {
      updated += 1;
    } else {
      added += 1;
    }
    byId.set(q.id, q);
  }
  importedQuestionsCache = Array.from(byId.values());
  hydrated = true;

  if (hasIndexedDb()) {
    try {
      const db = await openDb();
      const tx = db.transaction(STORE_QUESTIONS, "readwrite");
      const store = tx.objectStore(STORE_QUESTIONS);
      for (const q of items) {
        store.put(q);
      }
      await txPromise(tx, () => undefined);
      db.close();
    } catch {
      // Fallback: cache stays populated for current session
    }
  }

  return { added, updated };
}

export async function savePdfBlob(
  key: string,
  filename: string,
  bytes: ArrayBuffer
): Promise<void> {
  // Always keep a copy in memory for immediate rendering during the same session
  memoryPdfBlobs.set(key, bytes.slice(0));
  if (!hasIndexedDb()) return;

  try {
    const db = await openDb();
    const tx = db.transaction(STORE_PDF_BLOBS, "readwrite");
    const store = tx.objectStore(STORE_PDF_BLOBS);
    const record: StoredPdfBlob = {
      key,
      filename,
      bytes: bytes.slice(0),
      importedAt: new Date().toISOString(),
    };
    store.put(record);
    await txPromise(tx, () => undefined);
    db.close();
  } catch {
    // Fallback to in-memory cache if storage quota prevents persisting huge binary blobs
  }
}

export async function getPdfBlob(key: string): Promise<ArrayBuffer | null> {
  const mem = memoryPdfBlobs.get(key);
  if (mem) return mem.slice(0);
  if (!hasIndexedDb()) return null;

  try {
    const db = await openDb();
    const rec = await new Promise<StoredPdfBlob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_PDF_BLOBS, "readonly");
      const store = tx.objectStore(STORE_PDF_BLOBS);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result as StoredPdfBlob | undefined);
      req.onerror = () => reject(req.error || new Error("Failed to read PDF blob"));
    });
    db.close();
    if (rec?.bytes) {
      memoryPdfBlobs.set(key, rec.bytes.slice(0));
      return rec.bytes.slice(0);
    }
  } catch {
    // ignore
  }
  return null;
}

export async function clearImportedQuestions(onlyOfficialCb = false): Promise<void> {
  if (onlyOfficialCb) {
    importedQuestionsCache = importedQuestionsCache.filter(
      (q) => q.source !== "college_board_qb" && q.source !== "college_board_linear"
    );
  } else {
    importedQuestionsCache = [];
    memoryPdfBlobs.clear();
  }

  if (!hasIndexedDb()) return;

  try {
    const db = await openDb();
    const usedPdfKeys = new Set(
      importedQuestionsCache.map((q) => q.pdf_ref?.pdf_key).filter((k): k is string => Boolean(k))
    );
    const tx = db.transaction([STORE_QUESTIONS, STORE_PDF_BLOBS], "readwrite");
    const qStore = tx.objectStore(STORE_QUESTIONS);
    const bStore = tx.objectStore(STORE_PDF_BLOBS);

    if (!onlyOfficialCb) {
      qStore.clear();
      bStore.clear();
    } else {
      qStore.clear();
      for (const q of importedQuestionsCache) {
        qStore.put(q);
      }
      // Clean up orphaned PDF blobs
      const keysReq = bStore.getAllKeys();
      keysReq.onsuccess = () => {
        for (const k of keysReq.result) {
          if (!usedPdfKeys.has(String(k))) {
            bStore.delete(k);
            memoryPdfBlobs.delete(String(k));
          }
        }
      };
    }
    await txPromise(tx, () => undefined);
    db.close();
  } catch {
    // ignore
  }
}
