"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { CATEGORIES } from "@/lib/categories";
import { cleanMonth } from "@/lib/plan";

const STATUSES = ["idea", "writing", "done"];

function read(formData: FormData) {
  const category = String(formData.get("category") ?? "");
  const due = String(formData.get("due_date") ?? "").trim();
  return {
    title: String(formData.get("title") ?? "").trim().slice(0, 140),
    category: (CATEGORIES as string[]).includes(category) ? category : "style",
    due_date: /^\d{4}-\d{2}-\d{2}$/.test(due) ? due : null,
    notes: String(formData.get("notes") ?? "").trim().slice(0, 2000),
  };
}

// Add an article to a month's plan
export async function addPlanItem(formData: FormData) {
  await requireAdmin();
  const month = cleanMonth(String(formData.get("month") ?? ""));
  const v = read(formData);
  if (!v.title) return;
  await sql()`
    insert into content_plan (month, title, category, due_date, notes)
    values (${month + "-01"}::date, ${v.title}, ${v.category}, ${v.due_date}, ${v.notes})`;
  revalidatePath("/admin/plan");
}

// Change the title, category, date or notes
export async function updatePlanItem(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id")) || 0;
  const v = read(formData);
  if (!v.title) return;
  await sql()`
    update content_plan set title = ${v.title}, category = ${v.category}, due_date = ${v.due_date}, notes = ${v.notes}
    where id = ${id}`;
  revalidatePath("/admin/plan");
}

// Idea → Writing → Published
export async function setPlanStatus(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id")) || 0;
  const status = String(formData.get("status") ?? "");
  if (!STATUSES.includes(status)) return;
  await sql()`update content_plan set status = ${status} where id = ${id}`;
  revalidatePath("/admin/plan");
}

// Move an unfinished article to next month
export async function movePlanItem(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id")) || 0;
  const to = cleanMonth(String(formData.get("to") ?? ""));
  await sql()`update content_plan set month = ${to + "-01"}::date where id = ${id}`;
  revalidatePath("/admin/plan");
}

export async function deletePlanItem(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id")) || 0;
  await sql()`delete from content_plan where id = ${id}`;
  revalidatePath("/admin/plan");
}
