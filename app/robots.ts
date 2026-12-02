// app/robots.ts  →  yoursite/robots.txt
// Tells Google what to read and what to skip.
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { STUDIO_OPEN } from "@/lib/features";

export default function robots(): MetadataRoute.Robots {
  const skip = ["/admin", "/api"];
  if (!STUDIO_OPEN) skip.push("/style-studio"); // paused, keep it out of Google

  return {
    rules: { userAgent: "*", allow: "/", disallow: skip },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
