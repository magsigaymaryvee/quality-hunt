// lib/deletes.ts
// What deleting an item or a post will touch, so the admin can show it before you confirm. Server only.
import "server-only";
import { sql } from "@/lib/db";

// The posts and Style Studio looks that show this item (deleting the item takes it out of them)
export async function itemUsage(itemId: number): Promise<{ posts: string[]; looks: number }> {
  const db = sql();
  const posts = await db`select p.title from post_items pi join posts p on p.id = pi.post_id
    where pi.item_id = ${itemId} order by p.title`;
  const [{ n }] = await db`select count(distinct look_id)::int as n from look_items where item_id = ${itemId}`;
  return { posts: posts.map((p) => String(p.title)), looks: n };
}
