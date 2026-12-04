"use server";
// Deleting an item or a post for good (admin only). The form asks you to confirm first.
// Deleted rows are gone from the Neon database: there is no undo.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { removeUnusedImages } from "@/lib/uploads";

function refreshSite() {
  for (const path of ["/", "/blog", "/shop", "/style-studio", "/admin", "/admin/items", "/admin/posts", "/admin/plan"]) {
    revalidatePath(path);
  }
}

export async function deleteItem(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id")) || 0;
  if (formData.get("confirm") !== "yes" || !id) redirect(`/admin/items/${id}`);
  const db = sql();
  // Take it out of posts and Style Studio looks first; its drawings and link checks go with it
  await db`delete from post_items where item_id = ${id}`;
  await db`delete from look_items where item_id = ${id}`;
  await db`delete from items where id = ${id}`;
  await removeUnusedImages();
  refreshSite();
  redirect("/admin/items?deleted=1");
}

export async function deletePost(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id")) || 0;
  if (formData.get("confirm") !== "yes" || !id) redirect(`/admin/posts/${id}`);
  const db = sql();
  // A planned article that became this post goes back to "idea" (the post it pointed to is gone)
  await db`update content_plan set status = 'idea' where post_id = ${id}`;
  // Its finds list goes with it (post_items is deleted along with the post)
  // Links made just for this post go with it (ones from Products & links stay)
  const own = await db`select sp.id from post_products pp join shop_products sp on sp.id = pp.product_id
    where pp.post_id = ${id} and sp.post_only`.catch(() => []);
  const [post] = await db`delete from posts where id = ${id} returning slug`;
  if (own.length > 0) await db`delete from shop_products where post_only and id = any(${own.map((r) => r.id as number)})`;
  await removeUnusedImages();
  refreshSite();
  if (post?.slug) revalidatePath(`/blog/${post.slug}`);
  redirect("/admin/posts?deleted=1");
}
