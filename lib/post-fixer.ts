// lib/post-fixer.ts
// "Fix my text" in the post form: paste your notes and links into the Post text box, click the button,
// and this tidies them into the post format. NO database code and no AI, so it runs in the browser,
// instantly, and never changes your wording. What it does:
//   • links in a sentence, "(Source: NerdWallet https://…)", and a link alone under a paragraph
//       → a source number like [1] in the text, and "NerdWallet – article name | https://…" in Sources
//   • a "Sources:" / "References:" list at the end → moved into the Sources box (its numbers are kept)
//   • the same link twice → the same number;  http:// → https://;  tracking bits (utm_…, fbclid…) removed
//   • a picture link alone on a line → a picture;  a YouTube link → the video on its own line
//   • links to your own site → /blog/… links;  "# Heading" or "**Heading**" alone → "## Heading"
//   • • bullets → "- " bullets;  **bold** is kept (shows bold);  extra blank lines removed
//   • leftover marks like *italic*, a stray / or *, "> " or !!! are worked out and removed (lib/post-marks.ts)
import { cleanMarks, MARK_NOTES, type MarkKind } from "@/lib/post-marks";
import { parseSources, type Source } from "@/lib/sources";
import { youtubeVideo } from "@/lib/youtube";

export type FixResult = { body: string; sources: string; changes: string[] };

