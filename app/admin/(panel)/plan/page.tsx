// app/admin/(panel)/plan/page.tsx  →  yoursite/admin/plan
// "This month": the articles you plan to write this month. Your computer opens this page when it starts
// (see scripts/open-plan-at-startup.ps1).
import Link from "next/link";
import { Suspense } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import { requireAdmin } from "@/lib/auth";
import { CATEGORIES, CATEGORY_LABELS, CATEGORY_TEXT } from "@/lib/categories";
import { PLAN_STATUSES, cleanMonth, listPlan, monthKey, monthLabel, shiftMonth, type PlanItem } from "@/lib/plan";
import { addPlanItem, deletePlanItem, movePlanItem, setPlanStatus, updatePlanItem } from "@/app/admin/plan-actions";

type Props = { searchParams: Promise<{ month?: string }> };

const inputClass = "min-h-11 w-full rounded-xl border-[1.5px] border-floor bg-background px-3 focus:border-eucalyptus focus:bg-white";

// A date from the database → "2026-12-14" (for date boxes) — works for both text and Date values
function toDay(value: string | Date | null): string {
  if (!value) return "";
  if (typeof value === "string") return value.slice(0, 10);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
}

function niceDay(value: string | Date | null): string {
  const day = toDay(value);
  if (!day) return "";
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

export default function PlanPage({ searchParams }: Props) {
  return (
    <div className="grid gap-6">
      <AdminHeader eyebrow="Content plan" title="This month" />
      <Suspense fallback={<p>Loading…</p>}>
        <Plan searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Plan({ searchParams }: Props) {
  await requireAdmin();
  const month = cleanMonth((await searchParams).month);
  const items = await listPlan(month);
  const done = items.filter((i) => i.status === "done").length;
  const isNow = month === monthKey();
  const today = toDay(new Date());

  return (
    <>
      {/* Month switcher + progress */}
      <div className="grid gap-4 rounded-3xl bg-ink p-5 text-white md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={`/admin/plan?month=${shiftMonth(month, -1)}`} className="min-h-11 inline-flex items-center rounded-full px-3 text-sm text-wall hover:bg-white/10">
            ← {monthLabel(shiftMonth(month, -1))}
          </Link>
          <h2 className="text-center font-heading text-[26px] font-extrabold">
            {monthLabel(month)}
            {!isNow && (
              <Link href="/admin/plan" className="ml-3 align-middle text-xs font-semibold text-mustard-soft underline underline-offset-4">
                back to this month
              </Link>
            )}
          </h2>
          <Link href={`/admin/plan?month=${shiftMonth(month, 1)}`} className="min-h-11 inline-flex items-center rounded-full px-3 text-sm text-wall hover:bg-white/10">
            {monthLabel(shiftMonth(month, 1))} →
          </Link>
        </div>
        {items.length > 0 && (
          <div className="grid gap-2">
            <p className="text-sm">
              <b className="text-mustard-soft">{done} of {items.length}</b> published
              {done === items.length && " 🎉 all done!"}
            </p>
            <div className="h-2.5 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={done} aria-label="Articles published this month">
              <div className="h-full rounded-full bg-mustard transition-[width] duration-700" style={{ width: `${(done / items.length) * 100}%` }} />
            </div>
          </div>
        )}
      </div>

      {/* The articles */}
      {items.length === 0 ? (
        <p className="rounded-3xl bg-white p-6">Nothing planned for {monthLabel(month)} yet. Add your first article below.</p>
      ) : (
        <ol className="grid gap-3">
          {items.map((item) => (
            <PlanCard key={item.id} item={item} month={month} today={today} />
          ))}
        </ol>
      )}

      {/* Add an article */}
      <form action={addPlanItem} className="grid gap-4 rounded-3xl bg-white p-5 md:p-6">
        <h2 className="text-[20px] font-extrabold">Add an article to {monthLabel(month)}</h2>
        <input type="hidden" name="month" value={month} />
        <div className="grid gap-1">
          <label htmlFor="new-title" className="text-sm font-semibold">Article title (a working title is fine)</label>
          <input id="new-title" name="title" required maxLength={140} placeholder="5 ways to style a camel coat" className={inputClass} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1">
            <label htmlFor="new-category" className="text-sm font-semibold">Category</label>
            <select id="new-category" name="category" className={inputClass}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
            </select>
          </div>
          <div className="grid gap-1">
            <label htmlFor="new-due" className="text-sm font-semibold">Publish by (optional)</label>
            <input id="new-due" name="due_date" type="date" className={inputClass} />
          </div>
        </div>
        <div className="grid gap-1">
          <label htmlFor="new-notes" className="text-sm font-semibold">Notes (optional): sources to check, photos to take…</label>
          <textarea id="new-notes" name="notes" rows={2} maxLength={2000} className={`${inputClass} py-2`} />
        </div>
        <button className="min-h-11 justify-self-start rounded-full bg-eucalyptus px-6 font-semibold text-white hover:bg-ink transition-colors">
          Add to plan
        </button>
      </form>
    </>
  );
}

function PlanCard({ item, month, today }: { item: PlanItem; month: string; today: string }) {
  const due = toDay(item.due_date);
  const late = item.status !== "done" && due !== "" && due < today;
  const postHref = item.post_id ? `/admin/posts/${item.post_id}` : `/admin/posts/new?plan=${item.id}`;

  return (
    <li className={`grid gap-3 rounded-3xl bg-white p-5 ${item.status === "done" ? "opacity-75" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1 min-w-0">
          <p className={`text-xs font-semibold uppercase tracking-wider ${CATEGORY_TEXT[item.category] ?? ""}`}>
            {CATEGORY_LABELS[item.category] ?? item.category}
            {due && (
              <span className={`ml-2 normal-case tracking-normal ${late ? "text-brick-text" : "text-ink/70"}`}>
                · {late ? "was due" : "due"} {niceDay(item.due_date)}
              </span>
            )}
          </p>
          <h3 className={`text-[19px] font-bold leading-snug ${item.status === "done" ? "line-through decoration-eucalyptus decoration-2" : ""}`}>
            {item.title}
          </h3>
          {item.notes && <p className="whitespace-pre-line text-sm text-ink/80">{item.notes}</p>}
        </div>
        <Link href={postHref} className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-eucalyptus px-5 text-sm font-semibold text-white hover:bg-ink transition-colors">
          {item.post_id ? "Open the post →" : "Start writing →"}
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Idea → Writing → Published */}
        <form action={setPlanStatus} className="flex flex-wrap gap-1 rounded-full bg-background p-1" aria-label="Status">
          <input type="hidden" name="id" value={item.id} />
          {PLAN_STATUSES.map((s) => (
            <button key={s.value} name="status" value={s.value} aria-pressed={item.status === s.value}
              className={`min-h-9 rounded-full px-3 text-sm font-semibold transition-colors ${
                item.status === s.value ? (s.value === "done" ? "bg-eucalyptus text-white" : "bg-ink text-white") : "hover:bg-floor"
              }`}>
              {s.label}
            </button>
          ))}
        </form>

        <details className="group ml-auto">
          <summary className="min-h-9 cursor-pointer list-none rounded-full px-3 py-1.5 text-sm font-semibold underline underline-offset-4">
            Edit
          </summary>
          <div className="mt-3 grid gap-3 rounded-2xl bg-background p-4">
            <form action={updatePlanItem} className="grid gap-3">
              <input type="hidden" name="id" value={item.id} />
              <input name="title" required maxLength={140} defaultValue={item.title} aria-label="Title" className={inputClass} />
              <div className="grid gap-3 sm:grid-cols-2">
                <select name="category" defaultValue={item.category} aria-label="Category" className={inputClass}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
                </select>
                <input name="due_date" type="date" defaultValue={due} aria-label="Publish by" className={inputClass} />
              </div>
              <textarea name="notes" rows={2} maxLength={2000} defaultValue={item.notes} aria-label="Notes" className={`${inputClass} py-2`} />
              <button className="min-h-10 justify-self-start rounded-full bg-ink px-5 text-sm font-semibold text-white">Save changes</button>
            </form>
            <div className="flex flex-wrap gap-2 border-t border-floor pt-3">
              {item.status !== "done" && (
                <form action={movePlanItem}>
                  <input type="hidden" name="id" value={item.id} />
                  <input type="hidden" name="to" value={shiftMonth(month, 1)} />
                  <button className="min-h-10 rounded-full border-[1.5px] border-ink px-4 text-sm font-semibold">Move to {monthLabel(shiftMonth(month, 1))}</button>
                </form>
              )}
              <form action={deletePlanItem}>
                <input type="hidden" name="id" value={item.id} />
                <button className="min-h-10 rounded-full px-4 text-sm font-semibold text-brick-text underline underline-offset-4">Remove from plan</button>
              </form>
            </div>
          </div>
        </details>
      </div>
    </li>
  );
}
