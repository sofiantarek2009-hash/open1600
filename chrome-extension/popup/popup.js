const API_BASE = "http://127.0.0.1:8000";

async function loadStatus() {
  const statusEl = document.getElementById("status-line");
  const cardEl = document.getElementById("score-card");
  try {
    const resp = await fetch(`${API_BASE}/api/dashboard`);
    if (!resp.ok) throw new Error("offline");
    const data = await resp.json();
    statusEl.textContent = `Connected • ${data.bank_summary.total_questions} questions ready`;
    document.getElementById("projected-score").textContent = String(data.scores.total_score);
    document.getElementById("due-count").textContent = String(data.mistakes_summary.due_now);
    document.getElementById("sprint-day").textContent = `${data.plan_summary.current_day}/7`;
    cardEl.classList.remove("hidden");
  } catch {
    statusEl.textContent = "Server offline — run ./start.sh first";
  }
}

document.getElementById("open-studio").addEventListener("click", async () => {
  await chrome.tabs.create({ url: `${API_BASE}/` });
});

document.getElementById("open-gemini").addEventListener("click", async () => {
  await chrome.tabs.create({ url: "https://gemini.google.com/app" });
});

document.getElementById("launch-coach").addEventListener("click", async () => {
  const fb = document.getElementById("feedback");
  fb.textContent = "Generating coach prompt...";
  try {
    const resp = await fetch(`${API_BASE}/api/gemini/prompt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "master_coach" })
    });
    if (!resp.ok) throw new Error("Failed");
    const { prompt } = await resp.json();
    await chrome.runtime.sendMessage({
      type: "SEND_TO_GEMINI",
      payload: { prompt, mode: "master_coach" }
    });
    fb.textContent = "Loaded into Gemini Web.";
  } catch {
    fb.textContent = "Start Open1600 server first (./start.sh).";
  }
});

loadStatus();
