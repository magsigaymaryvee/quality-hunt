// lib/sources.ts
// Sources and citations for posts. NO database code, so the post form (browser) can use it too.
//
// In the "Sources" box, one source per line:
//   Sam Edelman – Sylvia boot product page | https://www.samedelman.com/...
//   Quality Hunt hands-on: wore them for 2 weeks          ← your own testing, no link needed
// Line 1 is source [1], line 2 is [2]… In the post text, put [1] right after the sentence it backs up.

export type Source = { name: string; url: string | null };

const HANDS_ON = /^quality hunt hands-on\b/i;
const CITE = /\[(\d{1,2})\](?!\()/g; // [3] but not [words](link)

export function parseSources(text: string): { sources: Source[]; errors: string[] } {
  const sources: Source[] = [];
  const errors: string[] = [];
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .forEach((line, i) => {
      const n = i + 1;
      const bar = line.lastIndexOf("|");
      const name = (bar === -1 ? line : line.slice(0, bar)).trim();
      const url = bar === -1 ? "" : line.slice(bar + 1).trim();
      if (!name) errors.push(`Source [${n}] needs a name before the |.`);
      if (!url) {
        if (!HANDS_ON.test(name)) {
          errors.push(`Source [${n}] needs its link: "${name.slice(0, 40)} | https://…". Only "Quality Hunt hands-on: …" can go without one.`);
        }
        sources.push({ name, url: null });
        return;
      }
      try {
        if (new URL(url).protocol !== "https:") throw new Error();
      } catch {
        errors.push(`Source [${n}]'s link must be a full address starting with https://`);
      }
      sources.push({ name, url });
    });
  return { sources, errors };
}

// The numbers used in the post text: "…pointed toe [1][3]" → {1, 3}
export function citedNumbers(body: string): Set<number> {
  return new Set([...body.matchAll(CITE)].map((m) => Number(m[1])));
}

// The blocking checks before a post can be published
export function checkSources(body: string, sourcesText: string): string[] {
  const { sources, errors } = parseSources(sourcesText);
  if (sources.length === 0) return ["Add at least one source before publishing."];
  const used = citedNumbers(body);
  if (used.size === 0) errors.push("Put source numbers like [1] in the post text, right after the facts and tips they back up.");
  for (const n of used) if (n < 1 || n > sources.length) errors.push(`The text uses [${n}], but there's no source [${n}] in the list.`);
  sources.forEach((_, i) => {
    if (used.size > 0 && !used.has(i + 1)) errors.push(`Source [${i + 1}] isn't used anywhere in the text. Cite it or remove it.`);
  });
  return errors;
}

// Paragraphs with no source number (a reminder, not a blocker: intros and "let's begin" lines don't need one)
export function uncitedParagraphs(body: string): string[] {
  return body
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter((b) => b && !b.startsWith("## ") && !b.startsWith("![") && !/^related:/i.test(b))
    .filter((b) => !/^\d{1,2}[.)]\s+[^\n]{2,90}$/.test(b)) // step titles
    .filter((b) => b.split(/\s+/).length >= 12) // short lines like "Let's explore six ways." are fine
    .filter((b) => citedNumbers(b).size === 0);
}

// The draft agent leaves this line where only YOU can write (your own experience). Can't publish while it's there.
export const HANDS_ON_MARK = "ADD YOUR OWN:";

// Phrases that make writing sound machine-made. Shown as a reminder in the post form.
const AI_PHRASES = [
  "elevate", "delve", "in today's", "fast-paced world", "must-have", "game-changer", "game changer", "seamless",
  "unleash", "unlock", "look no further", "whether you're", "a testament to", "navigate the", "embark",
  "effortlessly chic", "in conclusion", "ultimately,", "it's worth noting", "dive into", "the perfect blend",
  "versatile wardrobe staple", "take your", "to the next level", "tapestry", "realm",
];
export function aiPhrases(body: string): string[] {
  const lower = body.toLowerCase().replace(/[’]/g, "'");
  return AI_PHRASES.filter((p) => lower.includes(p));
}

// Ticked in the post form before publishing (checked on the server too)
export const PUBLISH_CHECKS = [
  "Every product fact, number, health or money claim, and styling tip has a source number like [1].",
  "I opened every source link, and it really says what my post says.",
  "My sources are the brand's own site, a retailer listing, a well-known fashion magazine, or my own testing.",
  "Prices are written as a range or \"at the time of writing\", and the post has no made-up quotes or numbers.",
];

// "Use the template" in the post form
export const POST_TEMPLATE = `Start with who this post is for and what they'll get from it.

## Why it's worth considering

The key facts: material, fit, heel height, price range (at the time of writing). [1]

What buyers say about comfort or quality. [2]

## How to style it

1. First outfit idea

What to wear it with and why it works. [3]

2. Second outfit idea

What to wear it with and why it works. [3]

## Final thoughts

Your honest take, from trying it yourself. [4]`;

export const SOURCES_TEMPLATE = `Brand – product page | https://
Amazon – product listing | https://
Magazine name – article title | https://
Quality Hunt hands-on: what you tried, and for how long`;
