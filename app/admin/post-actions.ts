"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { makeSlug } from "@/lib/admin-posts";
import { checkImageUrl } from "@/lib/links";
import { saveUploadedImage } from "@/lib/uploads";
import { HANDS_ON_MARK, PUBLISH_CHECKS, checkSources, parseSources } from "@/lib/sources";
import { checkCopying } from "@/lib/copy-check";
import { checkProductLink } from "@/lib/product-types";
import { ProductFieldsSchema, boxField, readBoxRows, type BoxRow } from "@/lib/product-schema";
import { removeUnusedImages } from "@/lib/uploads";

export type PostFormState = {
  errors: Record<string, string>;
  message: string;
  values?: Record<string, string>;
  itemIds?: number[];
  checks?: string[]; // checklist boxes you had ticked
  boxes?: BoxRow[]; // the post's links, as you left them
  planId?: number | null;
  attempt?: number;
};

const PostSchema = z.object({
  title: z.string().trim().min(5, "Give the post a title (5+ characters).").max(100, "Keep the title under 100 characters."),
  slug: z.string().trim().max(80, "Keep the link name under 80 characters."),
  category: z.enum(["style", "home", "money"], "Pick a category."),
  summary: z.string().trim().min(20, "Write a 1–2 sentence summary (20+ characters).").max(200, "Keep the summary under 200 characters."),
  body: z.string().trim().min(50, "The post needs a bit more text (50+ characters)."),
  status: z.enum(["draft", "published"]),
  publish_at: z.string().trim(),
  image_url: z.string().trim().max(1000, "That picture link is too long."),
  sources: z.string().trim().max(5000, "That's a lot of sources. Keep the list under 5,000 characters."),
});

const FIELDS = ["title", "slug", "category", "summary", "body", "status", "publish_at", "image_url", "sources"];

