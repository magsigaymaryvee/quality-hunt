// lib/post-layout.ts
// "Fix my text", step 2: arranges your post text into the website's post layout with Gemini (free tier):
// an opening paragraph, "## " section headings, numbered step titles ("1. Short title" then a paragraph)
// and source numbers right after the sentence they back up. Server only.
//
// It may only MOVE your sentences and add short headings and step titles. Every answer is checked:
// if Gemini changed a source number, a link, a video or a photo, or wrote too many words of its own,
// the answer is thrown away and your text stays as it was.
import "server-only";
import { write } from "@/lib/gemini";

const SYSTEM = `You arrange blog posts for Quality Hunt (style, home and money tips) into the site's layout.
You are an editor who only rearranges. You never rewrite.

THE LAYOUT
- Start with 1–2 short opening paragraphs saying who the post is for and what they'll get (use the author's own sentences for this).
- Group the rest into sections. Each section starts with a heading on its own line: "## Heading" (2–6 words, sentence case, no full stop).
- When the text lists tips, ideas, ways, steps, outfits or items, make each one a numbered step:
  a step title on its own line like "1. Use a binder" (2–8 words, no full stop), a blank line, then its paragraph.
  Number the steps 1, 2, 3… and start again at 1 in each new list.
- If the author wrote a closing thought or opinion, put it last under "## Final thoughts". If they didn't, don't add that section.
- Separate every heading, step title and paragraph with ONE blank line.
- Source numbers like [1] or [2][3] stay right after the sentence they belong to, after its full stop: "...a day. [1]"
- Lines that are only a YouTube link, a picture like ![...](...), or "Related: [...](...)" stay exactly as they are, on their own line, next to the text they belong with.
- Lines starting with "- " are bullet points: keep them together as one block. When a bullet becomes a numbered step, drop its "- ".

STRICT RULES
- Keep EVERY sentence of the author's, word for word. Don't reword, shorten, add or remove facts, numbers, prices or links.
- You may only: move sentences, split or join paragraphs, fix obvious typos, and write the short headings and step titles.
- Keep every [number], link, picture and YouTube line exactly as written. Never invent a source number.
- Keep the author's **bold** words exactly as marked. Don't add bold of your own.
- No "#" or "###" headings (only "## "), no emoji, no introduction or note from you.
- Answer with the post text only.`;

const CITES = (t: string) => [...t.matchAll(/\[(\d{1,2})\](?!\()/g)].map((m) => m[1]).sort().join(",");
const LINKS = (t: string) => [...t.matchAll(/https?:\/\/[^\s)<>"]+|\]\((\/[^)\s]+)\)/g)].map((m) => m[0]).sort().join(" ");
const BOLDS = (t: string) => [...t.matchAll(/\*\*(?=\S)([^*]+?)(?<=\S)\*\*/g)].map((m) => m[1]).sort().join("|");
const WORDS =(t: string) => t.toLowerCase().replace(/\[[^\]]*\]\([^)]*\)|https?:\/\/\S+|\[\d+\]/g, " ").match(/[a-z0-9$%']+/g) ?? [];
const isTitleLine = (l: string) => l.startsWith("## ") || /^\d{1,2}[.)]\s+[^\n]{2,90}$/.test(l);

export async function arrangeLayout(body: string): Promise<{ body: string } | { error: string }> {
  let out = await write(SYSTEM, `Arrange this post into the layout. Post text:\n\n${body}`);
  out = out.replace(/^```[a-z]*\n?|\n?```$/g, "").replace(/\r\n?/g, "\n")
    .replace(/^#{1}\s+|^#{3,6}\s+/gm, "## ").replace(/^(## |\d{1,2}[.)] )(.*)$/gm, (_, start: string, rest: string) => start + rest.replace(/\*\*/g, "")) // headings and step titles are bold already
    .replace(/^(\d{1,2}[.)] [^\n]+\n\n)- /gm, "$1").replace(/\n{3,}/g, "\n\n").trim();

  // Safety checks: nothing about the sources, links, videos or photos may change
  if (CITES(out) !== CITES(body)) return { error: "it changed a source number" };
  if (LINKS(out) !== LINKS(body)) return { error: "it changed a link, video or photo" };
  if (BOLDS(out) !== BOLDS(body)) return { error: "it changed which words are bold" };
  // Its own words may only be headings and step titles; the rest must be yours
  const yours = new Set(WORDS(body));
  const proseWords = WORDS(out.split("\n").filter((l) => !isTitleLine(l.trim())).join("\n"));
  const newWords = proseWords.filter((w) => !yours.has(w)).length;
  if (newWords > Math.max(4, proseWords.length * 0.03)) return { error: "it reworded your text" };
  const kept = WORDS(body).length;
  if (proseWords.length < kept * 0.95) return { error: "it left some of your text out" };
  return { body: out };
}
