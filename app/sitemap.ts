// app/sitemap.ts  →  yoursite/sitemap.xml
// A list of every public page, so Google finds new posts fast.
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { STUDIO_OPEN } from "@/lib/features";
import { getPublishedPosts } from "@/lib/posts";

const pages = ["/", "/blog", "/shop", "/village", "/about", "/contact", "/privacy", "/disclosure"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fixed = STUDIO_OPEN ? [...pages, "/style-studio"] : pages;

  // If the database is down, still send the fixed pages
  const posts = await getPublishedPosts(undefined, 1000).catch(() => []);

  return [
    ...fixed.map((path) => ({ url: `${SITE_URL}${path === "/" ? "" : path}` })),
    ...posts.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: new Date(post.updated_at),
    })),
  ];
}
