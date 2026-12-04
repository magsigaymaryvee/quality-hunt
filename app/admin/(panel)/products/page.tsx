// app/admin/(panel)/products/page.tsx  →  yoursite/admin/products
// Your products and affiliate links: the Shop page, the big yellow box (site-wide, or per blog post)
// and the navbar button.
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import AdminHeader from "@/components/admin/AdminHeader";
import StatusPill from "@/components/admin/StatusPill";
import SiteBoxForm from "@/components/admin/SiteBoxForm";
import { getNavSettings, listProducts, storeName } from "@/lib/products";

type Search = { deleted?: string; settings?: string; problem?: string };

export default function ProductsPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <div className="grid gap-6">
      <AdminHeader eyebrow="Blog and shop" title="Products & links" action={{ href: "/admin/products/new", label: "Add product or link" }} />
      <p className="rounded-2xl bg-wall p-4 text-sm">
        Add your digital products (Etsy, Gumroad) and affiliate links (Amazon or another shop). Pick which one goes in
        <b> the big yellow box</b> below (each blog post can also pick its own in the post&rsquo;s editor), and set the
        <b> navbar button</b> separately, for example for a sale or a discount. Your own products also show on the <b>Shop</b> page. Buying always happens on the other shop&rsquo;s site.
      </p>
      <Suspense fallback={null}><DeletedNote searchParams={searchParams} /></Suspense>
      <Suspense fallback={<p>Loading…</p>}><Settings /></Suspense>
      <h2 className="text-[20px] font-extrabold">All products and links</h2>
      <Suspense fallback={<p>Loading…</p>}><ProductTable /></Suspense>
    </div>
  );
}

async function Settings() {
  await requireAdmin();
  let products;
  try { products = await listProducts(); } catch { return null; }
  const nav = await getNavSettings();
  const boxId = products.find((p) => p.spotlight && p.status === "published")?.id ?? null;
  return <SiteBoxForm products={products} boxId={boxId} nav={nav} />;
}

async function ProductTable() {
  await requireAdmin();
  let products;
  try {
    products = await listProducts();
  } catch {
    return <p className="rounded-3xl bg-white p-6">The products table isn&rsquo;t in the database yet: run <b>db/week-24.sql</b> and then <b>db/week-25.sql</b> in Neon&rsquo;s SQL Editor once.</p>;
  }
  if (products.length === 0) return <p className="rounded-3xl bg-white p-6">No products yet. Add your first product or affiliate link!</p>;

  return (
    <div className="overflow-x-auto rounded-3xl bg-white p-2">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-floor text-xs uppercase tracking-wider text-ink/70">
          <tr>
            <th className="p-3"><span className="sr-only">Picture</span></th>
            <th className="p-3">Name</th>
            <th className="p-3">Shop</th>
            <th className="p-3">Price</th>
            <th className="p-3">Status</th>
            <th className="p-3"><span className="sr-only">Edit</span></th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id} className="border-b border-dashed border-floor last:border-0 hover:bg-background">
              <td className="p-3">
                {p.image_url ? <img src={p.image_url} alt="" className="h-12 w-12 rounded-lg object-cover" /> : <span className="block h-12 w-12 rounded-lg bg-floor" />}
              </td>
              <td className="p-3 font-semibold">
                <Link href={`/admin/products/${p.id}`} className="underline-offset-4 hover:underline">{p.name}</Link>
                {p.spotlight && <span className="ml-2 rounded-full bg-mustard-soft px-2 py-0.5 text-xs font-semibold">In the yellow box</span>}
              </td>
              <td className="p-3">{storeName(p)}</td>
              <td className="p-3">{p.price}</td>
              <td className="p-3"><StatusPill status={p.status === "published" ? "Live" : "Draft"} /></td>
              <td className="p-3 text-right"><Link href={`/admin/products/${p.id}`} className="font-semibold text-eucalyptus underline">Edit</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const PROBLEMS: Record<string, string> = {
  product: "Pick which product the navbar button should show.",
  link: "Add both the button words and the link.",
  url: "The button link must start with https:// (or be a page here, like /shop).",
  mode: "Pick what the navbar button should do.",
};

async function DeletedNote({ searchParams }: { searchParams: Promise<Search> }) {
  const { deleted, settings, problem } = await searchParams;
  if (problem) return <p role="alert" className="rounded-2xl bg-white p-4 font-semibold text-brick-text">Not saved: {PROBLEMS[problem] ?? "something was missing."}</p>;
  if (settings) return <p role="status" className="rounded-2xl bg-wall p-4 font-semibold">Saved. The yellow box and the navbar button are updated on the site.</p>;
  if (!deleted) return null;
  return <p role="status" className="rounded-2xl bg-wall p-4 font-semibold">Deleted. The product is gone from the website (it&rsquo;s still in your shop).</p>;
}
