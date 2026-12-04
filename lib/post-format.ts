// lib/post-format.ts
// Small helpers for showing a post. NO database code, so the browser can use them too
// (the admin Preview page redraws the post live while you type).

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
