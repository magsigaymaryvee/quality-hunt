// app/admin/(panel)/posts/page.tsx  →  yoursite/admin/posts
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { listPosts, postStatusLabel } from "@/lib/admin-posts";
import AdminHeader from "@/components/admin/AdminHeader";
import StatusPill from "@/components/admin/StatusPill";
import { CATEGORY_LABELS, CATEGORY_TEXT } from "@/lib/posts";

export default function PostsPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  return (
    <div className="grid gap-6">
      <AdminHeader eyebrow="Blog" title="Posts" action={{ href: "/admin/posts/new", label: "Write a post" }} />
      <Link href="/admin/products"
        className="group flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-mustard-soft p-4 text-sm transition-[translate,box-shadow] hover:-translate-y-0.5 hover:shadow-md">
        <b className="text-[15px]">The yellow box and the navbar button</b>
        <span>Pick the product or affiliate link in the yellow box (each post can pick its own in its editor), and set the navbar button separately.</span>
        <span className="ml-auto font-semibold text-eucalyptus">Products &amp; links <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-1">→</span></span>
      </Link>
      <Suspense fallback={null}>
        <DeletedNote searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<p>Loading…</p>}>
        <PostTable />
      </Suspense>
    </div>
  );
}

async function PostTable() {
  await requireAdmin();
  const posts = await listPosts();
  if (posts.length === 0) return <p className="rounded-3xl bg-white p-6">No posts yet. Write your first one!</p>;

  return (
    <div className="overflow-x-auto rounded-3xl bg-white p-2">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-floor text-xs uppercase tracking-wider text-ink/70">
          <tr>
            <th className="p-3">Title</th>
            <th className="p-3">Category</th>
            <th className="p-3">Status</th>
            <th className="p-3">Finds</th>
            <th className="p-3"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {posts.map((post) => {
            const status = postStatusLabel(post);
            return (
              <tr key={post.id} className="border-b border-dashed border-floor last:border-0 hover:bg-background">
                <td className="p-3 font-semibold"><Link href={`/admin/posts/${post.id}`} className="hover:underline underline-offset-4">{post.title}</Link></td>
                <td className={`p-3 text-xs font-semibold uppercase tracking-wider ${CATEGORY_TEXT[post.category] ?? ""}`}>{CATEGORY_LABELS[post.category] ?? post.category}</td>
                <td className="p-3"><StatusPill status={status} /></td>
                <td className="p-3">{post.item_ids.length}</td>
                <td className="p-3 text-right whitespace-nowrap">
                  {status === "Live" && (
                    <Link href={`/blog/${post.slug}`} className="mr-3 underline">View</Link>
                  )}
                  <Link href={`/admin/preview/posts/${post.id}`} target="_blank" className="mr-3 underline">Preview<span className="sr-only"> (opens in a new tab)</span></Link>
                  <Link href={`/admin/posts/${post.id}/social`} className="mr-3 underline">Social kit</Link>
                  <Link href={`/admin/posts/${post.id}`} className="font-semibold text-eucalyptus underline">Edit</Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

async function DeletedNote({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  if (!deleted) return null;
  return <p role="status" className="rounded-2xl bg-wall p-4 font-semibold">✓ Deleted. The post is gone from the website and the database.</p>;
}
