// lib/copy-check.ts
// Copy check: opens each source page and looks for 8 or more words in a row that the post shares with it.
// Facts can't be copyrighted, but someone's sentences can, so matching runs must be rewritten
// before the post can be published. Server only (it fetches web pages).
import "server-only";
import { parseSources } from "@/lib/sources";

const RUN = 8; // words in a row
const MAX_BYTES = 3_000_000;

export type CopyMatch = { source: number; phrase: string };
export type CopyReport = { matches: CopyMatch[]; unreadable: number[]; titles: Record<number, string> };

const words = (text: string) => text.toLowerCase().replace(/[’‘]/g, "'").match(/[a-z0-9']+/g) ?? [];

// Only public https pages (never this computer or a private network)
function isPublicHttps(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return false;
    const h = u.hostname.toLowerCase();
    return !(h === "localhost" || h.endsWith(".localhost") || h.endsWith(".internal") || h.endsWith(".local") ||
      /^(127|10|0)\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h) ||
      h.startsWith("[") || /^\d+$/.test(h));
  } catch {
    return false;
  }
}

function decode(s: string): string {
  return s
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;|&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"').replace(/&mdash;|&ndash;/g, " - ").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

export async function fetchPage(url: string): Promise<{ text: string; title: string } | null> {
  if (!isPublicHttps(url)) return null;
  try {
    const res = await fetch(url, {
      headers: { "user-agent": "Mozilla/5.0 (compatible; QualityHuntCopyCheck/1.0)", accept: "text/html" },
      redirect: "follow",
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok || !/html|text/.test(res.headers.get("content-type") ?? "")) return null;
    const html = (await res.text()).slice(0, MAX_BYTES);
    const title = decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
    const text = decode(
      html
        .replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, " ")
        .replace(/<[^>]+>/g, " "),
    );
    return { text, title };
  } catch {
    return null;
  }
}

export async function checkCopying(body: string, sourcesText: string): Promise<CopyReport> {
  const { sources } = parseSources(sourcesText);
  const pages = await Promise.all(sources.map((s) => (s.url ? fetchPage(s.url) : Promise.resolve(null))));
  const postWords = words(body.replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[\d{1,2}\]/g, " "));
  const titles: Record<number, string> = {};
  const unreadable: number[] = [];
  const matches: CopyMatch[] = [];

  pages.forEach((page, i) => {
    const n = i + 1;
    if (!sources[i].url) return; // your own testing: nothing to compare
    if (!page) { unreadable.push(n); return; }
    if (page.title) titles[n] = page.title;
    const src = words(page.text);
    const grams = new Set<string>();
    for (let k = 0; k + RUN <= src.length; k++) grams.add(src.slice(k, k + RUN).join(" "));
    // mark every post word that's part of a shared 8-word run, then join neighbours into phrases
    const marked = new Array(postWords.length).fill(false);
    for (let k = 0; k + RUN <= postWords.length; k++) {
      if (grams.has(postWords.slice(k, k + RUN).join(" "))) for (let j = k; j < k + RUN; j++) marked[j] = true;
    }
    for (let k = 0; k < marked.length; k++) {
      if (!marked[k]) continue;
      let end = k;
      while (end + 1 < marked.length && marked[end + 1]) end++;
      matches.push({ source: n, phrase: postWords.slice(k, end + 1).join(" ") });
      k = end;
    }
  });
  return { matches, unreadable, titles };
}
