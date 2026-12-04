"use client";
// Moving parts of a blog post page (components/PostArticle.tsx):
//   ReadingProgress  a thin mustard bar along the top that fills as you read, and a "Back to top" button
//   PostToc          "In this post": the section you're reading is highlighted as you scroll
//   ShareButtons     Save on Pinterest and Copy link
// Everything still works (just without movement) for people who ask their device for less motion.
import { useEffect, useState } from "react";
import { stepTitle, toId } from "@/components/RichText";

export function ReadingProgress() {
  const [progress, setProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const article = document.querySelector<HTMLElement>("[data-post-body]");
      const end = article ? article.getBoundingClientRect().bottom + window.scrollY - window.innerHeight : document.body.scrollHeight;
      setProgress(Math.min(1, Math.max(0, window.scrollY / Math.max(1, end))));
      setShowTop(window.scrollY > 900);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    // "contents": the page-opening animation (main > article > * in globals.css) must not touch these fixed parts
    <div className="contents">
      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-50 h-1 bg-transparent">
        <div className="h-full origin-left bg-mustard transition-transform duration-150 ease-out" style={{ transform: `scaleX(${progress})` }} />
      </div>
      <button type="button" onClick={() => window.scrollTo({ top: 0 })} tabIndex={showTop ? 0 : -1} aria-hidden={!showTop}
        className={`fixed bottom-5 right-5 z-40 inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white shadow-lg transition-[opacity,translate,background-color] duration-300 hover:bg-eucalyptus ${
          showTop ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`}>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 19V5M5 12l7-7 7 7" />
        </svg>
        Back to top
      </button>
    </div>
  );
}

export function PostToc({ headings, inline = false }: { headings: string[]; inline?: boolean }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      let current: string | null = null;
      for (const h of headings) {
        const el = document.getElementById(toId(h));
        if (el && el.getBoundingClientRect().top < 140) current = h;
      }
      setActive(current);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(frame); };
  }, [headings]);

  const list = (
    <ol className="grid gap-0.5 text-[15px]">
      {headings.map((h) => {
        const step = Boolean(stepTitle(h));
        const on = h === active;
        return (
          <li key={h}>
            <a href={`#${toId(h)}`} aria-current={on ? "location" : undefined}
              className={`relative block rounded-xl py-1.5 pr-3 leading-snug transition-[background-color,color,padding] duration-300 hover:bg-wall ${
                step ? "pl-7 text-[14px]" : "pl-4 font-semibold"} ${on ? "bg-wall text-eucalyptus" : "text-ink/80"}`}>
              <span aria-hidden="true" className={`absolute left-1.5 top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-mustard transition-[opacity,scale] duration-300 ${
                on ? "scale-100 opacity-100" : "scale-y-0 opacity-0"}`} />
              {h}
            </a>
          </li>
        );
      })}
    </ol>
  );

  if (inline) {
    // phones and tablets: a box you can open and close
    return (
      <details className="group rounded-3xl bg-white p-5 open:pb-4">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[18px] font-extrabold [&::-webkit-details-marker]:hidden">
          In this post
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 transition-transform duration-300 group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </summary>
        <div className="mt-3">{list}</div>
      </details>
    );
  }
  return (
    <nav aria-labelledby="toc-heading" className="grid gap-3 rounded-3xl bg-white p-5">
      <h2 id="toc-heading" className="text-[18px] font-extrabold">In this post</h2>
      {list}
    </nav>
  );
}

export function ShareButtons({ pinUrl, postUrl }: { pinUrl: string; postUrl: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(postUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* the browser didn't allow it: nothing to do */ }
  }
  return (
    <div className="flex flex-wrap gap-2">
      <a href={pinUrl} target="_blank" rel="noopener"
        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brick px-5 text-sm font-semibold text-white transition-[background-color,translate,box-shadow,scale] duration-200 hover:-translate-y-0.5 hover:bg-brick-text hover:shadow-md active:scale-[.97]">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z" />
        </svg>
        Save on Pinterest<span className="sr-only"> (opens in a new tab)</span>
      </a>
      <button type="button" onClick={copy}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-ink px-5 text-sm font-semibold transition-[background-color,color,translate] duration-200 hover:-translate-y-0.5 hover:bg-ink hover:text-white">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {copied ? <path d="M5 12l5 5L20 7" /> : <><path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1" /><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1" /></>}
        </svg>
        <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span>
      </button>
    </div>
  );
}
