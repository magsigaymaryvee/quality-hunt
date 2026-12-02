// lib/links.ts
// Checks for picture and link addresses. NO database code, so the browser can use it too.

// A picture address must be a full https:// link. Empty is fine (no picture).
export function checkImageUrl(value: string): string | null {
  if (!value) return null;
  if (/^\/api\/images\/\d+$/.test(value)) return null; // a photo uploaded from the admin
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return "That isn't a full link. It should start with https://";
  }
  if (url.protocol !== "https:") return "The picture link must start with https://";
  return null;
}

// Links inside a post may go to another page on this site ("/blog/...") or a full https:// address.
export function isSafeHref(href: string): boolean {
  if (href.startsWith("/") && !href.startsWith("//")) return true;
  try {
    return new URL(href).protocol === "https:";
  } catch {
    return false;
  }
}
