"use client";
// admin → Products & links: the site-wide yellow box (where the free gift list was) and, separately, the navbar button.
import { useState } from "react";
import { saveSiteBox } from "@/app/admin/product-actions";
import { navText, storeName, type NavMode, type Product } from "@/lib/product-types";

const inputClass = "min-h-12 w-full rounded-xl border-[1.5px] border-floor bg-background px-4 focus:border-eucalyptus focus:bg-white";

type Props = {
  products: Product[];
  boxId: number | null;
  nav: { mode: NavMode; productId: number | null; label: string; url: string };
  back?: string; // the admin page to come back to after saving
  flat?: boolean; // inside another card: no card of its own
};

export default function SiteBoxForm({ products, boxId, nav, back = "/admin/products", flat = false }: Props) {
  const [mode, setMode] = useState<NavMode>(nav.mode);
  const [box, setBox] = useState(String(boxId ?? ""));
  const [navLabel, setNavLabel] = useState(nav.label);
  const [navProduct, setNavProduct] = useState(String(nav.productId ?? ""));
  const live = products.filter((p) => p.status === "published");
  const pickedNav = live.find((p) => String(p.id) === navProduct);
  const option = (p: Product) => <option key={p.id} value={p.id}>{p.name} · {storeName(p)}</option>;

  // What the navbar button will say, so you don't have to guess
  const navPreview =
    mode === "hidden" ? null
    : mode === "link" ? navLabel || "…"
    : pickedNav ? navText(pickedNav) : "…";

  return (
    <form action={saveSiteBox} className={`grid gap-6 p-5 md:p-7 ${flat ? "" : "rounded-3xl bg-white"}`}>
      <input type="hidden" name="back" value={back} />
      <div className="grid gap-2">
        <h2 className="text-[20px] font-extrabold">The yellow box (site-wide)</h2>
        <p className="text-sm">
          Shows on the home page, the Shop page, the blog and at the end of every post, with a small copy beside
          &ldquo;Save it for later&rdquo; in each post. A post can pick a different one in its own editor.
        </p>
        <select name="box_product_id" value={box} onChange={(e) => setBox(e.target.value)} className={inputClass} aria-label="Product in the yellow box">
          <option value="">The free Christmas gift list (as before)</option>
          {live.map(option)}
        </select>
        {live.length === 0 && <p className="text-sm text-ink/70">Add a product below and publish it, then pick it here.</p>}
      </div>

      <fieldset className="grid gap-3">
        <legend className="mb-2 text-[20px] font-extrabold">The navbar button</legend>
        <p className="-mt-1 text-sm">
          The mustard button at the top right of every page. It&rsquo;s separate from the yellow box, and blog posts don&rsquo;t
          change it, so you can use it for a sale, a discount or anything you&rsquo;re running right now.
        </p>
        {([
          ["link", "My own words and link (a discount, a sale, a free download…)"],
          ["product", "One of my products or affiliate links"],
          ["hidden", "No button"],
        ] as [NavMode, string][]).map(([value, text]) => (
          <label key={value} className="flex items-start gap-2">
            <input type="radio" name="nav_mode" value={value} checked={mode === value} onChange={() => setMode(value)} className="mt-1" />
            {text}
          </label>
        ))}

        {mode === "product" && (
          <select name="nav_product_id" value={navProduct} onChange={(e) => setNavProduct(e.target.value)} className={inputClass} aria-label="Product for the navbar button">
            <option value="">Pick a product…</option>
            {live.map(option)}
          </select>
        )}

        {mode === "link" && (
          <div className="grid gap-3 rounded-2xl bg-background p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-semibold">
                Button words
                <input name="nav_label" value={navLabel} onChange={(e) => setNavLabel(e.target.value)} maxLength={24} placeholder="20% off planners" className={inputClass} />
              </label>
              <label className="grid gap-1 text-sm font-semibold">
                Link (https://… or a page here, like /shop)
                <input name="nav_url" defaultValue={nav.url} className={inputClass} />
              </label>
            </div>
          </div>
        )}

        <p className="text-sm">
          Button now: {navPreview
            ? <span className="ml-1 inline-flex min-h-9 items-center rounded-full bg-mustard px-4 font-semibold">{navPreview}</span>
            : <b>hidden</b>}
        </p>
      </fieldset>

      <button type="submit" className="min-h-12 justify-self-start rounded-full bg-eucalyptus px-8 font-semibold text-white transition-colors hover:bg-ink">
        Save the box and button
      </button>
    </form>
  );
}
