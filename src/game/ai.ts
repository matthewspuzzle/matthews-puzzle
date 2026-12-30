// Shared access to free language model endpoints, used by the Query Pigeons, the
// POSTman and the walk-in customers. They are keyless and tightly rate limited,
// and their free models change, so: requests go out one at a time, each endpoint
// keeps its own cooldown, a retired model is set aside, and everything that
// depends on them has an offline fallback.

const ENDPOINTS = [
  // Pollinations allows one anonymous reply every 45 seconds per network
  { url: "https://text.pollinations.ai/openai", model: "openai-fast", key: "", readyAt: 0 },
  { url: "https://api.llm7.io/v1/chat/completions", model: "fast", key: "unused", readyAt: 0 },
  { url: "https://api.llm7.io/v1/chat/completions", model: "gpt-oss:20b", key: "unused", readyAt: 0 },
];

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const stop = () => { clearTimeout(t); reject(new Error("aborted")); };
    const t = window.setTimeout(() => { signal.removeEventListener("abort", stop); resolve(); }, ms);
    signal.addEventListener("abort", stop, { once: true });
  });

let queue: Promise<unknown> = Promise.resolve();
const inTurn = <T>(job: () => Promise<T>) => {
  const next = queue.then(job, job);
  queue = next.catch(() => {});
  return next;
};

/** Seconds a refusal asks us to wait, from the header or from the message body. */
async function retryAfter(res: Response) {
  const header = Number(res.headers.get("retry-after"));
  if (header > 0) return header;
  const body = await res.text().catch(() => "");
  return Number(/(?:after|in)\s+(\d+)\s*s/i.exec(body)?.[1]) || 30;
}

type Options = {
  /** Keep trying for this long. */
  patience: number;
  /** Longest a single request may take. */
  timeout: number;
};

export const offline = () => typeof navigator !== "undefined" && navigator.onLine === false;

/** The first non-empty reply, or null if nothing answered in time. Throws only when aborted. */
export async function complete(system: string, user: string, signal: AbortSignal, { patience, timeout }: Options): Promise<string | null> {
  const deadline = Date.now() + patience;
  const check = () => { if (signal.aborted) throw new Error("aborted"); };
  while (Date.now() < deadline && !offline()) {
    for (const ep of ENDPOINTS) {
      const reply = await inTurn(async () => {
        check();
        const left = deadline - Date.now();
        if (ep.readyAt > Date.now() || left <= 0) return null;
        const ctl = new AbortController();
        const t = window.setTimeout(() => ctl.abort(), Math.min(timeout, left));
        const stop = () => ctl.abort();
        signal.addEventListener("abort", stop);
        try {
          const res = await fetch(ep.url, {
            method: "POST",
            signal: ctl.signal,
            headers: { "Content-Type": "application/json", ...(ep.key && { Authorization: `Bearer ${ep.key}` }) },
            body: JSON.stringify({ model: ep.model, temperature: 0, messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
          });
          if (res.ok) {
            const json = await res.json();
            const content = String(json?.choices?.[0]?.message?.content ?? "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();
            if (content) return content;
            ep.readyAt = Date.now() + 4000;
          } else if (res.status === 402 || res.status === 429) {
            ep.readyAt = Date.now() + (Math.min(await retryAfter(res), 3600) + 1) * 1000;
          } else if (res.status >= 400 && res.status < 500) {
            // the model or the free tier has gone: leave it alone for a while
            ep.readyAt = Date.now() + 600000;
          } else ep.readyAt = Date.now() + 8000;
        } catch {
          ep.readyAt = Date.now() + 4000;
        } finally {
          clearTimeout(t);
          signal.removeEventListener("abort", stop);
        }
        return null;
      });
      check();
      if (reply) return reply;
    }
    const soonest = Math.min(...ENDPOINTS.map((e) => e.readyAt));
    if (soonest >= deadline) break;
    await sleep(Math.max(1000, soonest - Date.now()), signal);
  }
  return null;
}
