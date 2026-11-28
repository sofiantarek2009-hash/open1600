/**
 * Zero-cost bridge between SAT 1600 and gemini.google.com.
 * Uses the optional companion Chrome extension if loaded, otherwise copies to clipboard + opens Gemini Web.
 */

export function detectGeminiExtension(timeoutMs = 500): Promise<boolean> {
  return new Promise((resolve) => {
    let done = false;
    const onMsg = (ev: MessageEvent) => {
      if (ev.source === window && ev.data?.type === "SAT1600_PONG") {
        done = true;
        window.removeEventListener("message", onMsg);
        resolve(true);
      }
    };
    window.addEventListener("message", onMsg);
    window.postMessage({ type: "SAT1600_PING" }, window.location.origin);
    setTimeout(() => {
      if (!done) {
        window.removeEventListener("message", onMsg);
        resolve(false);
      }
    }, timeoutMs);
  });
}

export function notifyExtensionActiveQuestion(questionId: string | null): void {
  window.postMessage({ type: "SAT1600_ACTIVE_QUESTION", questionId }, window.location.origin);
}

export async function sendPromptToGeminiWeb(
  prompt: string,
  opts?: { questionId?: string; mode?: string }
): Promise<{ via: "extension" | "clipboard"; copied: boolean }> {
  let copied = false;
  try {
    await navigator.clipboard.writeText(prompt);
    copied = true;
  } catch {
    copied = false;
  }

  const hasExt = await detectGeminiExtension(300);
  if (hasExt) {
    const requestId = `req_${Date.now()}_${Math.random().toString(16).slice(2, 7)}`;
    const sent = await new Promise<boolean>((resolve) => {
      let settled = false;
      const onMsg = (ev: MessageEvent) => {
        if (ev.source === window && ev.data?.type === "SAT1600_GEMINI_RESULT" && ev.data.requestId === requestId) {
          settled = true;
          window.removeEventListener("message", onMsg);
          resolve(Boolean(ev.data.ok));
        }
      };
      window.addEventListener("message", onMsg);
      window.postMessage(
        {
          type: "SAT1600_SEND_TO_GEMINI",
          requestId,
          prompt,
          questionId: opts?.questionId ?? null,
          mode: opts?.mode ?? "coach",
        },
        window.location.origin
      );
      setTimeout(() => {
        if (!settled) {
          window.removeEventListener("message", onMsg);
          resolve(false);
        }
      }, 1500);
    });
    if (sent) {
      return { via: "extension", copied };
    }
  }

  window.open("https://gemini.google.com/app", "_blank", "noopener,noreferrer");
  return { via: "clipboard", copied };
}
