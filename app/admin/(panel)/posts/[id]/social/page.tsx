// app/admin/(panel)/posts/[id]/social/page.tsx  →  yoursite/admin/posts/3/social
// The Social kit: pictures, a short video and captions made from this post. No AI.
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import AdminHeader from "@/components/admin/AdminHeader";
import SocialKit from "@/components/admin/SocialKit";
import { requireAdmin } from "@/lib/auth";
import { getAdminPost } from "@/lib/admin-posts";
import { sql } from "@/lib/db";
import { SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ id: string }> };

export default function SocialPage(props: Props) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Social {...props} />
    </Suspense>
  );
}

async function Social({ params }: Props) {
  await requireAdmin();
  const { id } = await params;
  const post = await getAdminPost(Number(id) || 0);
  if (!post) notFound();

  // This post's finds, in order (drafts included, since this is just for you)
  const items = (await sql()`
    select i.name, i.price_range, i.image_url
    from post_items pi join items i on i.id = pi.item_id
    where pi.post_id = ${post.id}
    order by pi.position`) as { name: string; price_range: string; image_url: string | null }[];

  return (
    <div className="grid gap-6">
      <AdminHeader eyebrow="Social kit" title={post.title} />
      <p className="text-sm">
        Made from this post&apos;s title, summary, cover picture and finds, in your brand colours. Change any of those on
        the <Link href={`/admin/posts/${post.id}`} className="font-semibold text-eucalyptus underline underline-offset-4">edit page</Link>{" "}
        and these update by themselves. Everything is made here in your browser: no AI, nothing is sent anywhere.
      </p>
      {post.status !== "published" && (
        <p className="rounded-2xl bg-mustard-soft p-4 text-sm font-semibold">
          This post is still a draft. Publish it before sharing, so the link works.
        </p>
      )}
      <SocialKit
        post={{ title: post.title, summary: post.summary, category: post.category, slug: post.slug, image_url: post.image_url }}
        items={items}
        siteUrl={SITE_URL}
      />
    </div>
  );
}
