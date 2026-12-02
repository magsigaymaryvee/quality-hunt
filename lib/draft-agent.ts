// lib/draft-agent.ts
// The draft agent: writes a first draft with [1] source numbers and a matching Sources list, using
// Gemini + Google Search. You check every link and fact, add your own experience, then publish.
// Server only.
import "server-only";
import { askWithSearch, type GroundedAnswer } from "@/lib/gemini";
import { checkCopying, type CopyReport } from "@/lib/copy-check";
import { HANDS_ON_MARK } from "@/lib/sources";

const WHERE_FROM: Record<string, string> = {
  style: "the brand's own website, the retailer's product listing (Amazon, Nordstrom, Zappos…), and well-known fashion magazines (Vogue, Harper's Bazaar, Elle, InStyle, Who What Wear, Glamour)",
  home: "the brand's own website, the retailer's product listing, and well-known home magazines (Real Simple, Good Housekeeping, Better Homes & Gardens, The Spruce, Apartment Therapy)",
  money: "government and consumer-protection sites (consumerfinance.gov, ftc.gov), and well-known personal-finance publications (NerdWallet, Investopedia, Kiplinger, CNBC Select)",
};

const SYSTEM = (category: string) => `You write first drafts for Quality Hunt, a small, honest blog about style, home fixes and saving money. Readers are busy people who want clear, practical help.

HOW TO WRITE
- Sound like a real person: warm, plain words, short sentences, contractions (it's, you'll). Talk to the reader as "you".
- Vary sentence length. No hype, no filler, no clichés.
- Never use these words or phrases: elevate, delve, in today's world, fast-paced, must-have, game-changer, seamless, unleash, unlock, look no further, whether you're, a testament to, navigate, embark, effortlessly chic, in conclusion, ultimately, it's worth noting, dive into, the perfect blend, take your … to the next level, tapestry, realm.
- Don't use em dashes. Don't start paragraphs with "So," or "Now,".

FACTS AND SOURCES (very important)
- Use Google Search. Every fact, number, product detail, trend and styling tip must come from what you find.
- Only use: ${WHERE_FROM[category] ?? WHERE_FROM.style}.
- Never use forums, Reddit, Quora, social media, Pinterest, YouTube, Wikipedia or personal blogs.
- If you can't find a source for something, leave it out. Never guess. Never invent numbers, quotes, studies or reviews.
- Prices: only as a range with "at the time of writing", or leave them out.

COPYRIGHT
- Write everything in your own words. Never copy or closely reword sentences from a source. Take the facts only.
- At most ONE short quote in the whole post (under 15 words), in quotation marks, saying who said it.

HONESTY
- You have NOT tried the product. Never write "I tried", "I wore", "I tested", "we tested", "in my experience" or anything like it.
- In the last section, put this exact line on its own, for the owner to fill in: "${HANDS_ON_MARK} what you noticed when you tried it yourself."

FORMAT (plain text only)
- Start straight with a 2–3 sentence intro. No title line.
- A blank line between paragraphs.
- Section headings on their own line, starting with "## ".
- For step-by-step or outfit ideas, put each step title on its own line like "1. Cozy Sweater Dress" (no full stop), then a paragraph.
- End with a "## Final thoughts" section.
- No bold, italics, bullet lists, links, image tags or source names in the text. Sources are added separately.
- 600 to 900 words.`;

// Put [1][2] after each sentence Gemini says came from a source (never inside headings or step titles)
function addCitations(answer: GroundedAnswer): { body: string; used: number[] } {
  const text = answer.text;
  const inserts = new Map<number, Set<number>>(); // position → source indexes
  let cursor = 0;
  for (const s of answer.supports) {
    let at = text.indexOf(s.text, cursor);
    if (at === -1) at = text.indexOf(s.text);
    if (at === -1) continue;
    cursor = at;
    const end = at + s.text.trimEnd().length;
    const lineStart = text.lastIndexOf("\n", end - 1) + 1;
    const line = text.slice(lineStart, text.indexOf("\n", end) === -1 ? text.length : text.indexOf("\n", end));
    if (line.startsWith("## ") || /^\d{1,2}[.)]\s/.test(line) || line.includes(HANDS_ON_MARK)) continue;
    const set = inserts.get(end) ?? new Set<number>();
    s.sourceIndexes.forEach((i) => set.add(i));
    inserts.set(end, set);
  }
  // numbers in reading order: the first source used is [1]
  const positions = [...inserts.keys()].sort((a, b) => a - b);
  const numberOf = new Map<number, number>();
  for (const p of positions) for (const i of inserts.get(p)!) if (!numberOf.has(i)) numberOf.set(i, numberOf.size + 1);
  let body = text;
  for (const p of [...positions].reverse()) {
    const nums = [...inserts.get(p)!].map((i) => numberOf.get(i)!).sort((a, b) => a - b);
    body = `${body.slice(0, p)} ${nums.map((n) => `[${n}]`).join("")}${body.slice(p)}`;
  }
  const used = [...numberOf.entries()].sort((a, b) => a[1] - b[1]).map(([i]) => i);
  return { body, used };
}

function tidy(text: string, title: string): string {
  let t = text.replace(/\r\n/g, "\n").replace(/\*\*(.+?)\*\*/g, "$1").replace(/^\s*[-*•]\s+/gm, "").replace(/\s—\s|—/g, ", ");
  const first = t.split("\n")[0].replace(/^#+\s*/, "").trim().toLowerCase();
  if (first === title.trim().toLowerCase()) t = t.slice(t.indexOf("\n") + 1);
  return t.replace(/^#\s+/gm, "## ").replace(/^###\s+/gm, "## ").replace(/\n{3,}/g, "\n\n").trim();
}

export type Draft = { body: string; sources: string; notes: string[]; copy: CopyReport };

export async function writeDraft(input: { title: string; category: string; summary: string; extra: string }): Promise<Draft> {
  const prompt = [
    `Write a first draft for this Quality Hunt post.`,
    `Title: ${input.title}`,
    `Category: ${input.category}`,
    input.summary && `What it's about: ${input.summary}`,
    input.extra && `Notes from the owner: ${input.extra}`,
  ].filter(Boolean).join("\n");

  const answer = await askWithSearch(SYSTEM(input.category), prompt);
  answer.text = tidy(answer.text, input.title);
  // the same small clean-ups on the sentences Gemini pointed at, so they can still be found in the text
  answer.supports = answer.supports.map((s) => ({ ...s, text: s.text.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\s—\s|—/g, ", ").trim() }));
  const { body, used } = addCitations(answer);
  const usedSources = used.map((i) => answer.sources[i]);
  let sources = usedSources.map((s) => `${s.title.replace(/\|/g, "-")} | ${s.url}`).join("\n");

  // Copy check right away, and use each page's real title as the source name
  const copy = await checkCopying(body, sources);
  if (Object.keys(copy.titles).length > 0) {
    sources = usedSources
      .map((s, i) => `${(copy.titles[i + 1] ? `${copy.titles[i + 1]} (${s.host})` : s.title).replace(/\|/g, "-")} | ${s.url}`)
      .join("\n");
  }

  const notes: string[] = [];
  if (usedSources.length === 0) notes.push("The agent couldn't tie any sentence to a source. Treat this draft as an outline only.");
  if (answer.dropped.length > 0) notes.push(`Left out sources you don't allow: ${answer.dropped.join(", ")}.`);
  return { body, sources, notes, copy };
}
