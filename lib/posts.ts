// src/lib/posts.ts
// Every question the site asks the database about posts lives here.
import { connection } from "next/server";
import { sql } from "@/lib/db";

import { CATEGORIES, type Category } from "@/lib/categories";

// Re-exported so server files can keep importing these from here
export * from "@/lib/categories";

export type Post = {
  id: number;
  title: string;
  slug: string;
  category: Category;
  summary: string;
  body: string;
  publish_at: string | Date | null;
  updated_at: string | Date;
  image_url?: string | null; // cover picture (optional)
  sources?: string; // one per line, "Name | https://link" (lib/sources.ts)
};

export type Item = {
  id: number;
  name: string;
  amazon_url: string;
  why_it_works: string;
  price_range: string;
  image_url?: string | null; // product photo (optional)
};

// Is this word one of our 3 categories?
export function isCategory(value: string | undefined): value is Category {
  return value !== undefined && (CATEGORIES as string[]).includes(value);
}

// Published = status is 'published' AND the publish time has arrived (or is empty)
// search = optional words to look for in the title or summary
export async function getPublishedPosts(category?: Category, limit = 50, search?: string): Promise<Post[]> {
  await connection(); // always ask the database fresh
  const db = sql();
  const like = search ? `%${search}%` : null;
  const rows = await db`
    select * from posts
    where status = 'published'
      and (publish_at is null or publish_at <= now())
      and (${category ?? null}::text is null or category = ${category ?? null})
      and (${like}::text is null or title ilike ${like} or summary ilike ${like})
    order by coalesce(publish_at, updated_at) desc
    limit ${limit}`;
  return rows as Post[];
}

// Other posts to read next: same category first, then the newest
export async function getRelatedPosts(post: Post, limit = 3): Promise<Post[]> {
  await connection();
  const db = sql();
  const rows = await db`
    select * from posts
    where status = 'published'
      and (publish_at is null or publish_at <= now())
      and id <> ${post.id}
    order by (category = ${post.category}) desc, coalesce(publish_at, updated_at) desc
    limit ${limit}`;
  return rows as Post[];
}

// The newest live items that sit in a live post (for "Checked & worth it" on the home page)
export async function getRecentItems(limit = 4): Promise<Item[]> {
  await connection();
  const db = sql();
  const rows = await db`
    select distinct on (i.id) i.id, i.name, i.amazon_url, i.why_it_works, i.price_range, i.image_url,
      coalesce(p.publish_at, p.updated_at) as posted
    from post_items pi
    join items i on i.id = pi.item_id
    join posts p on p.id = pi.post_id
    where i.status = 'published'
      and (i.publish_at is null or i.publish_at <= now())
      and p.status = 'published'
      and (p.publish_at is null or p.publish_at <= now())
    order by i.id, posted desc`;
  return (rows as (Item & { posted: string })[])
    .sort((a, b) => new Date(b.posted).getTime() - new Date(a.posted).getTime())
    .slice(0, limit);
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  await connection();
  const db = sql();
  const rows = await db`
    select * from posts
    where slug = ${slug}
      and status = 'published'
      and (publish_at is null or publish_at <= now())
    limit 1`;
  return (rows[0] as Post | undefined) ?? null;
}

export async function getPostItems(postId: number): Promise<Item[]> {
  await connection();
  const db = sql();
  const rows = await db`
    select i.id, i.name, i.amazon_url, i.why_it_works, i.price_range, i.image_url
    from post_items pi
    join items i on i.id = pi.item_id
    where pi.post_id = ${postId}
      and i.status = 'published'
      and (i.publish_at is null or i.publish_at <= now())
    order by pi.position`;
  return rows as Item[];
}

// "Nov 17, 2026"
export function formatDate(value: string | Date): string {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// About 200 words a minute, never less than 1
export function readMinutes(body: string): number {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

