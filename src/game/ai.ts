// Every mind in the game speaks through Google's Gemini API: the lenders, the
// POSTman, the customers and the Query Pigeons. Each caller brings its own
// system prompt, so each character is its own mind. The free tier is rate
// limited and may be unreachable, so a model that refuses is rested for a while
// and every caller has an offline fallback.

const KEY = import.meta.env.VITE_GEMINI_API_KEY ?? "";

/** Fastest first; the next is tried when one is busy or has been retired. */
const MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-lite-latest", "gemini-3-flash-preview"].map((id) => ({ id, readyAt: 0 }));

export const offline = () => typeof navigator !== "undefined" && navigator.onLine === false;
export const hasAI = () => !!KEY && !offline();

export type Turn = { role: "user" | "model"; text: string };
type Options = {
  timeout?: number;
  temperature?: number;
  /** Ask for a JSON reply. */
  json?: boolean;
  /** A PNG data URL the character can look at. */
  image?: string;
  history?: Turn[];
};

/** The reply, or null if nothing answered in time. Throws only when aborted. */
export async function generate(system: string, user: string, signal: AbortSignal, { timeout = 8000, temperature = 0.9, json, image, history = [] }: Options = {}): Promise<string | null> {
  if (!hasAI()) return null;
  const parts: object[] = [{ text: user }];
  if (image) parts.push({ inlineData: { mimeType: "image/png", data: image.slice(image.indexOf(",") + 1) } });
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: [...history.map((t) => ({ role: t.role, parts: [{ text: t.text }] })), { role: "user", parts }],
    generationConfig: { temperature, ...(json && { responseMimeType: "application/json" }) },
  });
  const deadline = Date.now() + timeout * 2;
  for (const model of MODELS) {
    if (signal.aborted) throw new Error("aborted");
    const left = deadline - Date.now();
    if (left <= 500) break;
    if (model.readyAt > Date.now()) continue;
    const ctl = new AbortController();
    const t = window.setTimeout(() => ctl.abort(), Math.min(timeout, left));
    const stop = () => ctl.abort();
    signal.addEventListener("abort", stop);
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model.id}:generateContent`, {
        method: "POST",
        signal: ctl.signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": KEY },
        body,
      });
      if (res.ok) {
        const data = await res.json();
        const text = (data?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string; thought?: boolean }) => (p.thought ? "" : p.text ?? "")).join("").trim();
        if (text) return text;
      } else model.readyAt = Date.now() + (res.status === 429 ? 30000 : res.status >= 500 ? 8000 : 600000);
    } catch {
      model.readyAt = Date.now() + 5000;
    } finally {
      clearTimeout(t);
      signal.removeEventListener("abort", stop);
    }
  }
  if (signal.aborted) throw new Error("aborted");
  return null;
}

/** A JSON reply, parsed; null if there was none or it could not be read. */
export async function generateJSON<T>(system: string, user: string, signal: AbortSignal, options: Options = {}): Promise<T | null> {
  const raw = await generate(system, user, signal, { ...options, json: true });
  if (!raw) return null;
  try {
    const from = raw.search(/[[{]/);
    const to = Math.max(raw.lastIndexOf("}"), raw.lastIndexOf("]"));
    return JSON.parse(raw.slice(from, to + 1)) as T;
  } catch {
    return null;
  }
}
