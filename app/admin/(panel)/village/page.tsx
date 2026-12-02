// app/admin/(panel)/village/page.tsx  →  yoursite/admin/village
// The backup Quality Hunt Village: your Mayor's Desk, villagers and diaries, saved in the website's own
// database so it keeps working without Claude Pro. Sage's free daily check is scripts/village/daily.mjs.
import { Suspense } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import VillageWorld from "@/components/VillageWorld";
import VillagerChat from "@/components/admin/VillagerChat";
import { hasGeminiKey } from "@/lib/gemini";
import { requireAdmin } from "@/lib/auth";
import { VILLAGERS, WORKING_IN_BACKUP, deskApprovals, recentChats, recentDiary, villageAgents, type VillageApproval } from "@/lib/village-desk";
import { decideApproval } from "@/app/admin/village-actions";

const when = (v: string | Date | null) =>
  v ? new Date(v).toLocaleString("en-US", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "";

const PILL: Record<string, string> = {
  pending: "bg-mustard-soft", approved: "bg-wall", running: "bg-wall", done: "bg-eucalyptus text-white",
  skipped: "bg-floor", failed: "bg-brick text-white", idle: "bg-floor", working: "bg-wall", needs_you: "bg-mustard", error: "bg-brick text-white",
};
function Pill({ status }: { status: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${PILL[status] ?? "bg-floor"}`}>{status.replace("_", " ")}</span>;
}

export default function VillagePage() {
  return (
    <div className="grid gap-6">
      <AdminHeader eyebrow="Backup village · works without Claude" title="Quality Hunt Village" />
      <Suspense fallback={<p>Loading…</p>}>
        <Village />
      </Suspense>
    </div>
  );
}

async function Village() {
  await requireAdmin();
  const [agents, desk, diary, chats] = await Promise.all([villageAgents(), deskApprovals(), recentDiary(), recentChats()]);
  const sage = agents.get("sage");

  return (
    <>
      <div className="grid gap-1 rounded-3xl bg-ink p-5 text-sm text-wall md:p-6">
        <p className="font-heading text-[19px] font-extrabold text-white">
          {sage?.last_at ? <>Sage last checked the website {when(sage.last_at)}</> : "Sage's free daily check hasn't run here yet"}
        </p>
        <p>
          While you have Claude Pro, your Claude village does the work and this one stays switched off.
          To switch it on, follow <b className="text-mustard-soft">scripts/village/README.md</b>.
        </p>
      </div>

      {/* The Mayor's Desk */}
      <section aria-labelledby="desk-heading" className="grid gap-3">
        <h2 id="desk-heading" className="text-[24px] font-extrabold">
          📋 Mayor&rsquo;s Desk {desk.waiting.length > 0 && <span className="ml-1 rounded-full bg-brick px-2.5 text-base text-white">{desk.waiting.length}</span>}
        </h2>
        {desk.waiting.length === 0 ? (
          <p className="rounded-3xl bg-white p-5">Nothing waiting for you. 🌿</p>
        ) : (
          desk.waiting.map((a) => <DeskCard key={a.id} a={a} />)
        )}
        {desk.recent.length > 0 && (
          <details className="rounded-3xl bg-white p-5">
            <summary className="cursor-pointer font-semibold">Recently decided ({desk.recent.length})</summary>
            <ul className="mt-3 grid gap-2 text-sm">
              {desk.recent.map((a) => (
                <li key={a.id} className="flex flex-wrap items-baseline gap-2 border-b border-dashed border-floor pb-2 last:border-0">
                  <Pill status={a.status} /> <b>{a.title}</b>
                  {a.result && <span className="text-ink/70">· {a.result}</span>}
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <VillagerChat villagers={VILLAGERS} hasKey={hasGeminiKey()}
        initial={chats.map((c) => ({ id: c.id, agent: c.agent, role: c.role, text: c.text }))} />

      <VillageWorld />

      {/* Villagers */}
      <section aria-labelledby="folk-heading" className="grid gap-3">
        <h2 id="folk-heading" className="text-[24px] font-extrabold">The villagers</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {VILLAGERS.map((v) => {
            const a = agents.get(v.id);
            const free = WORKING_IN_BACKUP.has(v.id);
            return (
              <li key={v.id} className="grid gap-1 rounded-2xl bg-white p-4 text-sm">
                <p className="flex flex-wrap items-center gap-2">
                  <b className="text-base">{v.name}</b>
                  {a && <Pill status={a.status} />}
                  <span className={`ml-auto text-xs font-semibold ${free ? "text-eucalyptus" : "text-ink/60"}`}>
                    {free ? "works in backup" : "needs Claude"}
                  </span>
                </p>
                <p className="text-ink/70">{v.role}</p>
                {a?.last && <p>Last: {a.last} <span className="text-ink/60">{when(a.last_at)}</span></p>}
                {a?.next && <p className="text-ink/70">Next: {a.next} {when(a.next_at)}</p>}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Diaries */}
      <section aria-labelledby="diary-heading" className="grid gap-3">
        <h2 id="diary-heading" className="text-[24px] font-extrabold">Village diary</h2>
        {diary.length === 0 ? (
          <p className="rounded-3xl bg-white p-5">No entries yet.</p>
        ) : (
          <ol className="grid gap-2 rounded-3xl bg-white p-5 text-sm">
            {diary.map((d) => (
              <li key={d.id} className="grid gap-0.5 border-b border-dashed border-floor pb-2 last:border-0">
                <span className="text-xs text-ink/60">
                  <b className="capitalize text-eucalyptus">{d.agent}</b> · {when(d.at)}
                </span>
                <span>{d.text}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

function DeskCard({ a }: { a: VillageApproval }) {
  const who = VILLAGERS.find((v) => v.id === a.agent)?.name ?? a.agent;
  return (
    <article className="grid gap-3 rounded-3xl bg-white p-5">
      <div className="grid gap-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-eucalyptus">From {who} · {when(a.created_at)}</p>
        <h3 className="text-[19px] font-bold leading-snug">{a.title}</h3>
        {a.summary && <p className="text-sm">{a.summary}</p>}
        {a.details && <p className="text-sm text-ink/70">{a.details}</p>}
      </div>
      <form action={decideApproval} className="grid gap-3">
        <input type="hidden" name="id" value={a.id} />
        {a.editable ? (
          <textarea name="edited_body" defaultValue={a.edited_body ?? a.body} rows={Math.min(14, a.body.split("\n").length + 2)}
            aria-label="Edit before approving" className="w-full rounded-xl border-[1.5px] border-floor bg-background px-3 py-2 font-mono text-sm focus:border-eucalyptus focus:bg-white" />
        ) : (
          a.body && <pre className="whitespace-pre-wrap rounded-xl bg-background p-3 text-sm">{a.body}</pre>
        )}
        <div className="flex flex-wrap gap-2">
          <button name="decision" value="approved" className="min-h-11 rounded-full bg-eucalyptus px-6 font-semibold text-white hover:bg-ink transition-colors">
            ✓ Approve
          </button>
          <button name="decision" value="skipped" className="min-h-11 rounded-full border-[1.5px] border-ink px-6 font-semibold">
            Skip
          </button>
        </div>
      </form>
    </article>
  );
}