export async function savePost(prev: PostFormState, formData: FormData): Promise<PostFormState> {
  await requireAdmin(); // only you

  const raw = Object.fromEntries(FIELDS.map((key) => [key, String(formData.get(key) ?? "")]));
  const itemIds = formData.getAll("item_ids").map(Number).filter((n) => Number.isInteger(n) && n > 0);

  // An uploaded cover photo is saved straight away and replaces any pasted link,
  // so it isn't lost if another field needs fixing.
  let uploadError = "";
  const upload = String(formData.get("image_url_upload") ?? "");
  if (upload) {
    const saved = await saveUploadedImage(upload);
    if ("error" in saved) uploadError = saved.error;
    else raw.image_url = saved.url;
  }

  const parsed = PostSchema.safeParse(raw);
  const errors: Record<string, string> = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
  }

  // Empty link name → make one from the title
  const slug = makeSlug(raw.slug || raw.title);
  if (!slug && !errors.title) errors.slug = "Add a link name with letters or numbers.";

  if (uploadError) errors.image_url = uploadError;
  const imageError = checkImageUrl(raw.image_url.trim());
  if (imageError && !errors.image_url) errors.image_url = imageError;

  // Facts need sources. A draft can be saved half-done, but publishing needs:
  // a source list that matches the [numbers] in the text, and every checklist box ticked.
  const checks = formData.getAll("check").map(String);
  if (raw.status === "published") {
    const problems = checkSources(raw.body, raw.sources);
    if (problems.length > 0) errors.sources = problems.join(" ");
    // The draft agent's "ADD YOUR OWN:" line must be replaced with your real experience (or removed)
    if (raw.body.includes(HANDS_ON_MARK)) {
      errors.body = `Replace the "${HANDS_ON_MARK}" line with what you really noticed, or delete it.`;
    }
    // Copy check: 8+ words in a row shared with a source page must be rewritten in your own words
    if (problems.length === 0) {
      const copy = await checkCopying(raw.body, raw.sources);
      if (copy.matches.length > 0) {
        errors.body = `These words match a source too closely. Rewrite them in your own words: ${copy.matches
          .slice(0, 4).map((m) => `"${m.phrase}" [${m.source}]`).join("; ")}`;
      }
    }
    if (PUBLISH_CHECKS.some((_, i) => !checks.includes(String(i)))) {
      errors.checks = "Tick every box in the checklist before publishing (or save it as a draft for now).";
    }
  } else {
    const { errors: lineErrors } = parseSources(raw.sources);
    if (lineErrors.length > 0) errors.sources = lineErrors.join(" ");
  }

  let publishAt: string | null = null;
  if (raw.publish_at) {
    const date = new Date(raw.publish_at);
    if (Number.isNaN(date.getTime())) errors.publish_at = "That date doesn't look right.";
    else publishAt = date.toISOString();
  }

  // The post's links for its yellow box (lib/product-schema.ts). A photo uploaded for one is saved straight away.
  const boxes = readBoxRows((k) => String(formData.get(k) ?? ""));
  for (const [i, row] of boxes.entries()) {
    if (row.kind !== "new" || !row.image_url.startsWith("data:")) continue;
    const saved = await saveUploadedImage(row.image_url);
    if ("error" in saved) { errors[boxField(i, "image_url")] = saved.error; row.image_url = ""; }
    else row.image_url = saved.url;
  }
  const boxData = boxes.map((row, i) => {
    if (row.kind === "pick") {
      if (!Number(row.product_id)) errors[boxField(i, "product_id")] = "Pick one, or remove this link.";
      return null;
    }
    const checked = ProductFieldsSchema.safeParse(row);
    if (!checked.success) for (const issue of checked.error.issues) errors[boxField(i, String(issue.path[0]))] ??= issue.message;
    const linkError = checkProductLink(row.shop, row.url.trim());
    if (linkError) errors[boxField(i, "url")] ??= linkError;
    if (row.shop === "other" && !row.store_name.trim()) errors[boxField(i, "store_name")] ??= "Write the shop's name.";
    const imageError = checkImageUrl(row.image_url.trim());
    if (imageError) errors[boxField(i, "image_url")] ??= imageError;
    return checked.success ? checked.data : null;
  });

  const id = Number(formData.get("id")) || null; // empty = a new post
  const planId = Number(formData.get("plan_id")) || null; // started from "This month" → linked to that plan entry
  const db = sql();

  // Two posts can't share a link name
  if (slug) {
    const taken = await db`select id from posts where slug = ${slug} and id <> ${id ?? 0} limit 1`;
    if (taken.length > 0) errors.slug = "Another post already uses this link name. Change it a little.";
  }

  for (const [i, row] of boxes.entries()) {
    if (row.kind !== "pick" || !Number(row.product_id)) continue;
    const found = await db`select id from shop_products where id = ${Number(row.product_id)} and not post_only`.catch(() => []);
    if (found.length === 0) errors[boxField(i, "product_id")] = "That one is gone from Products & links. Pick another.";
  }

  if (!parsed.success || Object.keys(errors).length > 0) {
    return { errors, message: "Please fix the marked fields.", values: raw, itemIds, checks, boxes, planId, attempt: (prev.attempt ?? 0) + 1 };
  }

  const post = parsed.data;
  let postId = id;
  if (postId) {
    await db`
      update posts set title = ${post.title}, slug = ${slug}, category = ${post.category},
        summary = ${post.summary}, body = ${post.body}, status = ${post.status},
        publish_at = ${publishAt}, image_url = ${post.image_url || null}, sources = ${post.sources}, updated_at = now()
      where id = ${postId}`;
  } else {
    const rows = await db`
      insert into posts (title, slug, category, summary, body, status, publish_at, image_url, sources)
      values (${post.title}, ${slug}, ${post.category}, ${post.summary}, ${post.body}, ${post.status}, ${publishAt}, ${post.image_url || null}, ${post.sources})
      returning id`;
    postId = rows[0].id as number;
  }

  // Keep "This month" up to date: link the plan entry, and tick it off once the post is published
  if (planId) {
    await db`update content_plan set post_id = ${postId},
      status = case when status = 'idea' then 'writing' else status end where id = ${planId}`;
  }
  if (post.status === "published") await db`update content_plan set status = 'done' where post_id = ${postId}`;

  // The finds: clear the old list, then save the ticked ones in order
  await db`delete from post_items where post_id = ${postId}`;
  for (const [position, itemId] of itemIds.entries()) {
    await db`insert into post_items (post_id, item_id, position) values (${postId}, ${itemId}, ${position})`;
  }

  // The links: links made in this post are kept (updated) or added; the list is saved in your order;
  // links made here that you removed are deleted.
  const ownRows = await db`
    select sp.id from post_products pp join shop_products sp on sp.id = pp.product_id
    where pp.post_id = ${postId} and sp.post_only`;
  const own = new Set(ownRows.map((r) => r.id as number));
  const order: number[] = [];
  for (const [i, row] of boxes.entries()) {
    if (row.kind === "pick") { order.push(Number(row.product_id)); continue; }
    const d = boxData[i]!;
    const store = d.shop === "other" ? d.store_name : null;
    const keepId = Number(row.id);
    if (keepId && own.has(keepId)) {
      await db`
        update shop_products set name = ${d.name}, blurb = ${d.blurb}, price = ${d.price}, shop = ${d.shop}, store_name = ${store},
          url = ${d.url}, image_url = ${d.image_url || null}, label = ${d.label || null}, button = ${d.button || null}
        where id = ${keepId} and post_only`;
      own.delete(keepId);
      order.push(keepId);
    } else {
      const made = await db`
        insert into shop_products (name, blurb, price, shop, store_name, url, image_url, label, button, status, post_only)
        values (${d.name}, ${d.blurb}, ${d.price}, ${d.shop}, ${store}, ${d.url}, ${d.image_url || null}, ${d.label || null},
                ${d.button || null}, 'published', true)
        returning id`;
      order.push(made[0].id as number);
    }
  }
  await db`delete from post_products where post_id = ${postId}`;
  for (const [position, productId] of [...new Set(order)].entries()) {
    await db`insert into post_products (post_id, product_id, position) values (${postId}, ${productId}, ${position})`;
  }
  if (own.size > 0) {
    await db`delete from shop_products where post_only and id = any(${[...own]})`;
    await removeUnusedImages();
  }

  redirect(`/admin/posts/${postId}?saved=1`);
}
