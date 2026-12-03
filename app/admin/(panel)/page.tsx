// app/admin/(panel)/page.tsx  →  yoursite/admin
import Link from "next/link";
import { Suspense } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { removeUnusedImages } from "@/lib/uploads";
import { nextUp } from "@/lib/plan";

export default function DashboardPage() {
  return (
    <div className="grid gap-6">
      <AdminHeader eyebrow="Quality Hunt" title="Dashboard" />
      <Suspense fallback={<p>Loading…</p>}>
        <Dashboard />
      </Suspense>
    </div>
  );
}

async function Dashboard() {
  await requireAdmin(); // check again: never trust that the layout ran first
  const db = sql();
  // Housekeeping: forget expired sign-ins and sign-in activity older than 90 days
  await db`delete from sessions where expires_at < now()`;
  await db`delete from security_events where created_at < now() - interval '90 days'`;
  await removeUnusedImages(); // photos nothing uses any more (kept for a day first)
  const [counts] = await db`
    select
      (select count(*) from items)::int as items,
      (select count(*) from posts)::int as posts,
      (select count(*) from messages where status = 'new')::int as new_messages`;
  const events = await db`
    select kind, detail, created_at from security_events
    order by created_at desc limit 10`;

  const cards = [
    { label: "Posts", value: counts.posts, href: "/admin/posts", action: "Write a post", actionHref: "/admin/posts/new", colors: "bg-eucalyptus text-white" },
    { label: "Items", value: counts.items, href: "/admin/items", action: "Add an item", actionHref: "/admin/items/new", colors: "bg-brick text-white" },
    { label: "New messages", value: counts.new_messages, href: "/admin/messages", action: "Read messages", actionHref: "/admin/messages", colors: "bg-mustard-soft text-ink" },
  ];

  const plan = await nextUp();

  return (
    <>
      {/* This month's plan at a glance */}
      <Link href="/admin/plan" className="grid gap-1 rounded-3xl bg-ink p-5 text-white hover:bg-ink/90 md:p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-mustard-soft">
          This month · {plan.total === 0 ? "nothing planned yet" : `${plan.done} of ${plan.total} published`}
        </p>
        <p className="font-heading text-[22px] font-extrabold leading-snug">
          {plan.item ? <>Next up: {plan.item.title}</> : plan.total > 0 ? "Everything this month is published 🎉" : "Plan this month's articles"}
        </p>
        <p className="text-sm text-wall">Open the plan →</p>
      </Link>

      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className={`grid gap-1 rounded-3xl p-5 ${card.colors}`}>
            <Link href={card.href} className="text-sm font-medium hover:underline underline-offset-4">{card.label}</Link>
            <p className="font-heading text-[44px] font-extrabold leading-none">{card.value}</p>
            <Link href={card.actionHref} className="mt-3 text-sm font-semibold hover:underline underline-offset-4">
              {card.action} →
            </Link>
          </div>
        ))}
      </div>

      <div className="grid gap-3 rounded-3xl bg-white p-5 md:p-6">
        <h2 className="text-[20px] font-extrabold">Recent sign-in activity</h2>
        {events.length === 0 ? (
          <p className="text-sm">Nothing yet.</p>
        ) : (
          <ul className="grid text-sm">
            {events.map((event, i) => {
              const warn = event.kind === "locked" || event.kind === "new_device";
              return (
                <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-dashed border-floor py-2.5 last:border-0">
                  <span className={`h-2 w-2 rounded-full ${warn ? "bg-brick" : "bg-plant"}`} aria-hidden="true" />
                  <span className={`capitalize ${warn ? "font-semibold text-brick-text" : "font-medium"}`}>
                    {event.kind.replace(/_/g, " ")}
                  </span>
                  {event.detail && <span className="text-ink/70">{event.detail}</span>}
                  <span className="ml-auto text-xs text-ink/70">{new Date(event.created_at).toLocaleString("en-US")}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
