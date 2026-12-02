// lib/social-captions.ts
// Ready-to-paste captions for each platform, filled in from the article. Plain templates, no AI.
import { CATEGORY_LABELS, type Category } from "@/lib/categories";

const HASHTAGS: Record<Category, string[]> = {
  style: ["#outfitideas", "#styleinspo", "#fashionfinds", "#amazonfashion", "#capsulewardrobe"],
  home: ["#homeorganization", "#homehacks", "#cleaningtips", "#amazonhome", "#organizedhome"],
  money: ["#budgeting", "#moneytips", "#printableplanner", "#savingmoney", "#budgetplanner"],
};

export type Caption = { key: string; label: string; text: string; note: string };

export function makeCaptions(post: { title: string; summary: string; category: Category; slug: string }, siteUrl: string): Caption[] {
  const url = `${siteUrl}/blog/${post.slug}`;
  const tags = [...HASHTAGS[post.category], "#qualityhunt"];
  const label = CATEGORY_LABELS[post.category];

  return [
    {
      key: "pinterest",
      label: "Pinterest",
      note: "Title goes in the pin title box; paste this in the description. Add the post link as the destination.",
      text: `${post.title}\n\n${post.summary} Every find checked before we recommend it. Tap through for the full ${label.toLowerCase()} guide.\n\n${tags.slice(0, 5).join(" ")}`,
    },
    {
      key: "instagram",
      label: "Instagram & Facebook",
      note: "Links in captions aren't clickable on Instagram, so it points to your bio.",
      text: `${post.title} ✨\n\n${post.summary}\n\n✓ Checked before we recommend it\n👉 Full post: link in bio\n\n${tags.join(" ")}`,
    },
    {
      key: "tiktok",
      label: "TikTok / Reels / Shorts",
      note: "Short on purpose: video captions get cut off. Add music in the app before posting.",
      text: `${post.title} 👀 Full post at the link in bio ✓\n\n${tags.slice(0, 4).join(" ")}`,
    },
    {
      key: "link",
      label: "Post link",
      note: "For your bio, Pinterest destination, or Facebook post.",
      text: url,
    },
  ];
}
