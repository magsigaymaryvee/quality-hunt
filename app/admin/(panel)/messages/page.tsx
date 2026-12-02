// app/admin/(panel)/messages/page.tsx  →  yoursite/admin/messages
import { Suspense } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { deleteMessage, setMessageStatus } from "@/app/admin/message-actions";

type Message = { id: number; name: string; email: string; body: string; status: string; created_at: string };

export default function MessagesPage() {
  return (
    <div className="grid gap-6">
      <AdminHeader eyebrow="Contact form" title="Messages" />
      <Suspense fallback={<p>Loading…</p>}>
        <MessageList />
      </Suspense>
    </div>
  );
}

async function MessageList() {
  await requireAdmin();
  const db = sql();
  // Keep the privacy-policy promise: messages older than 12 months are deleted automatically
  await db`delete from messages where created_at < now() - interval '12 months'`;
  // New ones first, then newest
  const rows = (await db`
    select id, name, email, body, status, created_at from messages
    order by (status = 'new') desc, created_at desc limit 100`) as Message[];
  if (rows.length === 0) return <p className="rounded-3xl bg-white p-6">No messages yet.</p>;

  return (
    <ul className="grid gap-3">
      {rows.map((m) => {
        const isNew = m.status === "new";
        return (
          <li key={m.id} className={`grid gap-3 rounded-3xl bg-white p-5 ${isNew ? "ring-2 ring-mustard" : ""}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-semibold">
                {isNew && <span className="mr-2 rounded-full bg-mustard px-2 py-0.5 text-xs">New</span>}
                {m.name} · <a href={`mailto:${m.email}`} className="text-eucalyptus underline">{m.email}</a>
              </p>
              <p className="text-xs text-ink/70">{new Date(m.created_at).toLocaleString("en-US")}</p>
            </div>
            {/* React shows this as plain text, so a sneaky message can't run code */}
            <p className="whitespace-pre-wrap rounded-2xl bg-background p-4 text-[15px]">{m.body}</p>
            <div className="flex flex-wrap items-center gap-3">
            <form action={setMessageStatus}>
              <input type="hidden" name="id" value={m.id} />
              <input type="hidden" name="status" value={isNew ? "read" : "new"} />
              <button className={`min-h-11 rounded-full px-4 text-sm font-semibold transition-colors ${isNew ? "bg-eucalyptus text-white hover:bg-ink" : "border-[1.5px] border-ink/40 hover:bg-background"}`}>
                {isNew ? "Mark as read" : "Mark as new"}
              </button>
            </form>
            {/* Two clicks to delete, so it can't happen by accident */}
            <details className="group">
              <summary className="cursor-pointer list-none min-h-11 inline-flex items-center rounded-full px-4 text-sm font-semibold text-brick-text hover:bg-background">
                Delete…
              </summary>
              <form action={deleteMessage} className="mt-2 flex flex-wrap items-center gap-2">
                <input type="hidden" name="id" value={m.id} />
                <span className="text-sm">Delete this message for good?</span>
                <button className="min-h-11 rounded-full bg-brick px-4 text-sm font-semibold text-white hover:bg-brick-text">
                  Yes, delete
                </button>
              </form>
            </details>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
