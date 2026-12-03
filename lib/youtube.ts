// lib/youtube.ts
// Recognises a YouTube link pasted on its own line in a post, so it can be shown as a video player.
// Accepts youtube.com/watch?v=…, youtu.be/…, youtube.com/shorts/… (with or without "www." / "m.").

export type YouTubeVideo = { id: string; short: boolean };

const ID = /^[A-Za-z0-9_-]{11}$/;

export function youtubeVideo(text: string): YouTubeVideo | null {
  let url: URL;
  try {
    url = new URL(text.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.replace(/^(www|m)\./, "");
  let id = "";
  let short = false;
  if (host === "youtu.be") {
    id = url.pathname.slice(1).split("/")[0];
  } else if (host === "youtube.com") {
    if (url.pathname === "/watch") id = url.searchParams.get("v") ?? "";
    else if (url.pathname.startsWith("/shorts/")) { id = url.pathname.split("/")[2] ?? ""; short = true; }
    else if (url.pathname.startsWith("/embed/")) id = url.pathname.split("/")[2] ?? "";
  }
  return ID.test(id) ? { id, short } : null;
}
