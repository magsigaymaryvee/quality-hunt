// app/admin/preview/posts/[id]/page.tsx  →  yoursite/admin/preview/posts/7
// See a post exactly as readers will, before it goes live (drafts and scheduled posts too).
// Admin only. It sits outside the admin panel on purpose, so it has the real site's header and footer.
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import PostArticle from "@/components/PostArticle";
import LivePostArticle from "@/components/admin/LivePostArticle";
import { SITE_URL } from "@/lib/site";
import EyeIcon from "@/components/admin/EyeIcon";
import { requireAdmin } from "@/lib/auth";
import { getAdminPost, postStatusLabel } from "@/lib/admin-posts";
import { getPostItems, getRelatedPosts, type Post } from "@/lib/posts";
import { getProductForPost, getPublishedProducts, getSpotlightProduct } from "@/lib/products";

export const metadata: Metadata = {
  title: "Preview",
  robots: { index: false, follow: false }, // never in Google
};

type Props = { params: Promise<{ id: string }> };

export default function PreviewPostPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-4xl px-4 py-10">Loading preview…</p>}>
      <Preview params={params} />
    </Suspense>
  );
}

async function Preview({ params }: Props) {
  await requireAdmin(); // not signed in → sent to Sign in
  const { id } = await params;
  const post = await getAdminPost(Number(id) || 0);
  if (!post) notFound();

  const asPost: Post = post; // same fields the real page uses
  const [items, related, product, products, siteProduct] = await Promise.all([
    getPostItems(post.id), getRelatedPosts(asPost), getProductForPost(post.product_id), getPublishedProducts(), getSpotlightProduct()]);
  const status = postStatusLabel(post);
  const hiddenFinds = post.item_ids.length - items.length;

  return (
    <>
      <div role="status" className="sticky top-0 z-40 bg-mustard text-ink">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-sm md:px-6">
          <b className="inline-flex items-center gap-2"><EyeIcon /> Preview · {status === "Live" ? "this post is live" : `${status}: only you can see this page`}</b>
          <span>Updates live as you type in the editor. Save there to keep your changes.</span>
          {hiddenFinds > 0 && (
            <span>{hiddenFinds} find{hiddenFinds === 1 ? " is" : "s are"} still a draft, so {hiddenFinds === 1 ? "it's" : "they're"} hidden here too.</span>
          )}
          <Link href={`/admin/posts/${post.id}`} className="ml-auto font-semibold underline underline-offset-4">← Back to editing</Link>
        </div>
      </div>
      <LivePostArticle post={asPost} items={items} related={related} siteUrl={SITE_URL} product={product} products={products} siteProduct={siteProduct}>
        <PostArticle post={asPost} items={items} related={related} siteUrl={SITE_URL} product={product} />
      </LivePostArticle>
    </>
  );
}
