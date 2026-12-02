// scripts/sage/actions.mjs
// The ONLY website changes Sage can make, shared by both Sages:
//   - Claude Sage (scheduled task) → scripts/sage/apply.mjs and check.mjs
//   - free backup Sage (no Claude)  → scripts/village/daily.mjs
// Every input is checked here, in code, so neither Sage can do anything else.
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const envText = readFileSync(new URL("../../.env.local", import.meta.url), "utf8");
export const env = (k) => envText.match(new RegExp(`^${k}=["']?([^"'\\r\\n]+)`, "m"))?.[1];
export const sql = neon(env("DATABASE_URL"));

const AMAZON = /^https:\/\/(www\.)?(amazon\.(com|co\.uk|ca|com\.au|de|fr|it|es|co\.jp|in|sg|ae|nl|se|pl|com\.mx|com\.br)|amzn\.to|amzn\.eu|amzn\.asia|a\.co|link\.amazon)\/[^\s"'<>]+$/i;

// { "4": "https://amzn.to/abc" } → updates those finds' shop links (real Amazon links only)
export async function applyLinks(map) {
  const done = [], refused = [];
  for (const [id, url] of Object.entries(map)) {
    const n = Number(id);
    if (!Number.isInteger(n) || !AMAZON.test(String(url)) || /amzn\.to\/test/i.test(url)) { refused.push({ id, url }); continue; }
    const r = await sql`update items set amazon_url = ${url} where id = ${n} returning id, name`;
    if (r.length) done.push({ id: n, name: r[0].name }); else refused.push({ id, url, reason: "no such item" });
  }
  return { done, refused };
}

// Draft → published
export async function publishPost(id) {
  const n = Number(id);
  if (!Number.isInteger(n)) throw new Error("post id must be a number");
  return sql`update posts set status = 'published', updated_at = now() where id = ${n} and status = 'draft' returning id, slug, title`;
}

// Approved article ideas → the admin's "This month" plan.
// lines: "category | YYYY-MM-DD or empty | title | notes"
export async function planArticles(month, lines) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month ?? "")) throw new Error("month must look like 2027-01");
  lines = lines.map((l) => l.trim()).filter(Boolean);
  if (lines.length > 12) throw new Error("too many lines (12 at most)");
  const existing = await sql`select lower(title) as t from content_plan where month = ${month + "-01"}::date`;
  const taken = new Set(existing.map((r) => r.t));
  const done = [], refused = [];
  for (const line of lines) {
    const [category = "", date = "", title = "", ...rest] = line.split("|").map((s) => s.trim());
    const notes = rest.join(" | ").slice(0, 2000);
    const cat = category.toLowerCase();
    let reason = "";
    if (!["style", "home", "money"].includes(cat)) reason = "category must be style, home or money";
    else if (title.length < 3 || title.length > 140) reason = "title must be 3–140 characters";
    else if (date && !(/^\d{4}-\d{2}-\d{2}$/.test(date) && date.startsWith(month) && !Number.isNaN(Date.parse(date)))) reason = `date must be a day in ${month}`;
    else if (taken.has(title.toLowerCase())) reason = "already in the plan";
    if (reason) { refused.push({ line: line.slice(0, 80), reason }); continue; }
    await sql`insert into content_plan (month, title, category, due_date, notes)
      values (${month + "-01"}::date, ${title}, ${cat}, ${date || null}, ${notes})`;
    taken.add(title.toLowerCase());
    done.push(title);
  }
  return { done, refused };
}

// Manila calendar month, e.g. "2026-12", and the month after it
export function manilaMonths(d = new Date()) {
  const m = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric", month: "2-digit" }).format(d).slice(0, 7);
  const [y, mo] = m.split("-").map(Number);
  return { thisMonth: m, nextMonth: `${mo === 12 ? y + 1 : y}-${String(mo === 12 ? 1 : mo + 1).padStart(2, "0")}` };
}

// The read-only website check (what check.mjs prints)
export async function runCheck() {
  const posts = await sql`select p.id, p.slug, p.title, p.status, p.publish_at, p.image_url,
    length(coalesce(p.body,'')) as body_chars,
    (select count(*)::int from post_items pi where pi.post_id = p.id) as finds
    from posts p order by p.id`;
  const items = await sql`select id, name, status, amazon_url, image_url from items order by id`;
  const messages = await sql`select count(*)::int as n from messages`;
  const { thisMonth, nextMonth } = manilaMonths();
  const plan = await sql`select to_char(month, 'YYYY-MM') as month, title, status, due_date from content_plan
    where month in (${thisMonth + "-01"}::date, ${nextMonth + "-01"}::date) order by month, due_date nulls last, id`;
  const planFor = (key) => {
    const rows = plan.filter((p) => p.month === key);
    return { month: key, planned: rows.length, done: rows.filter((p) => p.status === "done").length,
      notDone: rows.filter((p) => p.status !== "done").map((p) => ({ title: p.title, status: p.status })) };
  };

  const isTestLink = (u) => !u || /amzn\.to\/test/i.test(u) || !/^https:\/\/(www\.)?(amazon\.[a-z.]+|amzn\.to|amzn\.eu|amzn\.asia|a\.co|link\.amazon)\//i.test(u);
  const now = new Date();
  const live = posts.filter((p) => p.status === "published" && (!p.publish_at || new Date(p.publish_at) <= now));

  const out = {
    checkedAt: now.toISOString(),
    posts: { live: live.length, drafts: posts.filter((p) => p.status === "draft").length, scheduled: posts.filter((p) => p.status === "published" && p.publish_at && new Date(p.publish_at) > now).length },
    postsWithoutPicture: posts.filter((p) => !p.image_url).map((p) => ({ id: p.id, title: p.title, status: p.status })),
    livePostsWithoutFinds: live.filter((p) => p.finds === 0).map((p) => ({ id: p.id, title: p.title })),
    draftsLookingReady: posts.filter((p) => p.status === "draft" && p.body_chars >= 600).map((p) => ({ id: p.id, title: p.title, body_chars: p.body_chars })),
    itemsWithTestLinks: items.filter((i) => isTestLink(i.amazon_url)).map((i) => ({ id: i.id, name: i.name, amazon_url: i.amazon_url })),
    itemsWithoutPicture: items.filter((i) => !i.image_url).map((i) => ({ id: i.id, name: i.name })),
    contactMessagesTotal: messages[0].n,
    articlePlan: { thisMonth: planFor(thisMonth), nextMonth: planFor(nextMonth) },
    siteUrl: env("SITE_URL") ?? null,
  };

  // If the site has a public address, make sure the main pages answer.
  if (out.siteUrl) {
    const pages = ["/", "/blog", ...live.map((p) => `/blog/${p.slug}`)];
    out.pages = [];
    for (const path of pages) {
      try {
        const r = await fetch(new URL(path, out.siteUrl), { redirect: "follow" });
        out.pages.push({ path, status: r.status });
      } catch {
        out.pages.push({ path, status: "unreachable" });
      }
    }
  }
  return out;
}
