// lib/gemini.ts
// Talks to Google Gemini (free tier) with Google Search turned on. Server only.
// Needs GEMINI_API_KEY in .env.local (and in the host's settings once the site is live).
// Gemini's "grounding" tells us exactly which web pages each sentence came from, so the source links
// are real search results, never links the AI typed out itself.
import "server-only";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

// Not allowed as sources (your rule: brand sites, retailer listings, well-known publications, your own testing)
const NOT_ALLOWED = /(^|\.)(reddit|quora|pinterest|youtube|youtu|tiktok|facebook|instagram|x|twitter|threads|medium|wikipedia|wikihow|blogspot|wordpress|tumblr|substack|linkedin|lemon8-app|fandom)\.(com|be|org|net)$/i;

export type FoundSource = { url: string; title: string; host: string };
export type GroundedAnswer = {
  text: string;
  sources: FoundSource[]; // allowed sources only, in the order Gemini listed them
  supports: { text: string; sourceIndexes: number[] }[]; // sentence → which sources back it (indexes into sources)
  dropped: string[]; // hosts we refused (forums, social media…)
};

export function hasGeminiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

// Gemini hands back Google redirect links; follow each one once to get the real page address
async function realUrl(uri: string): Promise<string | null> {
  try {
    const res = await fetch(uri, { redirect: "manual", signal: AbortSignal.timeout(8000) });
    const to = res.headers.get("location");
    const url = new URL(to || uri);
    if (url.protocol !== "https:" || /vertexaisearch\.cloud\.google\.com$/.test(url.hostname)) return null;
    url.hash = "";
    for (const p of [...url.searchParams.keys()]) if (/^utm_|^gclid$|^fbclid$/i.test(p)) url.searchParams.delete(p);
    return url.toString();
  } catch {
    return null;
  }
}

type RawResponse = {
  candidates?: {
    content?: { parts?: { text?: string }[] };
    groundingMetadata?: {
      groundingChunks?: { web?: { uri?: string; title?: string } }[];
      groundingSupports?: { segment?: { text?: string }; groundingChunkIndices?: number[] }[];
    };
  }[];
  error?: { message?: string };
};

export async function askWithSearch(system: string, prompt: string): Promise<GroundedAnswer> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("No Gemini key yet. Add GEMINI_API_KEY to the website's settings (see scripts/village/README.md).");

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      tools: [{ google_search: {} }],
      generationConfig: { temperature: 0.6 },
    }),
    signal: AbortSignal.timeout(120000),
  });
  const data = (await res.json().catch(() => ({}))) as RawResponse;
  if (!res.ok) {
    if (res.status === 429) throw new Error("Gemini's free daily limit is used up. Try again tomorrow.");
    throw new Error(`Gemini said no (${res.status}): ${data.error?.message ?? "unknown error"}`);
  }

  const cand = data.candidates?.[0];
  const text = (cand?.content?.parts ?? []).map((p) => p.text ?? "").join("").trim();
  if (!text) throw new Error("Gemini sent back an empty answer. Try again.");
  const chunks = cand?.groundingMetadata?.groundingChunks ?? [];
  const rawSupports = cand?.groundingMetadata?.groundingSupports ?? [];

  // Resolve every chunk to a real, allowed page (same page twice → one source)
  const resolved = await Promise.all(chunks.map((c) => (c.web?.uri ? realUrl(c.web.uri) : Promise.resolve(null))));
  const sources: FoundSource[] = [];
  const chunkToSource = new Map<number, number>();
  const dropped: string[] = [];
  resolved.forEach((url, i) => {
    if (!url) return;
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (NOT_ALLOWED.test(host)) { dropped.push(host); return; }
    let at = sources.findIndex((s) => s.url === url);
    if (at === -1) { sources.push({ url, title: chunks[i].web?.title ?? host, host }); at = sources.length - 1; }
    chunkToSource.set(i, at);
  });

  const supports = rawSupports
    .map((s) => ({
      text: s.segment?.text ?? "",
      sourceIndexes: [...new Set((s.groundingChunkIndices ?? []).map((i) => chunkToSource.get(i)).filter((n): n is number => n !== undefined))],
    }))
    .filter((s) => s.text && s.sourceIndexes.length > 0);

  return { text, sources, supports, dropped: [...new Set(dropped)] };
}

// A plain conversation (no web search), for chatting with the villagers.
// turns: oldest first; "user" is you, "model" is the villager.
export async function chat(system: string, turns: { role: "user" | "model"; text: string }[]): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("No Gemini key yet. Add GEMINI_API_KEY to the website's settings (see scripts/village/README.md).");
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: turns.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
      generationConfig: { temperature: 0.8, maxOutputTokens: 800 },
    }),
    signal: AbortSignal.timeout(60000),
  });
  const data = (await res.json().catch(() => ({}))) as RawResponse;
  if (!res.ok) {
    if (res.status === 429) throw new Error("Gemini's free daily limit is used up. Try again tomorrow.");
    throw new Error(`Gemini said no (${res.status}).`);
  }
  const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("").trim();
  if (!text) throw new Error("Gemini sent back an empty answer. Try again.");
  return text;
}

// One plain request with no web search, for longer answers (e.g. arranging a post's layout).
export async function write(system: string, prompt: string, temperature = 0.2): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("No Gemini key yet. Add GEMINI_API_KEY to the website's settings (see scripts/village/README.md).");
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature, maxOutputTokens: 8192 },
    }),
    signal: AbortSignal.timeout(90000),
  });
  const data = (await res.json().catch(() => ({}))) as RawResponse;
  if (!res.ok) {
    if (res.status === 429) throw new Error("Gemini's free daily limit is used up. Try again tomorrow.");
    throw new Error(`Gemini said no (${res.status}).`);
  }
  const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("").trim();
  if (!text) throw new Error("Gemini sent back an empty answer. Try again.");
  return text;
}
