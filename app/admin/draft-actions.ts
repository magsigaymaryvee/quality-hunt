"use server";

import { requireAdmin } from "@/lib/auth";
import { writeDraft, type Draft } from "@/lib/draft-agent";
import { checkCopying, type CopyReport } from "@/lib/copy-check";
import { hasGeminiKey } from "@/lib/gemini";

// "✨ Draft it with sources" in the post form. Never saves or publishes anything by itself.
export async function draftPost(input: { title: string; category: string; summary: string; extra: string }):
  Promise<{ draft?: Draft; error?: string }> {
  await requireAdmin();
  if (!hasGeminiKey()) return { error: "The draft agent needs a free Gemini key first. See scripts/village/README.md, step 1." };
  const title = String(input.title ?? "").trim().slice(0, 140);
  if (title.length < 5) return { error: "Write the post's title first, so the agent knows what to research." };
  const category = ["style", "home", "money"].includes(input.category) ? input.category : "style";
  try {
    const draft = await writeDraft({
      title, category,
      summary: String(input.summary ?? "").slice(0, 400),
      extra: String(input.extra ?? "").slice(0, 2000),
    });
    return { draft };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Something went wrong. Try again." };
  }
}

// "Check for copying" in the post form
export async function checkPostCopying(body: string, sources: string): Promise<CopyReport> {
  await requireAdmin();
  return checkCopying(String(body ?? "").slice(0, 100000), String(sources ?? "").slice(0, 5000));
}
