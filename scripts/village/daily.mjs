// scripts/village/daily.mjs — the FREE backup Sage (no Claude needed).
// Does Sage's daily job against the website's own database (admin → Village):
//   1. carries out what you approved on the Mayor's Desk (only the 3 safe actions in scripts/sage/actions.mjs)
//   2. checks the website
//   3. brings new work to your desk (test links, drafts ready, Fern's article plan on the first Saturday)
//   4. writes the diary
// Run from the project folder:  node scripts/village/daily.mjs
// It does nothing unless .env.local has VILLAGE_BACKUP=on (so it never doubles up with the Claude village).
import { applyLinks, env, manilaMonths, planArticles, publishPost, runCheck, sql } from "../sage/actions.mjs";

const log = (...a) => console.log(new Date().toISOString(), ...a);
if ((process.env.VILLAGE_BACKUP ?? env("VILLAGE_BACKUP")) !== "on") {
  log("Backup village is switched off (VILLAGE_BACKUP=on is not in .env.local). Nothing to do.");
  process.exit(0);
}

const nowIso = () => new Date().toISOString();
const monthName = (ym) => new Date(`${ym}-15T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

async function setAgent(id, fields) {
  await sql`insert into village_agents (id) values (${id}) on conflict (id) do nothing`;
  await sql`update village_agents set
    status = coalesce(${fields.status ?? null}, status), last = coalesce(${fields.last ?? null}, last),
    last_at = coalesce(${fields.last_at ?? null}::timestamptz, last_at), now_doing = coalesce(${fields.now_doing ?? null}, now_doing),
    next = coalesce(${fields.next ?? null}, next), next_at = coalesce(${fields.next_at ?? null}::timestamptz, next_at),
    updated_at = now() where id = ${id}`;
}
const diary = (agent, text) => sql`insert into village_diary (agent, text) values (${agent}, ${text})`;
async function propose(a) {
  // only if this exact item was never on the desk before
  const r = await sql`insert into village_approvals (id, agent, kind, title, summary, body, details, editable)
    values (${a.id}, ${a.agent ?? "sage"}, 'website', ${a.title}, ${a.summary ?? ""}, ${a.body ?? ""}, ${a.details ?? ""}, ${a.editable ?? false})
    on conflict (id) do nothing returning id`;
  return r.length > 0;
}

// ---------- 1. Carry out approved work ----------
await setAgent("sage", { status: "working", now_doing: "Checking the website" });
const did = [];
const approved = await sql`select * from village_approvals where agent = 'sage' and status = 'approved' order by decided_at`;
for (const a of approved) {
  await sql`update village_approvals set status = 'running' where id = ${a.id}`;
  const text = a.edited_body ?? a.body;
  let status = "done", result = "";
  try {
    if (a.id.startsWith("sage-real-amazon-links")) {
      const map = {};
      for (const line of text.split(/\r?\n/)) {
        const m = line.match(/^#(\d+)\s.*?→\s*(\S+)\s*$/);
        if (m) map[m[1]] = m[2];
      }
      const r = await applyLinks(map);
      result = `Updated ${r.done.length} shop link${r.done.length === 1 ? "" : "s"}${r.refused.length ? `; skipped ${r.refused.length} that weren't real Amazon links` : ""}.`;
    } else if (/^sage-publish-post-\d+$/.test(a.id)) {
      const r = await publishPost(a.id.split("-").pop());
      result = r.length ? `“${r[0].title}” is live.` : "That post wasn't a draft any more, so nothing changed.";
    } else if (/^sage-article-plan-\d{6}$/.test(a.id)) {
      const ym = a.id.slice(-6);
      const r = await planArticles(`${ym.slice(0, 4)}-${ym.slice(4)}`, text.split(/\r?\n/).filter((l) => l.includes("|")));
      result = `Added ${r.done.length} article${r.done.length === 1 ? "" : "s"} to This month${r.refused.length ? `; skipped ${r.refused.length} (${r.refused.map((x) => x.reason).join("; ")})` : ""}.`;
    } else {
      status = "failed"; result = "Sage doesn't know how to do this yet.";
    }
  } catch (e) {
    status = "failed"; result = `Something went wrong: ${e.message}`.slice(0, 300);
  }
  await sql`update village_approvals set status = ${status}, result = ${result}, done_at = now() where id = ${a.id}`;
  did.push(result);
}

// ---------- 2. Check the website ----------
const c = await runCheck();
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date()); // 2026-12-05
const ymd = today.replaceAll("-", "");
const brokenPages = (c.pages ?? []).filter((p) => p.status !== 200);

// ---------- 3. New work for the Mayor's desk ----------
const newOnDesk = [];
if (c.itemsWithTestLinks.length > 0) {
  const open = await sql`select id from village_approvals where id like 'sage-real-amazon-links%' and status in ('pending','approved','running')`;
  if (open.length === 0 && await propose({
    id: `sage-real-amazon-links-${ymd}`, editable: true,
    title: `Real shop links for ${c.itemsWithTestLinks.length} find${c.itemsWithTestLinks.length === 1 ? "" : "s"}`,
    summary: "These finds still use test links. Paste each real Amazon link after the arrow.",
    body: c.itemsWithTestLinks.map((i) => `#${i.id} ${i.name} → `).join("\n"),
    details: "Approving = Sage puts the links you pasted on the website at the next daily check. Only real Amazon links are accepted.",
  })) newOnDesk.push("shop links");
}
for (const p of c.draftsLookingReady) {
  if (await propose({
    id: `sage-publish-post-${p.id}`, title: `Put “${p.title}” live on the website`,
    details: "Approving = Sage switches this post from draft to published at the next daily check. Remember: it needs its sources first.",
  })) newOnDesk.push(`publish “${p.title}”`);
}

