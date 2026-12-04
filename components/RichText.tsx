// components/RichText.tsx
// Turns the post text from the admin form into paragraphs, subheadings, links and pictures.
//   blank line                     → new paragraph
//   ## Subheading                  → subheading
//   [words](https://… or /blog/…)  → link
//   ![what it shows](https://…)    → picture (on its own line)
//   https://youtu.be/…             → YouTube video, click to play (on its own line; or ![caption](youtube link))
//   Related: [words](/blog/…)      → highlighted "Related" box (on its own line)
//   [1]                            → small source number, jumps to "Sources" under the post
//   **words**                      → bold words, like a money amount: **$5,050**
//   - item                         → bullet point with a yellow dot
// React shows all text as plain text, so nothing typed here can run code.
import { Fragment } from "react";
import Link from "next/link";
import { isSafeHref } from "@/lib/links";
import { isAmazonHost } from "@/lib/amazon";
import { youtubeVideo } from "@/lib/youtube";
import YouTubeVideo from "@/components/YouTubeVideo";

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;
const IMAGE = /^!\[([^\]]*)\]\(((?:https:\/\/|\/(?!\/))[^)\s]+)\)$/; // https:// or a picture on this site
const RELATED = /^related:\s*(.*\[[^\]]+\]\([^)\s]+\).*)$/i; // must contain a link
const BULLET = /^\s*(?:[-•●▪◦*])\s+/; // "- item" (also • or *) → a bullet point
const BOLD = /\*\*(?=\S)(.+?)(?<=\S)\*\*/; // **words** → bold (split() keeps the words at odd places)

// "My First Heading" → "my-first-heading"
export function toId(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function splitBlocks(body: string): string[] {
  return body.split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean);
}

// A short numbered line on its own, like "2. Mini Skirt and Oversized Blazer", is a step title.
// (Not a full sentence: it must not end with a full stop.)
const STEP = /^(\d{1,2})[.)]\s+([^\n]{2,90}?)\s*$/;
export function stepTitle(text: string): { num: string; title: string } | null {
  const m = text.match(STEP);
  if (!m || m[2].endsWith(".")) return null;
  return { num: m[1], title: m[2] };
}

// Every heading in a post, in order, for the "In this post" list:
// "## Subheadings", step titles, and photos whose description is a step title
export function postHeadings(body: string): string[] {
  return splitBlocks(body).flatMap((b) => {
    if (b.startsWith("## ")) return [b.slice(3).trim()];
    const alt = b.match(IMAGE)?.[1] ?? b;
    return stepTitle(alt) ? [alt] : [];
  });
}

function StepHeading({ text }: { text: string }) {
  const step = stepTitle(text)!;
  return (
    // data-reveal: fades up gently as it scrolls into view (components/Reveal.tsx). Paragraphs stay still so reading isn't slowed.
    <h2 data-reveal id={toId(text)} className="mt-6 flex items-center gap-3 text-[24px] font-extrabold leading-snug scroll-mt-24">
      <span aria-hidden="true" className="qh-step-num grid h-9 w-9 shrink-0 place-items-center rounded-full bg-mustard text-base text-ink">
        {step.num}
      </span>
      <span>
        <span className="sr-only">{step.num}. </span>
        {step.title}
      </span>
    </h2>
  );
}

