// Lucky Proxy — a tiny Gemini relay for "I'm Feeling Lucky · 好手氣".
//
// The game runs on static hosting (GitHub Pages), where anything shipped in
// dist/index.html is public. This proxy keeps the Gemini API key on a server
// you control: the browser talks to the proxy, the proxy talks to Google.
//
//   Run:    GEMINI_API_KEY=... node server.mjs
//   Env:    GEMINI_API_KEY   Google AI Studio key (required)
//           PORT             listen port (default 8787)
//           ALLOWED_ORIGINS  comma-separated origins allowed to call the
//                            proxy, e.g. https://matthewspuzzle.github.io
//                            (default "*" — set this in production)
//           RATE_PER_MINUTE  requests allowed per IP per minute (default 30)
//
// No dependencies. Needs Node 18+.

import { createServer } from "node:http";

const PORT = Number(process.env.PORT || 8787);
const KEY = process.env.GEMINI_API_KEY || "";
const ALLOWED = (process.env.ALLOWED_ORIGINS || "*").split(",").map((s) => s.trim()).filter(Boolean);
const LIMIT = Number(process.env.RATE_PER_MINUTE || 30);
const WINDOW_MS = 60_000;
const MAX_BODY = 256 * 1024; // 256 KB — room for one PNG drawing
const UPSTREAM_TIMEOUT_MS = 25_000;

/** Fastest first; the next is tried when one is busy or has been retired. */
const MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-lite-latest", "gemini-3-flash-preview"];

const hits = new Map(); // ip -> { count, reset }

function corsHeaders(req) {
  const origin = req.headers.origin || "";
  const allow = ALLOWED.includes("*") ? "*" : ALLOWED.includes(origin) ? origin : "";
  return {
    ...(allow ? { "Access-Control-Allow-Origin": allow } : {}),
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Access-Control-Request-Private-Network",
    // Lets an https page (e.g. a test console) reach a localhost proxy during development.
    ...(allow ? { "Access-Control-Allow-Private-Network": "true" } : {}),
    "Access-Control-Max-Age": "86400",
  };
}

function send(res, status, obj, extra = {}) {
  res.writeHead(status, { "Content-Type": "application/json", ...extra });
  res.end(JSON.stringify(obj));
}

function rateLimited(ip) {
  const now = Date.now();
  const slot = hits.get(ip);
  if (!slot || slot.reset <= now) {
    hits.set(ip, { count: 1, reset: now + WINDOW_MS });
    return false;
  }
  slot.count += 1;
  if (hits.size > 5000 && Math.random() < 0.01) {
    for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
  }
  return slot.count > LIMIT;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(new Error("body too large"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

const validTurn = (t) =>
  !!t && (t.role === "user" || t.role === "model") && typeof t.text === "string" && t.text.length <= 8000;

async function callGemini(payload, timeoutMs) {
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
    const t = setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${id}:generateContent`, {
        method: "POST",
        signal: ctl.signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": KEY },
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
        return null; // key or request problem — other models won't help
      }
    } catch {
      /* try the next model */
    } finally {
      clearTimeout(t);
    }
  }
  return null;
}

const server = createServer(async (req, res) => {
  const cors = corsHeaders(req);
  const log = (status) => console.log(`${new Date().toISOString()} ${req.method} ${req.url} -> ${status}`);
  try {
    if (req.method === "OPTIONS") {
      res.writeHead(204, cors);
      res.end();
      return;
    }
    const url = new URL(req.url || "/", "http://x");
    if (req.method === "GET" && url.pathname === "/health") {
      send(res, 200, { ok: true }, cors);
      log(200);
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/generate") {
      if (!KEY) {
        send(res, 500, { error: "proxy has no GEMINI_API_KEY" }, cors);
        log(500);
        return;
      }
      const ip = req.socket.remoteAddress || "?";
      if (rateLimited(ip)) {
        send(res, 429, { error: "too many requests, slow down" }, cors);
        log(429);
        return;
      }
      let raw;
      try {
        raw = await readBody(req);
      } catch {
        send(res, 413, { error: "request too large" }, cors);
        log(413);
        return;
      }
      let p;
      try {
        p = JSON.parse(raw);
      } catch {
        p = null;
      }
      const payload = {
        system: typeof p?.system === "string" ? p.system.slice(0, 20000) : "",
        user: typeof p?.user === "string" ? p.user.slice(0, 10000) : "",
        history: Array.isArray(p?.history) ? p.history.filter(validTurn).slice(-30) : [],
        image:
          typeof p?.image === "string" && p.image.startsWith("data:image/")
            ? p.image.slice(0, MAX_BODY)
            : "",
        json: p?.json === true,
        temperature: typeof p?.temperature === "number" ? Math.min(2, Math.max(0, p.temperature)) : 0.9,
      };
      if (!payload.system || !payload.user) {
        send(res, 400, { error: "need system and user strings" }, cors);
        log(400);
        return;
      }
      const text = await callGemini(payload, UPSTREAM_TIMEOUT_MS);
      if (text) {
        send(res, 200, { text }, cors);
        log(200);
      } else {
        send(res, 502, { error: "no model answered in time" }, cors);
        log(502);
      }
      return;
    }
    send(res, 404, { error: "not found" }, cors);
    log(404);
  } catch (err) {
    console.error(err);
    try {
      send(res, 500, { error: "proxy error" }, corsHeaders(req));
    } catch {
      /* connection already gone */
    }
  }
});

server.listen(PORT, () => {
  console.log(`Lucky Proxy listening on :${PORT} (origins: ${ALLOWED.join(", ") || "none"})`);
  if (!KEY) console.log("WARNING: GEMINI_API_KEY is not set — /api/generate will answer 500.");
  if (ALLOWED.includes("*")) {
    console.log("WARNING: ALLOWED_ORIGINS is open — set it to your site origin in production.");
  }
});