// Fern's article plan: first Saturday of the month (or later that month), for NEXT month
const { nextMonth } = manilaMonths();
const [y, m, d] = today.split("-").map(Number);
const firstSaturday = 1 + ((6 - new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 7) % 7);
const planId = `sage-article-plan-${nextMonth.replace("-", "")}`;
const planExists = (await sql`select 1 from village_approvals where id = ${planId}`).length > 0;
let fernNote = "";
if (d >= firstSaturday && !planExists) {
  if (!env("GEMINI_API_KEY")) {
    fernNote = "Fern can't plan next month's articles yet: add a free Gemini key (scripts/village/README.md).";
  } else {
    try {
      const lines = await fernPlan(nextMonth, c.articlePlan.thisMonth.notDone);
      if (lines.length > 0 && await propose({
        id: planId, editable: true, title: `Fern's article plan for ${monthName(nextMonth)}`,
        summary: `${lines.length} blog article ideas for ${monthName(nextMonth).split(" ")[0]} from Fern`,
        body: lines.join("\n"),
        details: "Fern picked these from this season's searches and the village's notes. Approving = Sage adds them to This month on the website at the next daily check. Edit, add or delete lines first if you like (one per line: category | date | title | notes). Every fact still needs a real source before a post can be published.",
      })) {
        newOnDesk.push(`Fern's plan for ${monthName(nextMonth)}`);
        await setAgent("fern", { status: "needs_you", last: `Picked ${lines.length} articles for ${monthName(nextMonth)}`, last_at: nowIso() });
        await diary("fern", `Picked ${lines.length} blog articles for ${monthName(nextMonth)}. They're on the Mayor's desk.`);
      }
    } catch (e) {
      fernNote = `Fern couldn't plan next month's articles today: ${e.message}`.slice(0, 200);
    }
  }
}

