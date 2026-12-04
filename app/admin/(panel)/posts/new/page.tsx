// app/admin/(panel)/posts/new/page.tsx  →  yoursite/admin/posts/new
// From "This month" → Start writing: /admin/posts/new?plan=3 fills in that article's title and category.
import { Suspense } from "react";
import PostForm from "@/components/PostForm";
import AdminHeader from "@/components/admin/AdminHeader";
import { requireAdmin } from "@/lib/auth";
import { listItemChoices, listProductChoices } from "@/lib/admin-posts";
import { getPlanItem } from "@/lib/plan";

type Props = { searchParams: Promise<{ plan?: string }> };

export default function NewPostPage({ searchParams }: Props) {
  return (
    <div className="grid gap-6">
      <AdminHeader eyebrow="New post" title="Write a post" />
      <Suspense fallback={<p>Loading…</p>}>
        <NewPost searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function NewPost({ searchParams }: Props) {
  await requireAdmin();
  const planId = Number((await searchParams).plan) || 0;
  const [items, planned, products] = await Promise.all([listItemChoices(), planId ? getPlanItem(planId) : null, listProductChoices()]);
  const plan = planned ? { id: planned.id, title: planned.title, category: planned.category, notes: planned.notes } : undefined;
  return <PostForm items={items} plan={plan} products={products} />;
}
