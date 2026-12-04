// app/shop/page.tsx  →  yoursite/shop
// Your own products (admin → Products & links), each linking to Etsy or Gumroad, then the two shop doors.
// Buying and downloading always happen on Etsy or Gumroad, never on this site.
import { Suspense } from "react";
import ProductCard from "@/components/ProductCard";
import ShopDoors from "@/components/ShopDoors";
import SpotlightBox from "@/components/SpotlightBox";
import { getPublishedProducts, isAffiliate } from "@/lib/products";

export const metadata = {
  title: "Shop",
  description: "Printable planners and budget trackers from Quality Hunt.",
};

export default function ShopPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 md:px-6 py-10 md:py-14 grid gap-10">
      <header className="grid gap-2 max-w-xl">
        <h1 className="text-[40px] md:text-[52px] font-extrabold leading-tight">Planners that do the boring part</h1>
        <p>Printable planners in two shops. Instant download.</p>
      </header>
      <Suspense fallback={null}>
        <SpotlightBox />
      </Suspense>
      <Suspense fallback={<p className="text-sm">Loading the planners…</p>}>
        <Products />
      </Suspense>
      <section aria-labelledby="shops-heading" className="grid gap-4">
        <h2 id="shops-heading" className="text-[24px] font-extrabold">Visit the shops</h2>
        <ShopDoors />
      </section>
    </div>
  );
}

async function Products() {
  const products = (await getPublishedProducts()).filter((p) => !isAffiliate(p)); // your own planners only, not affiliate links
  if (products.length === 0) return null;
  return (
    <section aria-labelledby="products-heading" className="grid gap-5">
      <h2 id="products-heading" className="text-[28px] font-extrabold">All planners</h2>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  );
}
