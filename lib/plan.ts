// lib/plan.ts
// The monthly article plan (admin → This month). Server only.
import { sql } from "@/lib/db";
import type { Category } from "@/lib/categories";

export type PlanStatus = "idea" | "writing" | "done";
export const PLAN_STATUSES: { value: PlanStatus; label: string }[] = [
  { value: "idea", label: "Idea" },
  { value: "writing", label: "Writing" },
  { value: "done", label: "Published" },
];

export type PlanItem = {
  id: number;
  month: string | Date;
  title: string;
  category: Category;
  due_date: string | Date | null;
  status: PlanStatus;
  notes: string;
  post_id: number | null;
  post_slug: string | null;
  post_status: string | null;
};

// "2026-12" for the month a date is in (your computer's/server's calendar)
export function monthKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

// "2026-12" → a safe "2026-12", or this month if it's not a real month
export function cleanMonth(value: string | undefined): string {
  return value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) ? value : monthKey();
}

export function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number);
  return monthKey(new Date(y, m - 1 + by, 1));
}

export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export async function listPlan(month: string): Promise<PlanItem[]> {
  const db = sql();
  const rows = await db`
    select c.*, p.slug as post_slug, p.status as post_status
    from content_plan c left join posts p on p.id = c.post_id
    where c.month = ${month + "-01"}::date
    order by c.due_date nulls last, c.id`;
  return rows as PlanItem[];
}

export async function getPlanItem(id: number): Promise<PlanItem | null> {
  const db = sql();
  const rows = await db`select c.*, null as post_slug, null as post_status from content_plan c where c.id = ${id}`;
  return (rows[0] as PlanItem | undefined) ?? null;
}

// For the dashboard: the next unfinished article this month
export async function nextUp(): Promise<{ item: PlanItem | null; done: number; total: number }> {
  const items = await listPlan(monthKey());
  return {
    item: items.find((i) => i.status !== "done") ?? null,
    done: items.filter((i) => i.status === "done").length,
    total: items.length,
  };
}
