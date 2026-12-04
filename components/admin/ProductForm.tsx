"use client";
// The form in admin → Products & links. A small preview under it shows the big yellow box with this product,
// so you see what readers will see before you save.

import { useActionState, useState } from "react";
import { saveProduct, type ProductFormState } from "@/app/admin/product-actions";
import ImageUrlField from "@/components/ImageUrlField";
import ProductSpotlight from "@/components/ProductSpotlight";
import type { Product, Shop } from "@/lib/product-types";

const start: ProductFormState = { errors: {}, message: "" };
const inputClass = "min-h-12 w-full rounded-xl border-[1.5px] border-floor bg-background px-4 focus:border-eucalyptus focus:bg-white";

export default function ProductForm({ product }: { product?: Product }) {
  const [state, formAction, pending] = useActionState(saveProduct, start);
  const v = state.values ?? {
    name: product?.name ?? "",
    blurb: product?.blurb ?? "",
    price: product?.price ?? "",
    shop: product?.shop ?? "etsy",
    store_name: product?.store_name ?? "",
    nav_text: product?.nav_text ?? "",
    url: product?.url ?? "",
    image_url: product?.image_url ?? "",
    label: product?.label ?? "",
    button: product?.button ?? "",
    position: String(product?.position ?? 0),
    status: product?.status ?? "draft",
    spotlight: product?.spotlight ? "on" : "",
  };
  return <Body key={state.attempt ?? 0} v={v} e={state.errors} message={state.message} formAction={formAction} pending={pending} id={product?.id} />;
}

type BodyProps = {
  v: Record<string, string>;
  e: Record<string, string>;
  message: string;
  formAction: (formData: FormData) => void;
  pending: boolean;
  id?: number;
};

function Body({ v, e, message, formAction, pending, id }: BodyProps) {
  // What the preview box shows, kept up to date as you type
  const [live, setLive] = useState(v);
  const read = (form: HTMLFormElement) => {
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setLive({ ...data, image_url: data.image_url_upload || data.image_url || "" });
  };
  const preview: Product = {
    id: id ?? 0, name: live.name || "Product name", blurb: live.blurb || "What it is and who it's for.",
    price: live.price || "$0", shop: (["etsy", "gumroad", "amazon", "other"].includes(live.shop) ? live.shop : "etsy") as Shop,
    store_name: live.store_name || null, url: "#",
    image_url: /^(https:\/\/|\/api\/images\/|data:image\/)/.test(live.image_url ?? "") ? live.image_url : null,
    label: live.label || null, button: live.button || null, spotlight: true, position: 0, status: "published",
  };

  return (
    <form action={formAction} onInput={(ev) => read(ev.currentTarget)} onChange={(ev) => read(ev.currentTarget)}
      onPointerUp={(ev) => read(ev.currentTarget)} className="grid gap-5 rounded-3xl bg-white p-5 md:p-7">
      {id && <input type="hidden" name="id" value={id} />}

      <Field label="Product name" name="name" error={e.name}>
        <input id="name" name="name" defaultValue={v.name} placeholder="52-Week Money Challenge Tracker" className={inputClass} />
      </Field>

      <Field label="Short description (1–2 sentences)" name="blurb" error={e.blurb}>
        <textarea id="blurb" name="blurb" defaultValue={v.blurb} rows={2} placeholder="Colour in a box every week and watch your savings grow. Print or fill in on a tablet."
          className={`${inputClass} py-3`} />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Shop" name="shop" error={e.shop}>
          <select id="shop" name="shop" defaultValue={v.shop} className={inputClass}>
            <option value="etsy">Etsy (my digital product)</option>
            <option value="gumroad">Gumroad (my digital product)</option>
            <option value="amazon">Amazon (affiliate link)</option>
            <option value="other">Another shop (affiliate link)</option>
          </select>
        </Field>
        {live.shop === "other" && (
          <Field label="Shop name (as readers will see it)" name="store_name" error={e.store_name}>
            <input id="store_name" name="store_name" defaultValue={v.store_name} placeholder="Target" className={inputClass} />
          </Field>
        )}
        <Field label='Price (as shown, like "$4.99" or "Free")' name="price" error={e.price}>
          <input id="price" name="price" defaultValue={v.price} placeholder="$4.99" className={inputClass} />
        </Field>
      </div>

      <Field label="Product link (your Etsy / Gumroad page, or your affiliate link)" name="url" error={e.url}>
        <input id="url" name="url" defaultValue={v.url} placeholder="https://www.etsy.com/listing/…" className={inputClass} />
      </Field>

      <ImageUrlField
        name="image_url"
        label="Picture (your mock-up)"
        hint="On the product page, right-click the main picture → Copy image address, then paste it here. Or upload your own photo or mock-up."
        defaultValue={v.image_url ?? ""}
        error={e.image_url}
        allowUpload
        shape="square"
        saveWhat="product"
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label='Small label above the name (optional, like "New" or "Bestseller")' name="label" error={e.label}>
          <input id="label" name="label" defaultValue={v.label} placeholder="Free printable / On Etsy" className={inputClass} />
        </Field>
        <Field label='Button words (optional, like "Send it to me")' name="button" error={e.button}>
          <input id="button" name="button" defaultValue={v.button} placeholder="See it on Etsy" className={inputClass} />
        </Field>
      </div>

      <Field label="Navbar button words (optional, short, like &quot;Free gift list&quot;; empty = the name if it fits)" name="nav_text" error={e.nav_text}>
        <input id="nav_text" name="nav_text" defaultValue={v.nav_text} maxLength={24} placeholder="Free gift list" className={inputClass} />
      </Field>

      <label className="flex items-start gap-3 rounded-2xl bg-mustard-soft/60 p-4">
        <input type="checkbox" name="spotlight" defaultChecked={v.spotlight === "on"} className="mt-1 h-5 w-5 accent-eucalyptus" />
        <span className="text-sm">
          <b>Show it in the big yellow box everywhere</b>: the home page, the Shop page, the blog and every post
          (where the free gift list was). Only one product can be there: ticking this one takes the others out.
          A blog post can still pick a different one for itself (in the post&rsquo;s editor).
        </span>
      </label>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Order on the Shop page (lower comes first)" name="position" error={e.position}>
          <input id="position" name="position" type="number" min={0} max={999} defaultValue={v.position} className={inputClass} />
        </Field>
        <fieldset className="grid gap-2 rounded-2xl bg-background p-4">
          <legend className="float-left mb-1 text-sm font-semibold">Status</legend>
          <label className="flex items-center gap-2">
            <input type="radio" name="status" value="draft" defaultChecked={v.status !== "published"} /> Draft (only you can see it)
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="status" value="published" defaultChecked={v.status === "published"} /> Published
          </label>
        </fieldset>
      </div>

      <div className="grid gap-2">
        <p className="text-sm font-semibold">Preview of the big yellow box</p>
        <div className="pointer-events-none">
          <ProductSpotlight product={preview} />
        </div>
      </div>

      {message && <p role="alert" className="font-semibold text-brick-text">{message}</p>}
      <button type="submit" disabled={pending}
        className="min-h-12 justify-self-start rounded-full bg-eucalyptus px-8 font-semibold text-white transition-colors hover:bg-ink disabled:opacity-60">
        {pending ? "Saving…" : "Save product"}
      </button>
    </form>
  );
}

function Field({ label, name, error, children }: { label: string; name: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1">
      <label htmlFor={name} className="text-sm font-semibold">{label}</label>
      {children}
      {error && <p className="text-sm text-brick-text">{error}</p>}
    </div>
  );
}
