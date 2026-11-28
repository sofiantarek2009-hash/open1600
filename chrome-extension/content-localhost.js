// Bridge between Open1600 web app (localhost or Vercel) and the extension service worker.
window.addEventListener("message", async (event) => {
  if (event.source !== window || !event.data || typeof event.data !== "object") return;

  if (event.data.type === "SAT1600_PING") {
    window.postMessage({ type: "SAT1600_PONG", version: "1.0.0" }, window.location.origin);
    return;
  }

  if (event.data.type === "SAT1600_ACTIVE_QUESTION") {
    try {
      await chrome.runtime.sendMessage({
        type: "SET_ACTIVE_QUESTION",
        questionId: event.data.questionId || null
      });
    } catch {
      // Ignore if worker inactive
    }
    return;
  }

  if (event.data.type === "SAT1600_SEND_TO_GEMINI") {
    try {
      if (event.data.questionId) {
        await chrome.runtime.sendMessage({
          type: "SET_ACTIVE_QUESTION",
          questionId: event.data.questionId
        });
      }
      const response = await chrome.runtime.sendMessage({
        type: "SEND_TO_GEMINI",
        payload: {
          prompt: event.data.prompt || "",
          questionId: event.data.questionId || null,
          mode: event.data.mode || "coach"
        }
      });
      window.postMessage(
        { type: "SAT1600_GEMINI_RESULT", requestId: event.data.requestId, ...response },
        window.location.origin
      );
    } catch (err) {
      window.postMessage(
        { type: "SAT1600_GEMINI_RESULT", requestId: event.data.requestId, ok: false, error: String(err) },
        window.location.origin
      );
    }
  }
});
