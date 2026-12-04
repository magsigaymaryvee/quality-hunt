// lib/admin-posts.ts
// The admin's database questions about posts (drafts included).
import { sql } from "@/lib/db";
import type { Category } from "@/lib/posts";
import { emptyBox, type BoxRow } from "@/lib/product-schema";

export type AdminPost = {
  id: number;
  title: string;
  slug: string;
  category: Category;
  summary: string;
  body: string;
  status: "draft" | "published";
  publish_at: string | Date | null;
  updated_at: string | Date;
  image_url: string | null;
  sources: string; // one per line, "Name | https://link" (lib/sources.ts)
  item_ids: number[]; // the finds shown in this post, in order
  product_id?: number | null; // its own product for the yellow box (empty = the site-wide one)
};

export async function listPosts(): Promise<AdminPost[]> {
  const db = sql();
  const rows = await db`
    select p.*,
      coalesce((select array_agg(pi.item_id order by pi.position) from post_items pi where pi.post_id = p.id), '{}') as item_ids
    from posts p order by p.updated_at desc`;
  return rows as AdminPost[];
}

export async function getAdminPost(id: number): Promise<AdminPost | null> {
  const db = sql();
  const rows = await db`
    select p.*,
      coalesce((select array_agg(pi.item_id order by pi.position) from post_items pi where pi.post_id = p.id), '{}') as item_ids
    from posts p where p.id = ${id}`;
  return (rows[0] as AdminPost | undefined) ?? null;
}

// Every item, so you can tick which ones go in a post
// A post's saved links for its yellow box, as the editor shows them (lib/product-schema.ts)
export async function getPostBoxes(postId: number): Promise<BoxRow[]> {
  try {
    const rows = await sql()`
      select sp.* from post_products pp join shop_products sp on sp.id = pp.product_id
      where pp.post_id = ${postId} order by pp.position`;
    return rows.map((p) => p.post_only
      ? { kind: "new" as const, product_id: "", id: String(p.id), shop: p.shop, store_name: p.store_name ?? "", name: p.name,
          blurb: p.blurb, price: p.price, url: p.url, image_url: p.image_url ?? "", label: p.label ?? "", button: p.button ?? "" }
      : { ...emptyBox("pick"), product_id: String(p.id) });
  } catch {
    return [];
  }
}

// The products and affiliate links a post can pick for its yellow box (empty before db/week-24.sql)
export type ProductChoice = { id: number; name: string; status: string; shop: string; store_name: string | null; spotlight: boolean };
export async function listProductChoices(): Promise<ProductChoice[]> {
  try {
    const rows = await sql()`select id, name, status, shop, store_name, spotlight from shop_products where not post_only order by position, id desc`;
    return rows as ProductChoice[];
  } catch {
    return [];
  }
}

export async function listItemChoices(): Promise<{ id: number; name: string; status: string }[]> {
  const db = sql();
  const rows = await db`select id, name, status from items order by name`;
  return rows as { id: number; name: string; status: string }[];
}

// "My Best Boots!" → "my-best-boots"
export function makeSlug(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // é → e
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function postStatusLabel(post: AdminPost): string {
  if (post.status === "draft") return "Draft";
  if (post.publish_at && new Date(post.publish_at) > new Date()) return "Scheduled";
  return "Live";
}
