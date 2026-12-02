// app/api/admin/image-proxy/route.ts  →  yoursite/api/admin/image-proxy?url=https://…
// The Social kit draws pictures onto a canvas. Browsers block saving a canvas that contains
// pictures from other websites (like Amazon), so the admin fetches those pictures through here.
// Admin only, https only, real pictures only, and never from private/internal addresses.
import { getCurrentAdmin } from "@/lib/auth";

const MAX_BYTES = 8_000_000; // 8 MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]; // no SVG: it can hold code

// Refuse addresses that point inside a network instead of at a public website
function isPrivateHost(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, "");
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return true;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) return true; // any raw IPv4 address
  if (h.includes(":")) return true; // any raw IPv6 address
  return false;
}

export async function GET(request: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) return new Response("Sign in first.", { status: 401 });

  const raw = new URL(request.url).searchParams.get("url") ?? "";
  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return new Response("Bad link.", { status: 400 });
  }
  if (target.protocol !== "https:" || isPrivateHost(target.hostname)) {
    return new Response("Only public https:// pictures are allowed.", { status: 400 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(target.toString(), { redirect: "follow", headers: { Accept: "image/*" } });
  } catch {
    return new Response("Couldn't reach that picture.", { status: 502 });
  }
  // After redirects, check the final address again
  const finalUrl = new URL(upstream.url || target.toString());
  if (finalUrl.protocol !== "https:" || isPrivateHost(finalUrl.hostname)) {
    return new Response("Only public https:// pictures are allowed.", { status: 400 });
  }
  if (!upstream.ok) return new Response("That picture didn't load.", { status: 502 });

  const type = (upstream.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (!ALLOWED_TYPES.includes(type)) return new Response("That link isn't a picture.", { status: 415 });

  const body = await upstream.arrayBuffer();
  if (body.byteLength > MAX_BYTES) return new Response("That picture is too big (over 8 MB).", { status: 413 });

  return new Response(body, {
    headers: {
      "Content-Type": type,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=600",
    },
  });
}
