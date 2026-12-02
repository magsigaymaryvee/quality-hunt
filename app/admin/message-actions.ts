"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";

// Mark a message read (or back to new)
export async function setMessageStatus(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id")) || 0;
  const status = formData.get("status") === "read" ? "read" : "new";
  const db = sql();
  await db`update messages set status = ${status} where id = ${id}`;
  revalidatePath("/admin/messages");
}

// Delete a message for good (for "please delete my data" requests, or spam)
export async function deleteMessage(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id")) || 0;
  const db = sql();
  await db`delete from messages where id = ${id}`;
  revalidatePath("/admin/messages");
}
