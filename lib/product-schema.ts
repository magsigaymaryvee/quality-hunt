// lib/product-schema.ts
// The rules for a product or link (admin → Products & links, and the links you make inside a blog post),
// and how a post's list of links travels in the form. NO database code: the editor uses it in the browser too.
import { z } from "zod";
import type { Product, Shop } from "@/lib/product-types";

export const ProductFieldsSchema = z.object({
  name: z.string().trim().min(2, "Give it a name.").max(80, "Keep the name under 80 characters."),
  blurb: z.string().trim().min(10, "Say what it is in a sentence or two.").max(220, "Keep it under 220 characters."),
  price: z.string().trim().min(1, 'Add the price as you want it shown, like "$4.99" or "Free".').max(20, "Keep the price short."),
  shop: z.enum(["etsy", "gumroad", "amazon", "other"], "Pick the shop."),
  store_name: z.string().trim().max(40, "Keep the shop name under 40 characters.").default(""),
  url: z.string().trim().min(1, "Paste the link."),
  image_url: z.string().trim().max(1000, "That picture link is too long.").default(""),
  label: z.string().trim().max(30, "Keep the label under 30 characters.").default(""),
  button: z.string().trim().max(30, "Keep the button words under 30 characters.").default(""),
});

// ---- A post's links ----
// Each row is either one from Products & links ("pick") or one made just for this post ("new").
export type BoxRow = {
  kind: "pick" | "new";
  product_id: string; // pick: which product
  id: string; // new: its saved id (empty until saved)
  shop: string; store_name: string; name: string; blurb: string; price: string; url: string;
  image_url: string; label: string; button: string;
};
export const BOX_FIELDS = ["shop", "store_name", "name", "blurb", "price", "url", "image_url", "label", "button"] as const;
export const MAX_BOXES = 6;

export function emptyBox(kind: BoxRow["kind"]): BoxRow {
  return { kind, product_id: "", id: "", shop: "amazon", store_name: "", name: "", blurb: "", price: "", url: "", image_url: "", label: "", button: "" };
}

// Form field names: box_0_name, box_1_url, …  (box_count says how many rows)
export const boxField = (i: number, key: string) => `box_${i}_${key}`;

export function readBoxRows(get: (key: string) => string): BoxRow[] {
  const count = Math.min(MAX_BOXES, Number(get("box_count")) || 0);
  const rows: BoxRow[] = [];
  for (let i = 0; i < count; i++) {
    const row = emptyBox(get(boxField(i, "kind")) === "new" ? "new" : "pick");
    row.product_id = get(boxField(i, "product_id"));
    row.id = get(boxField(i, "id"));
    for (const k of BOX_FIELDS) row[k] = get(boxField(i, k));
    // a photo you just uploaded (not saved yet) wins over a pasted link
    const upload = get(boxField(i, "image_url_upload"));
    if (upload) row.image_url = upload;
    rows.push(row);
  }
  return rows;
}

// A row made in the post, drawn like a product (for the live preview)
export function rowAsProduct(row: BoxRow, fallbackId: number): Product {
  const shop = (["etsy", "gumroad", "amazon", "other"].includes(row.shop) ? row.shop : "amazon") as Shop;
  return {
    id: Number(row.id) || fallbackId, name: row.name || "Name", blurb: row.blurb || "What it is and why it fits this post.",
    price: row.price || "$0", shop, store_name: row.store_name || null, url: row.url || "#",
    image_url: /^(https:\/\/|\/api\/images\/|data:image\/)/.test(row.image_url) ? row.image_url : null,
    label: row.label || null, button: row.button || null, spotlight: false, position: 0, status: "published",
  };
}
