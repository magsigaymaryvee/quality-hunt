// lib/post-marks.ts
// Part of "Fix my text" (lib/post-fixer.ts): finds leftover marks that would show up as odd symbols on the
// site, works out what each was for, and removes it. NO database code, so it runs in the browser.
// Links, [1] source numbers, fractions (1/2), "24/7", "and/or" and dates (12/25) are left alone.

export type MarkKind = "escape" | "emphasis" | "code" | "quote" | "edge" | "footnote" | "slashOr" | "stray" | "repeat";

// What each kind of mark was for (shown in the list under the button)
export const MARK_NOTES: Record<MarkKind, string> = {
  emphasis: "single *, _, ~~ or == around words. Those mark italic, crossed-out or highlighted text, which the site doesn't show, so only the words were kept (**bold** is kept)",
  escape: "backslashes in front of money amounts and marks, like \\$5,050 or \\*. They don't mean capitals: apps like ChatGPT add them when you copy text out",
  code: "` marks around words. Those mark computer code",
  quote: '"> " at the start of lines. Those mark a quote in email or chat replies',
  edge: "/ or * at the start or end of lines. The first word now starts with a capital letter",
  footnote: '* right after a word, like "price*". That\'s a footnote star with no footnote',
  slashOr: '" / " between two words. It now says "or", like "binder or folder"',
  stray: "marks standing on their own between words, like * or //",
  repeat: "repeated punctuation like !!! or ,, (only one of each was kept)",
};

const PROTECT = /!?\[[^\]]*\]\([^)\s]+\)|https?:\/\/\S+|\[\d{1,2}\]/g;

export function cleanMarks(text: string, seen: Map<MarkKind, number>): string {
  const keep: string[] = [];
  let t = text.replace(PROTECT, (m) => { keep.push(m); return `\u0001${keep.length - 1}\u0001`; });
  const step = (re: RegExp, to: string, kind: MarkKind) => {
    t = t.replace(re, (...args) => {
      seen.set(kind, (seen.get(kind) ?? 0) + 1);
      return to.replace(/\$(\d)/g, (_, n: string) => String(args[Number(n)] ?? ""));
    });
  };

  // \$5,050 → $5,050 (ChatGPT and other apps put \ in front of $, *, # and other marks when you copy)
  step(/\\([!-/:-@[-`{-~])/g, "$1", "escape");
  // **bold words** stay as they are: the site shows them in bold
  t = t.replace(/\*\*(?=\S)[^*]+?(?<=\S)\*\*/g, (m) => { keep.push(m); return `\u0001${keep.length - 1}\u0001`; });
  step(/^>\s?/, "", "quote");
  // *word*, _word_, ~~word~~, ==word== (needs a space or start of line before it, so 2*3 is kept)
  step(/(^|[\s("'])(\*{1,3}|_{1,3}|~~|==)(?=\S)(.+?)(?<=\S)\2(?=$|[\s)"'.,;:!?\u0001])/g, "$1$3", "emphasis");
  step(/`([^`]+)`/g, "$1", "code");
  step(/^(?:[/\\*~^|=+]+\s*)+(?=\S)/, "", "edge");
  step(/\s+[/\\*~^|=+#]+$/, "", "edge");
  step(/^[/\\*~^|=+#]+$/, "", "edge");
  step(/([A-Za-z\u0001)])\*+(?=[\s.,;:!?)]|$)/g, "$1", "footnote");
  step(/([A-Za-z])\s+\/\s+([A-Za-z])/g, "$1 or $2", "slashOr");
  step(/(^|\s)(?:\/{2,}|\*+|\\+|[~^|=]+)(?=\s|$)/g, "$1", "stray");
  step(/([!?])\1+/g, "$1", "repeat");
  step(/,{2,}/g, ",", "repeat");
  step(/(?<!\.)\.\.(?!\.)/g, ".", "repeat");

  t = t.replace(/ {2,}/g, " ").replace(/\s+([,.;:!?])(?=\s|$)/g, "$1").trim().replace(/\u0001(\d+)\u0001/g, (_, i: string) => keep[Number(i)]);
  // a lower-case start that was only there because a mark came first → capital letter
  if (t !== text.trim() && /^[a-z]/.test(t) && !/^[a-z]/.test(text.trim())) t = t[0].toUpperCase() + t.slice(1);
  return t;
}
