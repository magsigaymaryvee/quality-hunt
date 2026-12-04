// app/admin/(panel)/posts/page.tsx  →  yoursite/admin/posts
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { listPosts, postStatusLabel } from "@/lib/admin-posts";
import AdminHeader from "@/components/admin/AdminHeader";
import StatusPill from "@/components/admin/StatusPill";
import { CATEGORY_LABELS, CATEGORY_TEXT } from "@/lib/posts";
import SiteBoxForm from "@/components/admin/SiteBoxForm";
import { getNavSettings, listProducts } from "@/lib/products";

type Search = { deleted?: string; settings?: string; problem?: string };

export default function PostsPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <div className="grid gap-6">
      <AdminHeader eyebrow="Blog" title="Posts" action={{ href: "/admin/posts/new", label: "Write a post" }} />
      <Suspense fallback={null}>
        <BoxSettings searchParams={searchParams} />
      </Suspense>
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

// The yellow box and the navbar button, right here on the blog's admin page (the same form as on Products & links)
async function BoxSettings({ searchParams }: { searchParams: Promise<Search> }) {
  await requireAdmin();
  const { settings, problem } = await searchParams;
  let products;
  try { products = await listProducts(); } catch { return null; }
  const nav = await getNavSettings();
  const boxId = products.find((p) => p.spotlight && p.status === "published")?.id ?? null;
  return (
    <div className="grid gap-3">
      {settings && <p role="status" className="rounded-2xl bg-wall p-4 font-semibold">✓ Saved. The yellow box and the navbar button are updated on the site.</p>}
      {problem && <p role="alert" className="rounded-2xl bg-white p-4 font-semibold text-brick-text">Not saved: {problem === "product" ? "pick which product the navbar button should show." : problem === "url" ? "the button link must start with https:// (or be a page here, like /shop)." : "add both the button words and the link."}</p>}
      <details open={Boolean(settings || problem)} className="group rounded-3xl bg-white">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 md:px-7 [&::-webkit-details-marker]:hidden">
          <span className="grid gap-0.5">
            <b className="text-[18px] font-extrabold">Yellow box and navbar button</b>
            <span className="text-sm text-ink/70">
              Box now: {products.find((p) => p.id === boxId)?.name ?? "the free gift list"} · Navbar button: {nav.mode === "hidden" ? "hidden" : nav.mode === "product" ? products.find((p) => p.id === nav.productId)?.name ?? "a product" : nav.label}
            </span>
          </span>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0 transition-transform duration-300 group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
        </summary>
        <div className="border-t border-floor">
          <SiteBoxForm products={products} boxId={boxId} nav={nav} back="/admin/posts" flat />
          <p className="px-5 pb-5 text-sm md:px-7">
            Add or edit products and affiliate links under <Link href="/admin/products" className="font-semibold text-eucalyptus underline underline-offset-4">Products &amp; links</Link>.
          </p>
        </div>
      </details>
    </div>
  );
}

async function DeletedNote({ searchParams }: { searchParams: Promise<Search> }) {
  const { deleted } = await searchParams;
  if (!deleted) return null;
  return <p role="status" className="rounded-2xl bg-wall p-4 font-semibold">✓ Deleted. The post is gone from the website and the database.</p>;
}
