/**
 * Open1600 Stateless Zero-Logging BYOK Proxy (Vercel Serverless Function).
 *
 * Forwards authenticated AI requests for Anthropic, OpenAI, or Google Gemini using the
 * caller's X-User-API-Key header strictly in memory. Never persists, caches, or logs keys.
 */

const ALLOWED_SITES = new Set(["same-origin", "none"]);
const MAX_BODY_BYTES = 64 * 1024;

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Vary", "Sec-Fetch-Site");
  res.end(JSON.stringify(payload));
}

async function readBody(req) {
  if (req.body && typeof req.body === "object") {
    const serialized = JSON.stringify(req.body);
    if (Buffer.byteLength(serialized, "utf8") > MAX_BODY_BYTES) {
      throw new Error("PAYLOAD_TOO_LARGE");
    }
    return req.body;
  }
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_BODY_BYTES) {
      throw new Error("PAYLOAD_TOO_LARGE");
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

module.exports = async function handler(req, res) {
  const secFetchSite = req.headers["sec-fetch-site"];
  if (secFetchSite && !ALLOWED_SITES.has(String(secFetchSite))) {
    return sendJson(res, 403, { error: "Cross-site requests are blocked." });
  }

  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed. Use POST." });
  }

  const userApiKey = String(req.headers["x-user-api-key"] || "").trim();
  if (!userApiKey || userApiKey.length < 10 || userApiKey.length > 512) {
    return sendJson(res, 400, { error: "Missing or malformed X-User-API-Key header." });
  }

  let body;
  try {
    body = await readBody(req);
  } catch (err) {
    if (err && err.message === "PAYLOAD_TOO_LARGE") {
      return sendJson(res, 413, { error: "Request body exceeds 64 KB limit." });
    }
    return sendJson(res, 400, { error: "Invalid JSON request body." });
  }

  const provider = String(body.provider || "").trim().toLowerCase();
  const model = String(body.model || "").trim();
  const systemPrompt = String(body.systemPrompt || "");
  const userPrompt = String(body.userPrompt || "");
  const temperature = typeof body.temperature === "number" ? Math.max(0, Math.min(1.5, body.temperature)) : 0.4;
  const maxTokens = typeof body.maxTokens === "number" ? Math.max(64, Math.min(4096, body.maxTokens)) : 2048;

  if (!userPrompt) {
    return sendJson(res, 400, { error: "userPrompt is required." });
  }

  try {
    if (provider === "gemini") {
      const targetModel = encodeURIComponent(model || "gemini-2.5-flash");
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent`;
      const upstream = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": userApiKey,
        },
        body: JSON.stringify({
          ...(systemPrompt
            ? { systemInstruction: { parts: [{ text: systemPrompt }] } }
            : {}),
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: { temperature, maxOutputTokens: maxTokens },
        }),
      });
      const data = await upstream.json();
      if (!upstream.ok) {
        const msg = data?.error?.message || `Gemini returned HTTP ${upstream.status}`;
        return sendJson(res, upstream.status, { error: msg });
      }
      const text =
        data?.candidates?.[0]?.content?.parts
          ?.map((p) => p?.text || "")
          .join("\n")
          .trim() || "";
      return sendJson(res, 200, { text, provider, model: model || "gemini-2.5-flash" });
    }

    if (provider === "openai") {
      const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${userApiKey}`,
        },
        body: JSON.stringify({
          model: model || "gpt-4.1-mini",
          temperature,
          max_tokens: maxTokens,
          messages: [
            ...(systemPrompt ? [{ role: "system", content: systemPrompt }] : []),
            { role: "user", content: userPrompt },
          ],
        }),
      });
      const data = await upstream.json();
      if (!upstream.ok) {
        const msg = data?.error?.message || `OpenAI returned HTTP ${upstream.status}`;
        return sendJson(res, upstream.status, { error: msg });
      }
      const text = data?.choices?.[0]?.message?.content?.trim() || "";
      return sendJson(res, 200, { text, provider, model: model || "gpt-4.1-mini" });
    }

    if (provider === "anthropic") {
      const upstream = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": userApiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: model || "claude-sonnet-4-20250514",
          max_tokens: maxTokens,
          temperature,
          ...(systemPrompt ? { system: systemPrompt } : {}),
          messages: [{ role: "user", content: userPrompt }],
        }),
      });
      const data = await upstream.json();
      if (!upstream.ok) {
        const msg = data?.error?.message || `Anthropic returned HTTP ${upstream.status}`;
        return sendJson(res, upstream.status, { error: msg });
      }
      const text =
        Array.isArray(data?.content)
          ? data.content
              .filter((c) => c?.type === "text")
              .map((c) => c.text || "")
              .join("\n")
              .trim()
          : "";
      return sendJson(res, 200, { text, provider, model: model || "claude-sonnet-4-20250514" });
    }

    return sendJson(res, 400, { error: "Unsupported provider. Expected gemini, openai, or anthropic." });
  } catch {
    return sendJson(res, 502, { error: "Upstream AI provider request failed." });
  }
}
