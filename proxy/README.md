# Lucky Proxy · 好運代理

A tiny Gemini relay for **I'm Feeling Lucky · 好手氣**. The game is a static
site, so anything baked into `dist/index.html` is public — including a
`VITE_GEMINI_API_KEY`. This proxy holds the key on a server you control: the
browser talks to the proxy, the proxy talks to Google, and the key never
leaves the server.

Two flavours, same API (`GET /health`, `POST /api/generate`):

- `server.mjs` — zero-dependency Node 18+ server. Run anywhere (Render, Fly,
  Railway, a home server).
- `worker.js` — Cloudflare Worker, free-tier friendly.

## API

`POST /api/generate` with JSON:

```json
{
  "system": "You are Mr. Jimmy, a lender…",
  "user": "How much is the rent?",
  "history": [{ "role": "user", "text": "…" }],
  "image": "data:image/png;base64,… (optional drawing)",
  "json": false,
  "temperature": 0.9
}
```

Answers `{ "text": "…" }`, or `{ "error": "…" }` with 400 / 413 / 429 / 502.
The game (`src/game/ai.ts`) already speaks this API when a build carries a
`VITE_AI_PROXY_URL`.

## Run it (Node)

```bash
cd proxy
GEMINI_API_KEY=... ALLOWED_ORIGINS=https://matthewspuzzle.github.io node server.mjs
```

| Variable          | Default | What it does                                              |
| ----------------- | ------- | --------------------------------------------------------- |
| `GEMINI_API_KEY`  | —       | Google AI Studio key. Required; without it `/api/generate` answers 500. |
| `PORT`            | `8787`  | Listen port. Hosts usually inject their own `PORT`.       |
| `ALLOWED_ORIGINS` | `*`     | Comma-separated origins allowed to call the proxy. **Set this to your site in production.** |
| `RATE_PER_MINUTE` | `30`    | Requests allowed per IP per minute.                       |

## Deploy it (Render, easiest)

1. New → Web Service → point at this repo.
2. Root directory `proxy`, build command empty (no dependencies), start command `node server.mjs`.
3. Environment: `GEMINI_API_KEY=<key>`, `ALLOWED_ORIGINS=https://matthewspuzzle.github.io`.
4. Copy the service URL, e.g. `https://lucky-proxy.onrender.com`.

## Deploy it (Cloudflare)

```bash
npx wrangler deploy worker.js --name lucky-proxy
npx wrangler secret put GEMINI_API_KEY
npx wrangler deploy worker.js --name lucky-proxy --var ALLOWED_ORIGINS:https://matthewspuzzle.github.io
```

## Wire up the game

1. GitHub repo → Settings → Secrets and variables → **Variables** → Actions → new variable `AI_PROXY_URL` = the proxy URL. (A variable, not a secret: the URL is public. The key stays on the proxy.)
2. The Pages workflow passes it into the build as `VITE_AI_PROXY_URL`. Push and the deployed game talks through the proxy.
3. Local play: run the proxy, then put `VITE_AI_PROXY_URL=http://localhost:8787` in `.env.local` (which is git-ignored) and `npm run dev`.

Test the proxy directly:

```bash
curl -s https://lucky-proxy.onrender.com/health
curl -s https://lucky-proxy.onrender.com/api/generate \
  -H 'Content-Type: application/json' \
  -d '{"system":"Answer in one short sentence.","user":"What is Nadir City?"}'
```

## Safety notes

- Restrict the Gemini key at Google AI Studio (HTTP referrer or IP) as a second layer; the proxy is the first.
- `ALLOWED_ORIGINS` is enforced via CORS: browsers on other sites get no `Access-Control-Allow-Origin` and cannot read answers. (Non-browser clients can still call it — that is what the rate limit is for.)
- Bodies are capped at 256 KB, prompts are length-checked, upstream calls time out at 25 s, and the server never logs prompts or the key.
- Rotate the key at AI Studio if it was ever baked into a published `dist/index.html`.
