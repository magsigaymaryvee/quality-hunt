// lib/village-desk.ts
// The backup Quality Hunt Village (admin only): villagers' status, the Mayor's Desk, diaries.
// Lives in the website's own database, so it keeps working without Claude Pro. Server only.
import { sql } from "@/lib/db";

export const VILLAGERS: { id: string; name: string; role: string }[] = [
  { id: "sage", name: "Sage", role: "Webmaster · checks the website every morning" },
  { id: "fern", name: "Fern", role: "Seasonal Planner · plans next month's articles" },
  { id: "wren", name: "Wren", role: "Trend & Keyword Finder" },
  { id: "juno", name: "Juno", role: "Audience Researcher" },
  { id: "sunny", name: "Sunny", role: "Launch Planner" },
  { id: "marge", name: "Marge", role: "Monday Manager" },
  { id: "bram", name: "Bram", role: "Weekly Analyst" },
  { id: "maple", name: "Maple", role: "Etsy Listing Writer" },
  { id: "clove", name: "Clove", role: "Gumroad Copywriter" },
  { id: "pip", name: "Pip", role: "Pinterest Pin Maker" },
  { id: "quill", name: "Quill", role: "Caption Writer" },
  { id: "indie", name: "Indie", role: "Video Script Writer" },
  { id: "ivy", name: "Ivy", role: "Graphic Designer" },
  { id: "otis", name: "Otis", role: "Reply Drafter" },
  { id: "rook", name: "Rook", role: "Reddit Scout" },
  { id: "hazel", name: "Hazel", role: "Content Reviewer" },
];
// Who still works for free in the backup village (no Claude needed). The rest wait for you.
export const WORKING_IN_BACKUP = new Set(["sage", "fern"]);

export type VillageAgent = {
  id: string; status: string; last: string; last_at: string | Date | null;
  now_doing: string; next: string; next_at: string | Date | null;
};
export type VillageApproval = {
  id: string; agent: string; kind: string; title: string; summary: string; body: string; details: string;
  editable: boolean; edited_body: string | null; status: string; result: string;
  created_at: string | Date; decided_at: string | Date | null; done_at: string | Date | null;
};
export type DiaryEntry = { id: number; agent: string; at: string | Date; text: string };

export async function villageAgents(): Promise<Map<string, VillageAgent>> {
  const rows = (await sql()`select * from village_agents`) as VillageAgent[];
  return new Map(rows.map((r) => [r.id, r]));
}

export async function deskApprovals(): Promise<{ waiting: VillageApproval[]; recent: VillageApproval[] }> {
  const db = sql();
  const waiting = (await db`select * from village_approvals where status = 'pending' order by created_at`) as VillageApproval[];
  const recent = (await db`select * from village_approvals where status <> 'pending'
    order by coalesce(done_at, decided_at, created_at) desc limit 12`) as VillageApproval[];
  return { waiting, recent };
}

export async function recentDiary(limit = 20): Promise<DiaryEntry[]> {
  return (await sql()`select * from village_diary order by at desc limit ${limit}`) as DiaryEntry[];
}

export type ChatLine = { id: number; agent: string; role: "you" | "villager"; text: string; at: string | Date };

// The latest messages with every villager (admin only)
export async function recentChats(limit = 400): Promise<ChatLine[]> {
  const rows = (await sql()`select * from village_chat order by at desc, id desc limit ${limit}`) as ChatLine[];
  return rows.reverse();
}
