// src/app/blog/[slug]/page.tsx  →  yoursite/blog/any-post-slug
//
// Writing tip: in the post body, a blank line starts a new paragraph.
// Start a paragraph with "## " to make it a subheading — it also shows up in "In this post".
// The post's look lives in components/PostArticle.tsx (shared with the admin preview).
import { Suspense } from "react";
import { notFound } from "next/navigation";
import PostArticle from "@/components/PostArticle";
import { SITE_URL } from "@/lib/site";
import { getPostBySlug, getPostItems, getRelatedPosts } from "@/lib/posts";
import { getProductForPost } from "@/lib/products";

type Props = { params: Promise<{ slug: string }> };

export default function PostPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-4xl px-4 py-10">Loading…</p>}>
      <PostContent params={params} />
    </Suspense>
  );
}

async function PostContent({ params }: Props) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound(); // missing, draft or not yet scheduled → 404

  const [items, related, product] = await Promise.all([getPostItems(post.id), getRelatedPosts(post), getProductForPost(post.product_id)]);
  return <PostArticle post={post} items={items} related={related} siteUrl={SITE_URL} product={product} />;
}