// ---------- 4. Report ----------
const [prev] = await sql`select text from village_diary where agent = 'sage' order by at desc limit 1`;
const prevMessages = Number(prev?.text.match(/(\d+) contact messages in total/)?.[1] ?? c.contactMessagesTotal);
const newMessages = Math.max(0, c.contactMessagesTotal - prevMessages);
const waiting = (await sql`select count(*)::int as n from village_approvals where agent = 'sage' and status = 'pending'`)[0].n;
const pm = c.articlePlan.thisMonth;

const parts = [
  `${c.posts.live} posts live, ${c.posts.drafts} draft${c.posts.drafts === 1 ? "" : "s"}.`,
  did.length ? `Done: ${did.join(" ")}` : "",
  newOnDesk.length ? `New on your desk: ${newOnDesk.join(", ")}.` : "",
  pm.planned ? `This month's plan: ${pm.done} of ${pm.planned} articles published.` : "",
  c.postsWithoutPicture.length ? `${c.postsWithoutPicture.length} post${c.postsWithoutPicture.length === 1 ? " has" : "s have"} no cover picture.` : "",
  fernNote,
  `${c.contactMessagesTotal} contact messages in total.`,
].filter(Boolean);
await diary("sage", parts.join(" "));

const status = brokenPages.length ? "error" : waiting > 0 || newMessages > 0 ? "needs_you" : "idle";
const last = brokenPages.length ? `Page problem: ${brokenPages.map((p) => `${p.path} (${p.status})`).join(", ")}`
  : newMessages > 0 ? `${newMessages} new contact message${newMessages === 1 ? "" : "s"} in the website admin`
  : waiting > 0 ? `${waiting} thing${waiting === 1 ? "" : "s"} waiting on your desk`
  : "Website checked: all good";
const tomorrow = new Date(`${today}T08:30:00+08:00`); tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
await setAgent("sage", { status, last, last_at: nowIso(), now_doing: "", next: "Daily website check", next_at: tomorrow.toISOString() });
log("Done:", parts.join(" "));

// ---------- Fern's ideas (Gemini free tier + Google Search) ----------
async function fernPlan(month, unfinished) {
  const notes = await sql`select id, last, next from village_agents where id in ('fern','wren','juno','sunny')`;
  const prompt = [
    `Plan 3 to 5 blog articles for ${monthName(month)} for Quality Hunt, a small honest US blog about style, home fixes and saving money, with Amazon finds and printable planners.`,
    "Use Google Search to see what people will be searching for that month (seasons, holidays, money resets, sales).",
    notes.length ? `Notes from the village team (may be old):\n${notes.map((n) => `- ${n.id}: ${n.last} ${n.next ? `(next: ${n.next})` : ""}`).join("\n")}` : "",
    unfinished.length ? `Unfinished articles from this month you may carry over: ${unfinished.map((u) => u.title).join("; ")}` : "",
    "",
    "Answer with ONLY the article lines, nothing else, one per line, in exactly this format:",
    `category | ${month}-DD | title | notes`,
    "category is style, home or money. Spread the dates through the month. Titles: plain and helpful, no numbers or statistics, no '|'.",
    "notes: why this topic fits the month, then 'Facts to source:' and the facts the post will need a real source for. Never state a number as fact.",
  ].filter(Boolean).join("\n");

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${env("GEMINI_MODEL") || "gemini-3.5-flash-lite"}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": env("GEMINI_API_KEY") },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], tools: [{ google_search: {} }], generationConfig: { temperature: 0.7 } }),
    signal: AbortSignal.timeout(120000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(res.status === 429 ? "Gemini's free daily limit is used up" : `Gemini said no (${res.status})`);
  const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("");
  // keep only well-formed lines; actions.mjs checks them again when you approve
  return text.split(/\r?\n/)
    .map((l) => l.replace(/^[\s*\-•\d.)]+(?=(style|home|money)\b)/i, "").replace(/\*\*/g, "").trim())
    .filter((l) => /^(style|home|money)\s*\|\s*(\d{4}-\d{2}-\d{2})?\s*\|[^|]{3,140}\|/i.test(l))
    .slice(0, 6);
}
