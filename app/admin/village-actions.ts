"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";

// Approve (optionally with your edited text) or skip something on the Mayor's Desk.
// Approving only marks it: Sage's daily check carries it out (scripts/village/daily.mjs).
export async function decideApproval(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const decision = formData.get("decision") === "approved" ? "approved" : "skipped";
  const edited = formData.get("edited_body");
  const db = sql();
  const [row] = await db`select editable, status from village_approvals where id = ${id}`;
  if (!row || row.status !== "pending") return; // already decided
  const editedBody = row.editable && typeof edited === "string" ? edited.slice(0, 20000) : null;
  await db`update village_approvals set status = ${decision}, decided_at = now(),
    edited_body = coalesce(${editedBody}, edited_body) where id = ${id} and status = 'pending'`;
  revalidatePath("/admin/village");
  revalidatePath("/admin");
}
