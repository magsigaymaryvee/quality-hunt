// app/admin/(panel)/posts/[id]/page.tsx  →  yoursite/admin/posts/3
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import PostForm from "@/components/PostForm";
import AdminHeader from "@/components/admin/AdminHeader";
import { requireAdmin } from "@/lib/auth";
import { getAdminPost, getPostBoxes, listItemChoices, listProductChoices, postStatusLabel } from "@/lib/admin-posts";
import DeleteBox from "@/components/admin/DeleteBox";
import EyeIcon from "@/components/admin/EyeIcon";
import { deletePost } from "@/app/admin/delete-actions";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
};

export default function EditPostPage(props: Props) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <EditPost {...props} />
    </Suspense>
  );
}

async function EditPost({ params, searchParams }: Props) {
  await requireAdmin();
  const { id } = await params;
  const { saved } = await searchParams;
  const post = await getAdminPost(Number(id) || 0);
  if (!post) notFound();
  const [items, products, boxes] = await Promise.all([listItemChoices(), listProductChoices(), getPostBoxes(post.id)]);
  const status = postStatusLabel(post);

  return (
    <div className="grid gap-6">
      <AdminHeader eyebrow="Edit post" title={post.title} action={{ href: `/admin/posts/${post.id}/social`, label: "Social kit →" }} />
      {saved && (
        <p role="status" className="rounded-2xl bg-wall p-4 font-semibold">
          ✓ Saved. Status: {status}
          {status === "Live" && (
            <> · <Link href={`/blog/${post.slug}`} className="underline">View it</Link></>
          )}
        </p>
      )}
      <p className="-mt-2 flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 text-sm">
        <Link href={`/admin/preview/posts/${post.id}`} target="_blank"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 font-semibold text-white hover:bg-eucalyptus transition-colors">
          <EyeIcon /> Preview<span className="sr-only"> (opens in a new tab)</span>
        </Link>
        <span>See it exactly as readers will. It opens in a new tab and changes live as you type here. Save to keep your changes.</span>
      </p>
      <PostForm post={post} items={items} products={products} boxes={boxes} />

      <DeleteBox action={deletePost} id={post.id} what="post" name={post.title}
        notes={[
          status === "Live" ? "It disappears from the blog right away, and its link stops working." : "",
          "Its Amazon finds stay in Items; only this post is deleted.",
          "If it came from This month's plan, that article goes back to “idea”.",
          "Its photos are deleted too, unless something else still uses them.",
        ].filter(Boolean)} />
    </div>
  );
}
