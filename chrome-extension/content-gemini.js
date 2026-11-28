function findComposer() {
  const selectors = [
    'rich-textarea div[contenteditable="true"]',
    '.ql-editor[contenteditable="true"]',
    'div[role="textbox"][contenteditable="true"]',
    'textarea[aria-label*="prompt" i]',
    'textarea'
  ];
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el) return el;
  }
  return null;
}

function showToast(message, isError = false) {
  let toast = document.getElementById("sat1600-gemini-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "sat1600-gemini-toast";
    Object.assign(toast.style, {
      position: "fixed",
      bottom: "74px",
      right: "20px",
      zIndex: "2147483647",
      padding: "10px 14px",
      borderRadius: "10px",
      fontFamily: "system-ui, -apple-system, sans-serif",
      fontSize: "13px",
      fontWeight: "600",
      boxShadow: "0 8px 24px rgba(0, 0, 0, 0.25)",
      color: "#ffffff",
      maxWidth: "340px",
      transition: "opacity 0.2s ease"
    });
    document.body.appendChild(toast);
  }
  toast.style.background = isError ? "#b91c1c" : "#146eb4";
  toast.textContent = message;
  toast.style.opacity = "1";
  setTimeout(() => {
    toast.style.opacity = "0";
  }, 4200);
}

function insertPromptText(prompt) {
  const composer = findComposer();
  if (!composer) return false;
  composer.focus();

  if (composer.tagName === "TEXTAREA") {
    composer.value = prompt;
    composer.dispatchEvent(new Event("input", { bubbles: true }));
    composer.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  composer.textContent = prompt;
  composer.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: prompt }));
  composer.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
}

function getLatestResponseOrSelection() {
  const selected = window.getSelection()?.toString().trim();
  if (selected) return selected;

  const responseSelectors = [
    "model-response .markdown",
    "message-content .markdown",
    '[data-test-id="model-response"]',
    ".model-response-text"
  ];
  for (const sel of responseSelectors) {
    const nodes = document.querySelectorAll(sel);
    if (nodes.length > 0) {
      const text = nodes[nodes.length - 1].innerText?.trim();
      if (text) return text;
    }
  }
  return "";
}

function mountSavePill() {
  if (document.getElementById("sat1600-save-pill")) return;
  const btn = document.createElement("button");
  btn.id = "sat1600-save-pill";
  btn.type = "button";
  btn.textContent = "Save to Open1600";
  Object.assign(btn.style, {
    position: "fixed",
    bottom: "20px",
    right: "20px",
    zIndex: "2147483646",
    background: "#146eb4",
    color: "#ffffff",
    border: "1px solid rgba(255,255,255,0.22)",
    borderRadius: "999px",
    padding: "9px 15px",
    fontFamily: "system-ui, -apple-system, sans-serif",
    fontSize: "12.5px",
    fontWeight: "600",
    cursor: "pointer",
    boxShadow: "0 6px 18px rgba(15, 23, 42, 0.28)"
  });

  btn.addEventListener("click", async () => {
    const content = getLatestResponseOrSelection();
    if (!content) {
      showToast("Highlight text or wait for a Gemini response first.", true);
      return;
    }
    btn.disabled = true;
    const prev = btn.textContent;
    btn.textContent = "Saving...";
    try {
      const resp = await chrome.runtime.sendMessage({
        type: "SAVE_NOTE_TO_APP",
        content
      });
      if (resp && resp.ok) {
        const resType = resp.data?.type;
        if (resType === "synced_session") {
          showToast(`Synced ${resp.data.synced_attempts || 0} Gemini practice result(s) into Open1600!`);
        } else if (resType === "imported_questions") {
          showToast(`Imported ${resp.data.added || 0} new question(s) into Open1600!`);
        } else {
          showToast("Saved Gemini response to Open1600!");
        }
      } else {
        showToast("Is Open1600 running locally on localhost:8000?", true);
      }
    } catch {
      showToast("Could not reach Open1600 local backend.", true);
    } finally {
      btn.disabled = false;
      btn.textContent = prev;
    }
  });

  document.body.appendChild(btn);
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "INSERT_SAT_PROMPT") {
    const ok = insertPromptText(message.payload?.prompt || "");
    if (ok) {
      showToast("Open1600 prompt loaded! Review or attach PDF, then press Enter.");
    }
    sendResponse({ ok });
  }
});

(async function initGeminiBridge() {
  mountSavePill();
  // Check pending prompt after composer settles
  for (const delay of [300, 1200, 2600]) {
    setTimeout(async () => {
      try {
        const { pendingGeminiPrompt } = await chrome.storage.local.get("pendingGeminiPrompt");
        if (pendingGeminiPrompt && Date.now() - pendingGeminiPrompt.createdAt < 45000) {
          if (insertPromptText(pendingGeminiPrompt.prompt)) {
            await chrome.storage.local.remove("pendingGeminiPrompt");
            showToast("Open1600 prompt loaded! Press Enter when ready.");
          }
        }
      } catch {
        // Ignore
      }
    }, delay);
  }
  try {
    await chrome.runtime.sendMessage({ type: "GEMINI_READY" });
  } catch {
    // Ignore
  }
})();
