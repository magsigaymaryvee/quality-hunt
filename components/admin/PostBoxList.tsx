"use client";
// In a post's editor: the links this post shows (its yellow box and the small cards beside "Save it for later").
// Each one is either from Products & links, or a new link made just for this post (an affiliate link that
// fits this article, a planner, anything). Add as many as you like (up to 6), in the order you want.
// Empty list = the same yellow box as the rest of the site.
import { useEffect, useRef, useState } from "react";
import ImageUrlField from "@/components/ImageUrlField";
import type { ProductChoice } from "@/lib/admin-posts";
import { boxField, emptyBox, MAX_BOXES, type BoxRow } from "@/lib/product-schema";

const inputClass = "min-h-11 w-full rounded-xl border-[1.5px] border-floor bg-background px-3 focus:border-eucalyptus focus:bg-white";

type Row = { key: number; row: BoxRow };

export default function PostBoxList({ products, initial, errors, onChange }:
  { products: ProductChoice[]; initial: BoxRow[]; errors: Record<string, string>; onChange: () => void }) {
  const nextKey = useRef(initial.length);
  const [rows, setRows] = useState<Row[]>(() => initial.map((row, key) => ({ key, row })));
  const site = products.find((p) => p.spotlight && p.status === "published");

  // adding, removing and moving rows doesn't count as typing, so tell the Preview tab ourselves
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    onChange();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  const add = (kind: BoxRow["kind"]) => setRows((r) => [...r, { key: nextKey.current++, row: emptyBox(kind) }]);
  const remove = (key: number) => setRows((r) => r.filter((x) => x.key !== key));
  const move = (index: number, by: number) => setRows((r) => {
    const copy = [...r];
    const [item] = copy.splice(index, 1);
    copy.splice(index + by, 0, item);
    return copy;
  });
  const setKind = (key: number, kind: BoxRow["kind"]) =>
    setRows((r) => r.map((x) => (x.key === key ? { ...x, row: { ...x.row, kind } } : x)));
  const setShop = (key: number, shop: string) =>
    setRows((r) => r.map((x) => (x.key === key ? { ...x, row: { ...x.row, shop } } : x)));

  return (
    <fieldset className="grid gap-3 rounded-2xl bg-mustard-soft/50 p-4">
      <legend className="float-left mb-1 text-sm font-semibold">
        Links for this post: the first goes in the big yellow box, all of them show beside &ldquo;Save it for later&rdquo;
      </legend>
      <input type="hidden" name="box_count" value={rows.length} />

      {rows.length === 0 && (
        <p className="rounded-xl bg-white/70 p-3 text-sm">
          None yet, so this post shows the same yellow box as the rest of the site
          ({site ? site.name : "the free gift list"}). Add links that fit this article below.
        </p>
      )}

      {rows.map(({ key, row }, i) => {
        const err = (k: string) => errors[boxField(i, k)];
        return (
          <div key={key} className="grid gap-3 rounded-2xl bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-mustard text-sm font-bold">{i + 1}</span>
              <b className="text-sm">{i === 0 ? "Big yellow box" : "Small card"}</b>
              <span className="ml-auto flex gap-1">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="min-h-9 rounded-full px-3 text-sm hover:bg-wall disabled:opacity-30" aria-label={`Move link ${i + 1} up`}>↑</button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} className="min-h-9 rounded-full px-3 text-sm hover:bg-wall disabled:opacity-30" aria-label={`Move link ${i + 1} down`}>↓</button>
                <button type="button" onClick={() => remove(key)} className="min-h-9 rounded-full px-3 text-sm text-brick-text hover:bg-wall">Remove</button>
              </span>
            </div>

            <input type="hidden" name={boxField(i, "kind")} value={row.kind} />
            <input type="hidden" name={boxField(i, "id")} value={row.id} />
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input type="radio" checked={row.kind === "pick"} onChange={() => setKind(key, "pick")} /> One from Products &amp; links
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" checked={row.kind === "new"} onChange={() => setKind(key, "new")} /> A new link just for this post
              </label>
            </div>

            {row.kind === "pick" ? (
              <div className="grid gap-1">
                <select name={boxField(i, "product_id")} defaultValue={row.product_id} className={inputClass} aria-label={`Product for link ${i + 1}`}>
                  <option value="">Pick one…</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}{p.status !== "published" ? " (draft: hidden until published)" : ""}</option>
                  ))}
                </select>
                {products.length === 0 && <p className="text-xs">Nothing in Products &amp; links yet: use &ldquo;A new link just for this post&rdquo;.</p>}
                {err("product_id") && <p className="text-sm text-brick-text">{err("product_id")}</p>}
              </div>
            ) : (
              <div className="grid gap-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Small label="Shop" error={err("shop")}>
                    <select name={boxField(i, "shop")} defaultValue={row.shop} onChange={(e) => setShop(key, e.target.value)} className={inputClass}>
                      <option value="amazon">Amazon (affiliate link)</option>
                      <option value="other">Another shop (affiliate link)</option>
                      <option value="etsy">Etsy (my digital product)</option>
                      <option value="gumroad">Gumroad (my digital product)</option>
                    </select>
                  </Small>
                  {row.shop === "other" ? (
                    <Small label="Shop name" error={err("store_name")}>
                      <input name={boxField(i, "store_name")} defaultValue={row.store_name} placeholder="Target" className={inputClass} />
                    </Small>
                  ) : <span className="hidden sm:block" />}
                  <Small label="Name" error={err("name")}>
                    <input name={boxField(i, "name")} defaultValue={row.name} placeholder="Linen laundry basket" className={inputClass} />
                  </Small>
                  <Small label='Price (like "$24" or "Free")' error={err("price")}>
                    <input name={boxField(i, "price")} defaultValue={row.price} placeholder="$24" className={inputClass} />
                  </Small>
                </div>
                <Small label="Short description (why it fits this post)" error={err("blurb")}>
                  <textarea name={boxField(i, "blurb")} defaultValue={row.blurb} rows={2} placeholder="The basket from step 2: folds flat and holds a full load."
                    className={`${inputClass} py-2`} />
                </Small>
                <Small label="Link (your affiliate link, or your Etsy / Gumroad page)" error={err("url")}>
                  <input name={boxField(i, "url")} defaultValue={row.url} placeholder="https://amzn.to/…" className={inputClass} />
                </Small>
                <ImageUrlField name={boxField(i, "image_url")} label="Picture (optional)" defaultValue={row.image_url}
                  hint="Right-click the product's picture → Copy image address, and paste it. Or upload one."
                  error={err("image_url")} allowUpload shape="square" saveWhat="product" />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Small label="Small label (optional)" error={err("label")}>
                    <input name={boxField(i, "label")} defaultValue={row.label} placeholder="Our Amazon find" className={inputClass} />
                  </Small>
                  <Small label="Button words (optional)" error={err("button")}>
                    <input name={boxField(i, "button")} defaultValue={row.button} placeholder="See it on Amazon" className={inputClass} />
                  </Small>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {rows.length < MAX_BOXES ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => add("new")} className="min-h-11 rounded-full bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-eucalyptus">
            + New link for this post
          </button>
          <button type="button" onClick={() => add("pick")} className="min-h-11 rounded-full border-[1.5px] border-ink px-5 text-sm font-semibold transition-colors hover:bg-ink hover:text-white">
            + One from Products &amp; links
          </button>
        </div>
      ) : (
        <p className="text-sm">That&rsquo;s the most a post can have ({MAX_BOXES}).</p>
      )}
      <p className="text-xs">Saved with the post. Links made here only show in this post, not on the Shop page.</p>
    </fieldset>
  );
}

function Small({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1 text-sm font-semibold">
      {label}
      {children}
      {error && <span className="font-normal text-brick-text">{error}</span>}
    </label>
  );
}