// Plain words with source numbers: "…pointed toe [1]" → a small raised "1" that jumps to Sources
function Cited({ text, at }: { text: string; at: number }) {
  const bits = text.split(/\[(\d{1,2})\](?!\()/); // odd places are the numbers
  if (bits.length === 1) return <>{text}</>;
  return (
    <>
      {bits.map((bit, i) =>
        i % 2 === 0 ? (
          bit
        ) : (
          <sup key={`${at}-${i}`} className="ml-0.5 text-[0.7em] font-semibold">
            <a href={`#source-${bit}`} className="rounded px-0.5 text-eucalyptus no-underline hover:bg-wall">
              <span className="sr-only">source </span>[{bit}]
            </a>
          </sup>
        ),
      )}
    </>
  );
}

// One line of text: **bold words** first, then links and source numbers inside each piece
function Inline({ text }: { text: string }) {
  const bits = text.split(BOLD); // odd places are the bold words
  if (bits.length === 1) return <Links text={text} />;
  return (
    <>
      {bits.map((bit, i) =>
        i % 2 === 0 ? <Links key={i} text={bit} /> : <strong key={i} className="font-bold"><Links text={bit} /></strong>,
      )}
    </>
  );
}

// [links](…) and [1] source numbers inside a piece of text
function Links({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    const [whole, words, href] = match;
    const at = match.index ?? 0;
    if (at > 0 && text[at - 1] === "!") continue; // that's a picture, not a link
    parts.push(<Cited key={`t${at}`} text={text.slice(last, at)} at={at} />);
    if (!isSafeHref(href)) {
      parts.push(words); // a link we don't trust shows as plain words
    } else if (href.startsWith("/")) {
      parts.push(<Link key={at} href={href} className="font-medium text-eucalyptus underline underline-offset-4">{words}</Link>);
    } else {
      const amazon = isAmazonHost(new URL(href).hostname); // affiliate links are marked "sponsored"
      parts.push(
        <a key={at} href={href} target="_blank" rel={amazon ? "sponsored noopener" : "noopener"}
          className="font-medium text-eucalyptus underline underline-offset-4">
          {words}<span className="sr-only"> (opens in a new tab)</span>
        </a>,
      );
    }
    last = at + whole.length;
  }
  parts.push(<Cited key="end" text={text.slice(last)} at={text.length} />);
  return <>{parts}</>;
}

export default function RichText({ body }: { body: string }) {
  return (
    <>
      {splitBlocks(body).map((block, i) => {
        if (block.startsWith("## ")) {
          const heading = block.slice(3).trim();
          return (
            <h2 key={i} data-reveal id={toId(heading)} className="qh-h2 mt-6 text-[26px] font-extrabold leading-snug scroll-mt-24">
              {heading}
            </h2>
          );
        }
        // "Related: [words](link)" on its own line → a highlighted box (like the design's RELATED strip)
        const related = block.match(RELATED);
        if (related) {
          return (
            <aside key={i} className="my-1 flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-2xl bg-wall px-5 py-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-eucalyptus">Related</span>
              <span className="font-semibold [&_a]:text-ink [&_a]:decoration-eucalyptus">
                <Inline text={related[1]} />
              </span>
            </aside>
          );
        }
        // A YouTube link on its own line → the video, click to play
        const bareVideo = youtubeVideo(block);
        if (bareVideo) return <YouTubeVideo key={i} video={bareVideo} />;
        const picture = block.match(IMAGE);
        if (picture) {
          const [, alt, src] = picture;
          // ![caption](youtube link) → the video with a caption (or a step title above it)
          const video = youtubeVideo(src);
          if (video) {
            return (
              <div key={i} className="grid gap-4">
                {stepTitle(alt) && <StepHeading text={alt} />}
                <YouTubeVideo video={video} title={stepTitle(alt) ? undefined : alt} />
              </div>
            );
          }
          // A photo described as a step ("1. Cozy Sweater Dress") gets the step title ABOVE it,
          // like the other steps, instead of a small caption underneath
          const isStep = Boolean(stepTitle(alt));
          return (
            <div key={i} className="grid gap-4">
              {isStep && <StepHeading text={alt} />}
              {/* the photo fades up just after its step title (Reveal staggers things that appear together) */}
              <figure data-reveal className="grid gap-2">
                {/* the whole photo is shown (nothing trimmed), so step-by-step photos keep every detail */}
                <img src={src} alt={alt} loading="lazy" className="mx-auto h-auto max-h-[32rem] w-auto max-w-full rounded-3xl bg-white" />
                {alt && !isStep && <figcaption className="text-center text-sm text-ink/70">{alt}</figcaption>}
              </figure>
            </div>
          );
        }
        if (!block.includes("\n") && stepTitle(block)) return <StepHeading key={i} text={block} />;
        // Lines starting with "- " (or • or *) are bullet points: a list with small mustard dots,
        // matching the yellow step circles. Other lines around them stay paragraphs.
        // Single line breaks inside a paragraph are kept.
        const groups: { bullets: boolean; lines: string[] }[] = [];
        for (const line of block.split("\n")) {
          const bullet = BULLET.test(line);
          const text = bullet ? line.replace(BULLET, "") : line;
          const last = groups[groups.length - 1];
          if (last && last.bullets === bullet) last.lines.push(text);
          else groups.push({ bullets: bullet, lines: [text] });
        }
        const parts = groups.map((g, k) =>
          g.bullets ? (
            <ul key={k} data-reveal className="qh-bullets grid gap-2">
              {g.lines.map((line, j) => (
                <li key={j} style={{ "--i": j } as React.CSSProperties} className="relative pl-7 before:absolute before:left-1.5 before:top-[0.6em] before:h-2.5 before:w-2.5 before:rounded-full before:bg-mustard">
                  <Inline text={line} />
                </li>
              ))}
            </ul>
          ) : (
            <p key={k}>
              {g.lines.map((line, j) => (
                <span key={j}>
                  {j > 0 && <br />}
                  <Inline text={line} />
                </span>
              ))}
            </p>
          ),
        );
        return parts.length === 1 ? <Fragment key={i}>{parts[0]}</Fragment> : <div key={i} className="grid gap-3">{parts}</div>;
      })}
    </>
  );
}
