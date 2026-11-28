const LOCAL_API_BASE = "http://127.0.0.1:8000";

async function deliverPendingToTab(tabId) {
  const { pendingGeminiPrompt } = await chrome.storage.local.get("pendingGeminiPrompt");
  if (!pendingGeminiPrompt || !pendingGeminiPrompt.prompt) return false;
  if (Date.now() - pendingGeminiPrompt.createdAt > 45000) {
    await chrome.storage.local.remove("pendingGeminiPrompt");
    return false;
  }
  try {
    const resp = await chrome.tabs.sendMessage(tabId, {
      type: "INSERT_SAT_PROMPT",
      payload: pendingGeminiPrompt
    });
    if (resp && resp.ok) {
      await chrome.storage.local.remove("pendingGeminiPrompt");
      return true;
    }
  } catch {
    // Content script may still be initializing; content-gemini.js also pulls from storage on load.
  }
  return false;
}

async function openOrFocusGeminiWithPrompt(payload) {
  await chrome.storage.local.set({
    pendingGeminiPrompt: {
      prompt: payload.prompt || "",
      questionId: payload.questionId || null,
      mode: payload.mode || "coach",
      createdAt: Date.now()
    }
  });

  const tabs = await chrome.tabs.query({ url: "https://gemini.google.com/*" });
  let targetTab = tabs.find((t) => t.active) || tabs[0];

  if (targetTab && targetTab.id) {
    await chrome.windows.update(targetTab.windowId, { focused: true });
    await chrome.tabs.update(targetTab.id, { active: true });
    await deliverPendingToTab(targetTab.id);
    return { ok: true, reusedTab: true, tabId: targetTab.id };
  }

  targetTab = await chrome.tabs.create({ url: "https://gemini.google.com/app", active: true });
  return { ok: true, reusedTab: false, tabId: targetTab.id };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "SEND_TO_GEMINI") {
    (async () => {
      try {
        const res = await openOrFocusGeminiWithPrompt(message.payload || {});
        sendResponse(res);
      } catch (err) {
        sendResponse({ ok: false, error: String(err) });
      }
    })();
    return true;
  }

  if (message.type === "GEMINI_READY" && sender.tab && sender.tab.id) {
    (async () => {
      await deliverPendingToTab(sender.tab.id);
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (message.type === "SAVE_NOTE_TO_APP") {
    (async () => {
      try {
        const { activeQuestionId = null } = await chrome.storage.local.get("activeQuestionId");
        const resp = await fetch(`${LOCAL_API_BASE}/api/gemini/import-note`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question_id: message.questionId || activeQuestionId || null,
            content: message.content || "",
            import_questions_if_json: true
          })
        });
        const data = await resp.json();
        sendResponse({ ok: resp.ok, data });
      } catch (err) {
        sendResponse({ ok: false, error: String(err) });
      }
    })();
    return true;
  }

  if (message.type === "SET_ACTIVE_QUESTION") {
    (async () => {
      await chrome.storage.local.set({ activeQuestionId: message.questionId || null });
      sendResponse({ ok: true });
    })();
    return true;
  }
});