const URL_RE = /https?:\/\/[^\s<>"'`]+/g;
const CITE = /\[(\d{1,2})\](?!\()/g;
const MD_LINK = /!?\[[^\]]*\]\([^)\s]+\)/g;
const IMAGE_FILE = /\.(jpe?g|png|webp|gif|avif)$/i;
const OWN_HOSTS = /(^|\.)thequalityhunt\.com$|^localhost$|^127\.0\.0\.1$/i;
const TRACKING = /^(utm_.+|fbclid|gclid|dclid|msclkid|mc_cid|mc_eid|igshid|si|feature|_ga|yclid)$/i;
const SOURCES_HEADING = /^(#{1,6}\s*)?(\*\*)?\s*(sources?|references?|works cited|citations|links|bibliography)\s*:?\s*(\*\*)?\s*:?$/i;

// Nicer names for sites people often cite
const SITE_NAMES: Record<string, string> = {
  "nerdwallet.com": "NerdWallet", "investopedia.com": "Investopedia", "bankrate.com": "Bankrate",
  "ramseysolutions.com": "Ramsey Solutions", "cnbc.com": "CNBC", "forbes.com": "Forbes", "consumerreports.org": "Consumer Reports",
  "consumerfinance.gov": "Consumer Financial Protection Bureau", "amazon.com": "Amazon", "walmart.com": "Walmart",
  "target.com": "Target", "etsy.com": "Etsy", "vogue.com": "Vogue", "elle.com": "ELLE", "harpersbazaar.com": "Harper's Bazaar",
  "glamour.com": "Glamour", "whowhatwear.com": "Who What Wear", "goodhousekeeping.com": "Good Housekeeping",
  "thespruce.com": "The Spruce", "apartmenttherapy.com": "Apartment Therapy", "realsimple.com": "Real Simple",
  "wikipedia.org": "Wikipedia", "reddit.com": "Reddit", "youtube.com": "YouTube", "nytimes.com": "The New York Times",
};

const trimUrl = (u: string) => u.replace(/[.,;:!?'")\]]+$/, "");

// http → https, tracking bits removed. Returns null for something that isn't a web address.
function cleanUrl(raw: string, notes: Set<string>): string | null {
  let url: URL;
  try { url = new URL(raw); } catch { return null; }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.protocol === "http:" && !OWN_HOSTS.test(url.hostname)) { url.protocol = "https:"; notes.add("https"); }
  for (const key of [...url.searchParams.keys()]) {
    // keep the "si"/"feature" bits off YouTube only; Amazon's tag= (your affiliate tag) is always kept
    if (TRACKING.test(key) && (!/^(si|feature)$/i.test(key) || /youtu/.test(url.hostname))) {
      url.searchParams.delete(key);
      notes.add("tracking");
    }
  }
  return url.toString().replace(/\?$/, "");
}

function siteName(host: string): string {
  const bare = host.replace(/^(www|m|amp)\./, "");
  const known = Object.keys(SITE_NAMES).find((k) => bare === k || bare.endsWith(`.${k}`));
  if (known) return SITE_NAMES[known];
  const label = bare.split(".").slice(-2, -1)[0] ?? bare;
  return label.split(/[-_]/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

// "https://www.nerdwallet.com/article/finance/how-to-budget" → "NerdWallet – how to budget"
function nameFor(url: string): string {
  const u = new URL(url);
  const slug = u.pathname.split("/").filter(Boolean).pop() ?? "";
  const words = decodeURIComponent(slug).replace(/\.(html?|php|aspx?)$/i, "").replace(/[-_+]+/g, " ").trim();
  const useful = /[a-z]{3}/i.test(words) && !/^\d+$/.test(words) && words.length <= 70 && !/^(dp|p|item|product)$/i.test(words);
  return useful ? `${siteName(u.hostname)} – ${words}` : siteName(u.hostname);
}

const slugWords = (path: string) =>
  (path.split("/").filter(Boolean).pop() ?? "this post").replace(/[-_]+/g, " ");

// A numbered line → a step with the yellow number circle (components/RichText.tsx draws it when a short
// "1. Title" with no full stop stands on its own). Also understands "1)", "1 -", "Step 1:", "Tip 2 –".
// A long line is split into a short title and its text: "1. Use a binder: clear pockets show progress."
// → "1. Use a binder" then "Clear pockets show progress."  Returns null when it isn't a step.
const NUMBERED = /^(?:(?:step|tip|idea|way|day|week|no\.?|#)\s*)?(\d{1,2})\s*[.):–—-]\s+(.+)$/i;
function numberedStep(line: string): { title: string; text: string } | null {
  const m = line.trim().match(NUMBERED);
  if (!m) return null;
  const [, num, rest] = m;
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const make = (title: string, text: string) => {
    title = title.replace(/\*\*/g, "").trim().replace(/[.:;,]+$/, ""); // step titles are bold already
    if (title.length < 2 || title.length > 90 || /\[\d{1,2}\](?!\()/.test(title)) return null; // a [1] belongs in the text
    return { title: `${num}. ${cap(title)}`, text: cap(text.trim()) };
  };
  // "Title: text", "Title – text", "Title - text"
  const sep = rest.match(/^(.{2,80}?)(?::\s+|\s+[–—-]\s+)(.+)$/);
  if (sep) return make(sep[1], sep[2]);
  // already short: "1. Use a binder"
  if (rest.length <= 90 && !/[.!?]\s/.test(rest) && !/\.\.\.$/.test(rest)) return make(rest, "");
  // first sentence as the title: "Use a binder. It shows progress."
  const first = rest.match(/^(.{2,80}?[^.\s])\.\s+(.+)$/);
  if (first && first[1].split(/\s+/).length <= 10) return make(first[1], first[2]);
  return null; // a long numbered sentence stays as it is
}

export function fixPost(rawBody: string, rawSources: string): FixResult {
  const notes = new Set<string>();
  const marks = new Map<MarkKind, number>();
  const counts = { steps: 0, cited: 0, images: 0, videos: 0, own: 0, headings: 0, bullets: 0, bold: 0, listMoved: 0 };

  let body = rawBody
    .replace(/\r\n?/g, "\n")
    .replace(/[​-‍﻿]/g, "")
    .replace(/ /g, " ")
    .split("\n").map((l) => l.replace(/\s+$/, "")).join("\n");

  // ---- 1. A "Sources:" list at the end of the pasted text → the Sources box
  const footnotes: { num: number | null; source: Source }[] = [];
  const lines = body.split("\n");
  const at = lines.findIndex((l) => SOURCES_HEADING.test(l.trim()));
  if (at !== -1) {
    let end = lines.length;
    for (let i = at + 1; i < lines.length; i++) if (/^#{1,6}\s/.test(lines[i])) { end = i; break; }
    for (const line of lines.slice(at + 1, end)) {
      const t = line.trim();
      if (!t) continue;
      const num = t.match(/^\[?(\d{1,2})[\].)]\s*/);
      let rest = t.replace(/^\[?(\d{1,2})[\].)]\s*|^[-•*●▪]\s*/, "");
      const found = rest.match(URL_RE)?.[0];
      let url: string | null = null;
      if (found) {
        url = cleanUrl(trimUrl(found), notes);
        rest = rest.replace(found, "");
      }
      const name = rest.replace(/\|/g, " ").replace(/[\s:,–—-]+$/, "").replace(/^[\s:,–—-]+/, "").trim();
      footnotes.push({ num: num ? Number(num[1]) : null, source: { name: name || (url ? nameFor(url) : t), url } });
    }
    lines.splice(at, end - at);
    body = lines.join("\n");
    counts.listMoved = footnotes.length;
  }

  // ---- 2. Start the final list: the pasted list first (its numbers win), then what's already in the Sources box
  const list: Source[] = [];
  const key = (s: Source) => (s.url ? s.url.replace(/\/$/, "").toLowerCase() : `name:${s.name.toLowerCase()}`);
  const add = (s: Source): number => {
    const k = key(s);
    const i = list.findIndex((x) => key(x) === k);
    if (i !== -1) return i + 1;
    list.push(s);
    return list.length;
  };
  const renumber = new Map<number, number>();
  footnotes.forEach((f, i) => renumber.set(f.num ?? i + 1, add(f.source)));
  const existing = parseSources(rawSources.replace(/\r\n?/g, "\n")).sources.map((s) => ({
    ...s, url: s.url ? (cleanUrl(s.url, notes) ?? s.url) : null,
  }));
  existing.forEach((s, i) => { const n = add(s); if (!renumber.has(i + 1)) renumber.set(i + 1, n); });
  let moved = false;
  if ([...renumber].some(([from, to]) => from !== to)) {
    body = body.replace(CITE, (whole, n) => {
      const to = renumber.get(Number(n));
      if (to === undefined || to === Number(n)) return whole;
      moved = true;
      return `[${to}]`;
    });
  }

  // ---- 3. Line by line: headings, bullets, bold, and links
  const cite = (raw: string): string => {
    const url = cleanUrl(trimUrl(raw), notes);
    if (!url) return raw;
    counts.cited++;
    return `[${add({ name: nameFor(url), url })}]`;
  };

  const out: string[] = [];
  for (let line of body.split("\n")) {
    const t = line.trim();

    // headings
    const hash = t.match(/^#{1,6}\s+(.+?)\s*#*$/);
    // a short bold line on its own is a heading; a bold amount like **$5,050** or a bold sentence stays bold text
    const boldLine = t.match(/^(\*\*|__)(.+?)\1:?$/);
    const bold = boldLine && /[A-Za-z]/.test(boldLine[2]) && !/[.!?]$/.test(boldLine[2]) && boldLine[2].split(/\s+/).length <= 10 ? boldLine : null;
    if ((hash && !t.startsWith("## ")) || bold) {
      const heading = cleanMarks((hash?.[1] ?? bold![2]).replace(/\*\*|__/g, "").trim(), marks).replace(/:$/, "");
      const asStep = numberedStep(heading); // "**1. Use a binder**" is a step, not a heading
      if (asStep) {
        out.push("", asStep.title, "");
        if (asStep.text) out.push(asStep.text, "");
        counts.steps++;
      } else {
        out.push("", `## ${heading}`, "");
        counts.headings++;
      }
      continue;
    }
    if (t.startsWith("## ")) { out.push("", `## ${cleanMarks(t.slice(3), marks).replace(/:$/, "")}`, ""); continue; }

    // bullets and bold stars
    if (/^\s*[•●▪◦·*]\s+/.test(line)) { line = line.replace(/^\s*[•●▪◦·*]\s+/, "- "); counts.bullets++; }
    // bold is kept (the site shows **words** in bold); __words__ and ***words*** become **words**
    if (/\*\*[^*]+\*\*|__[^_]+__/.test(line)) {
      line = line.replace(/\*\*\*([^*]+)\*\*\*/g, "**$1**").replace(/(^|[^\w])__(?=\S)([^_]+?)(?<=\S)__(?!\w)/g, "$1**$2**");
      counts.bold++;
    }

    // a link alone on the line
    const only = t.match(/^<?(https?:\/\/\S+?)>?$/);
    if (only) {
      const url = cleanUrl(trimUrl(only[1]), notes);
      if (url) {
        const u = new URL(url);
        if (youtubeVideo(url)) { out.push("", url, ""); counts.videos++; continue; }
        if (IMAGE_FILE.test(u.pathname)) { out.push("", `![](${url})`, ""); counts.images++; continue; }
        if (OWN_HOSTS.test(u.hostname)) { out.push(`[${slugWords(u.pathname)}](${u.pathname})`); counts.own++; continue; }
        // a source link under a paragraph → its number goes at the end of that paragraph
        let p = out.length - 1;
        while (p >= 0 && !out[p].trim()) p--;
        if (p >= 0 && !/^(##|!\[|- |related:)/i.test(out[p].trim()) && !youtubeVideo(out[p].trim())) {
          out[p] = `${out[p].replace(/\s+$/, "")} ${cite(url)}`;
          continue;
        }
        out.push(cite(url));
        continue;
      }
    }

    // links inside the sentence: keep [words](links) as they are (just cleaned), cite the bare ones
    const kept: string[] = [];
    line = line.replace(MD_LINK, (m) => {
      const fixed = m.replace(/\]\(([^)\s]+)\)$/, (whole, href: string) => {
        if (!/^https?:/i.test(href)) return whole;
        const url = cleanUrl(href, notes);
        if (!url) return whole;
        const u = new URL(url);
        if (OWN_HOSTS.test(u.hostname)) { counts.own++; return `](${u.pathname})`; }
        return `](${url})`;
      });
      kept.push(fixed);
      return `\u0000${kept.length - 1}\u0000`;
    });
    const videos: string[] = [];
    // "(Source: NerdWallet, https://…)" or "(https://…)" → [n], using the words inside as the source name
    line = line.replace(/\s*\(([^()]*?)(https?:\/\/[^\s()]+)([^()]*)\)/g, (whole, before: string, raw: string, after: string) => {
      const url = cleanUrl(trimUrl(raw), notes);
      if (!url) return whole;
      if (youtubeVideo(url)) { videos.push(url); counts.videos++; return ""; }
      const words = `${before} ${after}`.replace(/^\s*(source|sources|via|from|see|ref)\s*:?\s*/i, "").replace(/[\s,:;–—-]+/g, " ").trim();
      counts.cited++;
      return ` [${add({ name: words && words.length <= 80 ? words : nameFor(url), url })}]`;
    });
    line = line.replace(URL_RE, (raw) => {
      const url = cleanUrl(trimUrl(raw), notes);
      if (!url) return raw;
      const rest = raw.slice(trimUrl(raw).length); // full stop etc. after the link stays
      const u = new URL(url);
      if (youtubeVideo(url)) { videos.push(url); counts.videos++; return rest; }
      if (OWN_HOSTS.test(u.hostname)) { counts.own++; return `[${slugWords(u.pathname)}](${u.pathname})${rest}`; }
      return `${cite(url)}${rest}`;
    });
    line = line
      .replace(/\u0000(\d+)\u0000/g, (_, i) => kept[Number(i)])
      .replace(/\s+(\[\d{1,2}\])/g, " $1")
      .replace(/(\[\d{1,2}\])\s+([.,;:!?])/g, "$1$2")
      .replace(/\s+([.,;:!?])(?=\s|$)/g, "$1")
      .replace(/\s+$/, "");
    const bullet = line.match(/^\s*- /)?.[0] ?? ""; // "- " bullets stay
    line = bullet + cleanMarks(line.slice(bullet.length), marks);
    if (!line.trim() && t) continue; // the line was only marks
    const step = numberedStep(line);
    if (step) {
      out.push("", step.title, "");
      if (step.text) out.push(step.text, "");
      counts.steps++;
      continue;
    }
    out.push(line);
    for (const v of videos) out.push("", v, "");
  }

  body = out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  const sources = list.map((s) => (s.url ? `${s.name} | ${s.url}` : s.name)).join("\n");

  const changes: string[] = [];
  if (counts.listMoved) changes.push(`Moved your list of ${counts.listMoved} source${counts.listMoved === 1 ? "" : "s"} into the Sources box.`);
  if (counts.cited) changes.push(`Turned ${counts.cited} link${counts.cited === 1 ? "" : "s"} in the text into source numbers like [1].`);
  if (moved) changes.push("Renumbered the source numbers in the text so they match the Sources box.");
  if (notes.has("https")) changes.push("Changed http:// links to https://.");
  if (notes.has("tracking")) changes.push("Removed tracking bits (like utm_source) from links. Amazon tags were kept.");
  if (counts.videos) changes.push(`Put ${counts.videos} YouTube video${counts.videos === 1 ? "" : "s"} on ${counts.videos === 1 ? "its" : "their"} own line, so ${counts.videos === 1 ? "it shows" : "they show"} as a player.`);
  if (counts.images) changes.push(`Turned ${counts.images} picture link${counts.images === 1 ? "" : "s"} into a picture. Type what ${counts.images === 1 ? "it shows" : "each shows"} inside the ![ ].`);
  if (counts.own) changes.push(`Changed ${counts.own} link${counts.own === 1 ? "" : "s"} to your own site into /blog/… links.`);
  if (counts.steps) changes.push(`Made ${counts.steps} numbered step${counts.steps === 1 ? "" : "s"} with the yellow number circle: each step title is on its own line, with its text under it.`);
  if (counts.headings) changes.push(`Made ${counts.headings} subheading${counts.headings === 1 ? "" : "s"} (## …).`);
  if (counts.bullets) changes.push(`Tidied ${counts.bullets} bullet point${counts.bullets === 1 ? "" : "s"} into "- " bullets.`);
  if (counts.bold) changes.push(`Kept your bold text (like **$5,050**): it shows in bold on the site.`);
  for (const [kind, n] of marks) changes.push(`Removed ${n > 1 ? `in ${n} places: ` : ""}${MARK_NOTES[kind]}.`);
  if (body !== rawBody.trim() && changes.length === 0) changes.push("Tidied spaces and blank lines.");
  const unnamed = list.filter((s) => s.url && !s.name.includes("–") && s.name === siteName(new URL(s.url).hostname)).length;
  if (unnamed) changes.push(`${unnamed} source${unnamed === 1 ? " is" : "s are"} named after the site only. Add the article or product name before the |.`);
  return { body, sources, changes };
}
