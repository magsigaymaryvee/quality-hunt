"use server";
// Saving and deleting your products and affiliate links (admin → Products & links). Admin only.
// The site only shows products and links out: no payments or customer details ever touch this site.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { checkImageUrl } from "@/lib/links";
import { checkProductLink } from "@/lib/product-types";
import { removeUnusedImages, saveUploadedImage } from "@/lib/uploads";

export type ProductFormState = {
  errors: Record<string, string>;
  message: string;
  values?: Record<string, string>;
  attempt?: number;
};

const ProductSchema = z.object({
  name: z.string().trim().min(2, "Give the product a name.").max(80, "Keep the name under 80 characters."),
  blurb: z.string().trim().min(10, "Say what it is in a sentence or two.").max(220, "Keep it under 220 characters."),
  price: z.string().trim().min(1, 'Add the price as you want it shown, like "$4.99" or "Free".').max(20, "Keep the price short."),
  shop: z.enum(["etsy", "gumroad", "amazon", "other"], "Pick the shop."),
  store_name: z.string().trim().max(40, "Keep the shop name under 40 characters.").default(""),
  nav_text: z.string().trim().max(24, "Keep the navbar words under 24 characters.").default(""),
  url: z.string().trim().min(1, "Paste the product's link."),
  image_url: z.string().trim().max(1000, "That picture link is too long.").default(""),
  label: z.string().trim().max(30, "Keep the label under 30 characters.").default(""),
  button: z.string().trim().max(30, "Keep the button words under 30 characters.").default(""),
  position: z.coerce.number().int().min(0).max(999).default(0),
  status: z.enum(["draft", "published"]),
});

const FIELDS = ["name", "blurb", "price", "shop", "store_name", "nav_text", "url", "image_url", "label", "button", "position", "status", "spotlight"];

function refreshSite() {
  revalidatePath("/", "layout"); // every page: the yellow box, the side card and the navbar button
}

export async function saveProduct(prev: ProductFormState, formData: FormData): Promise<ProductFormState> {
  await requireAdmin();
  const fields = Object.fromEntries(formData) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  // An uploaded (cropped) mock-up picture is saved straight away and replaces any pasted link
  const upload = String(formData.get("image_url_upload") ?? "");
  if (upload) {
    const saved = await saveUploadedImage(upload).catch(() => ({ error: "The picture couldn't be saved. Try again." }));
    if ("error" in saved) errors.image_url = saved.error;
    else fields.image_url = saved.url;
  }

  const parsed = ProductSchema.safeParse(fields);
  if (!parsed.success) for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
  const linkError = checkProductLink(String(fields.shop ?? ""), String(fields.url ?? "").trim());
  if (linkError && !errors.url) errors.url = linkError;
  if (fields.shop === "other" && !String(fields.store_name ?? "").trim() && !errors.store_name) errors.store_name = "Write the shop's name, like Target or Walmart.";
  const imageError = checkImageUrl(String(fields.image_url ?? "").trim());
  if (imageError && !errors.image_url) errors.image_url = imageError;

  if (!parsed.success || Object.keys(errors).length > 0) {
    const values = Object.fromEntries(FIELDS.map((k) => [k, String(fields[k] ?? "")]));
    return { errors, message: "Please fix the marked fields.", values, attempt: (prev.attempt ?? 0) + 1 };
  }

  const p = parsed.data;
  const spotlight = formData.get("spotlight") === "on";
  const id = Number(formData.get("id")) || null;
  const db = sql();
  let productId = id;
  if (productId) {
    await db`
      update shop_products set name = ${p.name}, blurb = ${p.blurb}, price = ${p.price}, shop = ${p.shop}, url = ${p.url},
        store_name = ${p.shop === "other" ? p.store_name : null}, nav_text = ${p.nav_text || null},
        image_url = ${p.image_url || null}, label = ${p.label || null}, button = ${p.button || null},
        spotlight = ${spotlight}, position = ${p.position}, status = ${p.status}
      where id = ${productId}`;
  } else {
    const rows = await db`
      insert into shop_products (name, blurb, price, shop, store_name, nav_text, url, image_url, label, button, spotlight, position, status)
      values (${p.name}, ${p.blurb}, ${p.price}, ${p.shop}, ${p.shop === "other" ? p.store_name : null}, ${p.nav_text || null}, ${p.url}, ${p.image_url || null}, ${p.label || null},
              ${p.button || null}, ${spotlight}, ${p.position}, ${p.status})
      returning id`;
    productId = rows[0].id as number;
  }
  // Only one product is in the big yellow box at a time: ticking it here unticks the others
  if (spotlight) await db`update shop_products set spotlight = false where id <> ${productId} and spotlight`;

  refreshSite();
  redirect(`/admin/products/${productId}?saved=1`);
}

export async function deleteProduct(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id")) || 0;
  if (formData.get("confirm") !== "yes" || !id) redirect(`/admin/products/${id}`);
  await sql()`delete from shop_products where id = ${id}`;
  await removeUnusedImages();
  refreshSite();
  redirect("/admin/products?deleted=1");
}

// admin → Products & links → "The yellow box and the navbar button": one form for both site-wide choices
export async function saveSiteBox(formData: FormData) {
  await requireAdmin();
  const db = sql();

  // The site-wide yellow box: one product, or none (= the free gift list)
  const boxId = Number(formData.get("box_product_id")) || 0;
  await db`update shop_products set spotlight = (id = ${boxId}) where spotlight or id = ${boxId}`;

  // The navbar button
  const mode = String(formData.get("nav_mode") ?? "link");
  const label = String(formData.get("nav_label") ?? "").trim().slice(0, 24);
  const url = String(formData.get("nav_url") ?? "").trim();
  const productId = Number(formData.get("nav_product_id")) || 0;
  let problem = "";
  if (!["product", "link", "hidden"].includes(mode)) problem = "mode";
  if (mode === "product" && !productId) problem = "product";
  if (mode === "link" && url && !/^(https:\/\/[^\s]+|\/[^\s]*)$/.test(url)) problem = "url";
  if (mode === "link" && (!label || !url)) problem = "link";
  if (problem) redirect(`/admin/products?problem=${problem}`);

  const save = (key: string, value: string) => db`
    insert into site_settings (key, value) values (${key}, ${value})
    on conflict (key) do update set value = excluded.value, updated_at = now()`;
  await save("nav_mode", mode);
  await save("nav_product_id", String(productId || ""));
  if (label) await save("nav_label", label);
  if (url) await save("nav_url", url);

  refreshSite();
  redirect("/admin/products?settings=1");
}
