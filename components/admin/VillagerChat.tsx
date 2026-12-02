"use client";
// Chat with a villager (admin → Village). Answers come from Gemini's free tier via app/admin/chat-actions.ts.
import { useEffect, useRef, useState, useTransition } from "react";
import { clearChat, sendChat } from "@/app/admin/chat-actions";

type Line = { id: number | string; agent: string; role: "you" | "villager"; text: string };
type Villager = { id: string; name: string; role: string };

export default function VillagerChat({
  villagers, initial, hasKey,
}: { villagers: Villager[]; initial: Line[]; hasKey: boolean }) {
  const [who, setWho] = useState(villagers[0]?.id ?? "sage");
  const [lines, setLines] = useState<Line[]>(initial);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);
  const villager = villagers.find((v) => v.id === who);
  const mine = lines.filter((l) => l.agent === who);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [mine.length, who]);

  function send() {
    const text = draft.trim();
    if (!text || pending) return;
    setError("");
    setDraft("");
    const temp: Line = { id: `t${Date.now()}`, agent: who, role: "you", text };
    setLines((l) => [...l, temp]);
    start(async () => {
      const r = await sendChat(who, text);
      if (r.ok) {
        setLines((l) => [...l, { id: `r${Date.now()}`, agent: who, role: "villager", text: r.reply }]);
      } else {
        setLines((l) => l.filter((x) => x.id !== temp.id));
        setDraft(text);
        setError(r.message);
      }
    });
  }

  function clear() {
    if (!confirm(`Delete your whole chat with ${villager?.name}?`)) return;
    start(async () => {
      await clearChat(who);
      setLines((l) => l.filter((x) => x.agent !== who));
    });
  }

  return (
    <section aria-labelledby="chat-heading" className="grid gap-3">
      <h2 id="chat-heading" className="text-[24px] font-extrabold">💬 Chat with a villager</h2>
      <div className="grid gap-3 rounded-3xl bg-white p-5">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Pick a villager">
          {villagers.map((v) => (
            <button key={v.id} type="button" role="tab" aria-selected={v.id === who} onClick={() => { setWho(v.id); setError(""); }}
              className={`min-h-9 rounded-full px-3 text-sm font-semibold transition-colors ${
                v.id === who ? "bg-eucalyptus text-white" : "bg-background hover:bg-floor"}`}>
              {v.name}
            </button>
          ))}
        </div>
        {villager && <p className="text-sm text-ink/70">{villager.name} · {villager.role}</p>}

        <div className="grid max-h-[420px] min-h-[160px] content-start gap-2 overflow-y-auto rounded-2xl bg-background p-3" aria-live="polite">
          {mine.length === 0 && (
            <p className="text-sm text-ink/60">
              Say hi to {villager?.name}. Ask what they did last, what they&rsquo;d do next, or for an idea.
            </p>
          )}
          {mine.map((l) => (
            <p key={l.id}
              className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm ${
                l.role === "you" ? "justify-self-end bg-eucalyptus text-white" : "justify-self-start bg-white"}`}>
              {l.text}
            </p>
          ))}
          {pending && <p className="justify-self-start rounded-2xl bg-white px-3.5 py-2 text-sm text-ink/60">{villager?.name} is typing…</p>}
          <div ref={end} />
        </div>

        {error && <p role="alert" className="text-sm font-semibold text-brick">{error}</p>}
        {!hasKey && (
          <p className="text-sm text-ink/70">
            Chat needs your free Gemini key first: see <b>scripts/village/README.md</b>, step 1.
          </p>
        )}
        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex flex-wrap gap-2">
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={2} maxLength={1500}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            aria-label={`Message to ${villager?.name}`} placeholder={`Message ${villager?.name}…`} disabled={!hasKey}
            className="min-w-0 flex-1 rounded-xl border-[1.5px] border-floor bg-background px-3 py-2 text-sm focus:border-eucalyptus focus:bg-white" />
          <button disabled={!hasKey || pending || !draft.trim()}
            className="min-h-11 self-end rounded-full bg-eucalyptus px-6 font-semibold text-white transition-colors hover:bg-ink disabled:opacity-50">
            Send
          </button>
        </form>
        <p className="flex flex-wrap gap-x-3 text-xs text-ink/60">
          <span>Answers come from Google Gemini&rsquo;s free tier. Don&rsquo;t type passwords, money details or anything private.</span>
          {mine.length > 0 && (
            <button type="button" onClick={clear} className="underline hover:text-brick">Clear this chat</button>
          )}
        </p>
      </div>
    </section>
  );
}
