// lib/site.ts
// The site's full web address. Google needs it in the sitemap.
// Set SITE_URL in .env.local and as a Cloudflare variable, like https://qualityhunt.com (no "/" at the end).
export const SITE_URL = (process.env.SITE_URL ?? "http://localhost:5173").replace(/\/$/, "");

// Your social profiles. Leave one as "" (empty) and it hides itself in the footer.
export const SOCIAL = {
  pinterest: "https://www.pinterest.com/qualityhunt2026/",
  tiktok: "", // TODO: paste your TikTok profile link
  facebook: "", // TODO: paste your Facebook page link
};
