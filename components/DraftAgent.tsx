"use client"; // buttons in the post form

import { useState, useTransition } from "react";
import { checkPostCopying, draftPost } from "@/app/admin/draft-actions";
import type { CopyReport } from "@/lib/copy-check";

const box = (id: string) => document.getElementById(id) as HTMLTextAreaElement | HTMLInputElement | null;

// "✨ Draft it with sources": the agent researches and writes a first draft into the Post text and
// Sources boxes. Nothing is saved until you click Save. Your job: check every link and fact.
export function DraftAgent({ defaultNotes, onFilled }: { defaultNotes: string; onFilled: () => void }) {
  const [notes, setNotes] = useState(defaultNotes);
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ error?: string; notes?: string[]; copy?: CopyReport; sourceCount?: number } | null>(null);

  function run() {
    const body = box("body"), sources = box("sources");
    if (!body || !sources) return;
    if ((body.value.trim() || sources.value.trim()) && !window.confirm("Replace what's in the post text and sources with the agent's draft?")) return;
    setResult(null);
    start(async () => {
      const res = await draftPost({
        title: box("title")?.value ?? "", category: box("category")?.value ?? "style",
        summary: box("summary")?.value ?? "", extra: notes,
      });
      if (res.error || !res.draft) { setResult({ error: res.error ?? "Something went wrong." }); return; }
      body.value = res.draft.body;
      sources.value = res.draft.sources;
      onFilled();
      setResult({ notes: res.draft.notes, copy: res.draft.copy, sourceCount: res.draft.sources.split("\n").filter(Boolean).length });
    });
  }

  return (
    <div className="grid gap-3 rounded-2xl border-[1.5px] border-eucalyptus/40 bg-wall/50 p-4">
      <div className="grid gap-1">
        <p className="text-sm font-semibold">✨ Draft agent (free, Gemini + Google Search)</p>
        <p className="text-xs text-ink/80">
          Writes a first draft from real sources, with [1] numbers and the Sources list filled in. It never copies sentences,
          never claims it tried anything, and never saves or publishes. <b>Your job:</b> open every link, check it&rsquo;s a legit site
          that really says what the post says, and replace the &ldquo;ADD YOUR OWN&rdquo; line with your own experience.
        </p>
      </div>
      <label className="grid gap-1 text-sm">
        <span className="font-semibold">What should it cover? (optional)</span>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={2000}
          placeholder="e.g. 5 outfit ideas for winter, mention comfort for all-day wear"
          className="w-full rounded-xl border-[1.5px] border-floor bg-background px-3 py-2 focus:border-eucalyptus focus:bg-white" />
      </label>
      <button type="button" onClick={run} disabled={pending}
        className="min-h-11 justify-self-start rounded-full bg-eucalyptus px-6 text-sm font-semibold text-white hover:bg-ink disabled:opacity-60 transition-colors">
        {pending ? "Researching and writing… (about a minute)" : "✨ Draft it with sources"}
      </button>
      <div aria-live="polite" className="grid gap-2 text-sm">
        {result?.error && <p className="font-semibold text-brick-text">{result.error}</p>}
        {result?.sourceCount !== undefined && (
          <p className="font-semibold text-eucalyptus">✓ Draft ready with {result.sourceCount} source{result.sourceCount === 1 ? "" : "s"}. Now check every link below.</p>
        )}
        {result?.notes?.map((n) => <p key={n} className="text-ink/80">{n}</p>)}
        {result?.copy && <CopyResult report={result.copy} />}
      </div>
    </div>
  );
}

// "🔍 Check for copying": compares the post with every source page (also runs when you publish)
export function CopyCheckButton() {
  const [pending, start] = useTransition();
  const [report, setReport] = useState<CopyReport | null>(null);
  return (
    <div className="grid gap-2">
      <button type="button" disabled={pending}
        onClick={() => start(async () => setReport(await checkPostCopying(box("body")?.value ?? "", box("sources")?.value ?? "")))}
        className="min-h-11 justify-self-start rounded-full border-[1.5px] border-ink px-5 text-sm font-semibold hover:bg-ink hover:text-white disabled:opacity-60 transition-colors">
        {pending ? "Opening the source pages…" : "🔍 Check for copying"}
      </button>
      <div aria-live="polite">{report && <CopyResult report={report} />}</div>
    </div>
  );
}

function CopyResult({ report }: { report: CopyReport }) {
  return (
    <div className={`grid gap-1 rounded-xl p-3 text-sm ${report.matches.length ? "bg-brick/10" : "bg-wall"}`}>
      {report.matches.length === 0 ? (
        <p className="font-semibold">✓ Copy check: no runs of 8+ words match the source pages.</p>
      ) : (
        <>
          <p className="font-semibold text-brick-text">Copy check: rewrite these in your own words (they match a source too closely):</p>
          <ul className="grid list-disc gap-1 pl-5">
            {report.matches.map((m, i) => <li key={i}>&ldquo;{m.phrase}&rdquo; <span className="text-ink/60">(source [{m.source}])</span></li>)}
          </ul>
        </>
      )}
      {report.unreadable.length > 0 && (
        <p className="text-ink/70">Couldn&rsquo;t open source {report.unreadable.map((n) => `[${n}]`).join(", ")} to compare (some shops block checks). Check those by eye.</p>
      )}
    </div>
  );
}
