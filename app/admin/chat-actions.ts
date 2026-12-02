"use server";
// Chat with a villager in the backup Quality Hunt Village. Admin only.
// Answers come from Google Gemini's free tier, so only village/blog talk goes to it, never private details.

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { chat, hasGeminiKey } from "@/lib/gemini";
import { listPlan, monthKey } from "@/lib/plan";
import { VILLAGERS, WORKING_IN_BACKUP } from "@/lib/village-desk";

const DAILY_LIMIT = 80; // keeps you well inside Gemini's free daily allowance
const MAX_LEN = 1500;

export type ChatResult = { ok: true; reply: string } | { ok: false; message: string };

const day = (v: string | Date | null) =>
  v ? new Date(v).toLocaleDateString("en-US", { timeZone: "Asia/Manila", month: "short", day: "numeric" }) : "";

export async function sendChat(agent: string, message: string): Promise<ChatResult> {
  await requireAdmin();
  const villager = VILLAGERS.find((v) => v.id === agent);
  const text = message.trim().slice(0, MAX_LEN);
  if (!villager) return { ok: false, message: "That villager doesn't live here." };
  if (!text) return { ok: false, message: "Type a message first." };
  if (!hasGeminiKey()) {
    return { ok: false, message: "Chat needs your free Gemini key first (scripts/village/README.md, step 1)." };
  }

  const db = sql();
  const [{ n }] = await db`select count(*)::int as n from village_chat where role = 'you' and at > now() - interval '1 day'`;
  if (n >= DAILY_LIMIT) return { ok: false, message: `That's ${DAILY_LIMIT} messages today. The villagers rest until tomorrow.` };

  const [me] = await db`select * from village_agents where id = ${agent}`;
  const others = await db`select id, last from village_agents where id <> ${agent} and last <> ''`;
  const diary = await db`select at, text from village_diary where agent = ${agent} order by at desc limit 8`;
  const desk = await db`select title, status from village_approvals where agent = ${agent} order by created_at desc limit 5`;
  const plan = await listPlan(monthKey());
  const history = await db`select role, text from village_chat where agent = ${agent} order by at desc, id desc limit 16`;

  const system = [
    `You are ${villager.name}, a friendly villager in the Quality Hunt Village. Your job: ${villager.role}.`,
    "The Quality Hunt Village is a team of helpers for Quality Hunt, a small honest US blog and shop about style, home fixes and saving money",
    "(blog posts, Amazon finds, printable planners on Gumroad and Etsy, Pinterest pins). The person you're talking to is the Mayor: the owner.",
    "",
    "How to talk:",
    "- Short and warm, like a helpful coworker in a chat. Usually 2 to 6 sentences. Plain words. No headings.",
    "- Stay in your role. If something is another villager's job, say who to ask.",
    "- Only use facts from your notes below or what the Mayor tells you. If you don't know, say so. Never make up numbers, sales, visits or dates.",
    "- You can't do anything from this chat: no posting, publishing, sending or buying. Anything that changes the website goes through the Mayor's Desk.",
    WORKING_IN_BACKUP.has(agent)
      ? "- In this backup village you still do your job automatically (Sage: daily website check; Fern: next month's article plan on the first Saturday)."
      : "- In this backup village (no Claude), you can give advice and ideas, but your regular work doesn't run by itself. The Mayor does it by hand.",
    "- Never ask for passwords, bank details or other private information.",
    "",
    "Your notes:",
    me ? `Status: ${me.status}. Last thing you did: ${me.last || "nothing yet"} (${day(me.last_at)}). Next: ${me.next || "nothing planned"} ${day(me.next_at)}.` : "No notes yet.",
    diary.length ? `Your diary (newest first):\n${diary.map((d) => `- ${day(d.at)}: ${d.text}`).join("\n")}` : "",
    desk.length ? `Your recent items on the Mayor's Desk:\n${desk.map((d) => `- ${d.title} (${d.status})`).join("\n")}` : "",
    plan.length ? `This month's blog plan:\n${plan.map((p) => `- ${p.title} (${p.status})`).join("\n")}` : "",
    others.length ? `What the other villagers did last:\n${others.map((o) => `- ${o.id}: ${o.last}`).join("\n")}` : "",
    `Today is ${new Date().toLocaleDateString("en-US", { timeZone: "Asia/Manila", dateStyle: "full" })}.`,
  ].filter(Boolean).join("\n");

  const turns = [
    ...history.reverse().map((h) => ({ role: (h.role === "you" ? "user" : "model") as "user" | "model", text: String(h.text) })),
    { role: "user" as const, text },
  ];
  // Gemini wants the conversation to start with the Mayor
  while (turns.length && turns[0].role !== "user") turns.shift();

  let reply: string;
  try {
    reply = (await chat(system, turns)).slice(0, 4000);
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Something went wrong. Try again." };
  }
  await db`insert into village_chat (agent, role, text) values (${agent}, 'you', ${text})`;
  await db`insert into village_chat (agent, role, text) values (${agent}, 'villager', ${reply})`;
  revalidatePath("/admin/village");
  return { ok: true, reply };
}

export async function clearChat(agent: string): Promise<void> {
  await requireAdmin();
  if (!VILLAGERS.some((v) => v.id === agent)) return;
  await sql()`delete from village_chat where agent = ${agent}`;
  revalidatePath("/admin/village");
}
