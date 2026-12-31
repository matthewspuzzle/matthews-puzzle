// Lucky Proxy as a Cloudflare Worker (free-tier friendly alternative to server.mjs).
//
//   Secrets / vars:  GEMINI_API_KEY   (secret — `wrangler secret put GEMINI_API_KEY`)
//                    ALLOWED_ORIGINS  (e.g. https://matthewspuzzle.github.io, or "*" while testing)
//                    RATE_PER_MINUTE  (default 30; best-effort per isolate)
//
//   Deploy:  npx wrangler deploy worker.js --name lucky-proxy
//
// Same API as server.mjs: GET /health, POST /api/generate.

const MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-lite-latest", "gemini-3-flash-preview"];
const MAX_BODY = 256 * 1024;
const UPSTREAM_TIMEOUT_MS = 25_000;
const hits = new Map(); // best-effort per-isolate rate limiting

function corsHeaders(req, env) {
  const allowed = String(env.ALLOWED_ORIGINS || "*")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const origin = req.headers.get("origin") || "";
  const allow = allowed.includes("*") ? "*" : allowed.includes(origin) ? origin : "";
  const h = {
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Access-Control-Request-Private-Network",
    "Access-Control-Max-Age": "86400",
  };
  if (allow) {
    h["Access-Control-Allow-Origin"] = allow;
    // Lets an https page (e.g. a test console) reach a localhost proxy during development.
    h["Access-Control-Allow-Private-Network"] = "true";
  }
  return h;
}

const json = (obj, status, cors) =>
  new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json", ...cors } });

const validTurn = (t) =>
  !!t && (t.role === "user" || t.role === "model") && typeof t.text === "string" && t.text.length <= 8000;

async function callGemini(payload, key) {
  const parts = [{ text: payload.user }];
  if (payload.image) {
    parts.push({ inlineData: { mimeType: "image/png", data: payload.image.slice(payload.image.indexOf(",") + 1) } });
  }
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: payload.system }] },
    contents: [
      ...payload.history.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
      { role: "user", parts },
    ],
    generationConfig: { temperature: payload.temperature, ...(payload.json && { responseMimeType: "application/json" }) },
  });
  for (const id of MODELS) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), UPSTREAM_TIMEOUT_MS);
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${id}:generateContent`, {
        method: "POST",
        signal: ctl.signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body,
      });
      if (res.ok) {
        const data = await res.json();
        const text = (data?.candidates?.[0]?.content?.parts ?? [])
          .map((p) => (p.thought ? "" : p.text ?? ""))
          .join("")
          .trim();
        if (text) return text;
      } else if (res.status < 500 && res.status !== 429) {
        return null;
      }
    } catch {
      /* try the next model */
    } finally {
      clearTimeout(t);
    }
  }
  return null;
}

export default {
  async fetch(req, env) {
    const cors = corsHeaders(req, env);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const url = new URL(req.url);
    if (req.method === "GET" && url.pathname === "/health") return json({ ok: true }, 200, cors);
    if (req.method === "POST" && url.pathname === "/api/generate") {
      const key = env.GEMINI_API_KEY || "";
      if (!key) return json({ error: "proxy has no GEMINI_API_KEY" }, 500, cors);
      const limit = Number(env.RATE_PER_MINUTE || 30);
      const ip = req.headers.get("cf-connecting-ip") || "?";
      const now = Date.now();
      const slot = hits.get(ip);
      if (!slot || slot.reset <= now) hits.set(ip, { count: 1, reset: now + 60_000 });
      else if (++slot.count > limit) return json({ error: "too many requests, slow down" }, 429, cors);
      let p = null;
      try {
        const raw = await req.text();
        if (raw.length > MAX_BODY) return json({ error: "request too large" }, 413, cors);
        p = JSON.parse(raw);
      } catch {
        p = null;
      }
      const payload = {
        system: typeof p?.system === "string" ? p.system.slice(0, 20000) : "",
        user: typeof p?.user === "string" ? p.user.slice(0, 10000) : "",
        history: Array.isArray(p?.history) ? p.history.filter(validTurn).slice(-30) : [],
        image:
          typeof p?.image === "string" && p.image.startsWith("data:image/") ? p.image.slice(0, MAX_BODY) : "",
        json: p?.json === true,
        temperature: typeof p?.temperature === "number" ? Math.min(2, Math.max(0, p.temperature)) : 0.9,
      };
      if (!payload.system || !payload.user) return json({ error: "need system and user strings" }, 400, cors);
      const text = await callGemini(payload, key);
      if (text) return json({ text }, 200, cors);
      return json({ error: "no model answered in time" }, 502, cors);
    }
    return json({ error: "not found" }, 404, cors);
  },
};
