// lib/products.ts
// The database questions about your products and affiliate links, and the navbar button. Server only.
import { connection } from "next/server";
import { sql } from "@/lib/db";
import { FREE_GIFT_LIST_URL } from "@/lib/shops";
import { navButtonFor, type NavButton, type NavMode, type Product } from "@/lib/product-types";

export * from "@/lib/product-types";

// The live products, in your order. Empty (not an error) before db/week-24.sql has been run.
export async function getPublishedProducts(): Promise<Product[]> {
  await connection();
  try {
    const rows = await sql()`select * from shop_products where status = 'published' order by position, id desc`;
    return rows as Product[];
  } catch {
    return [];
  }
}

// The site-wide product for the big yellow box: the live one you ticked "spotlight" for
export async function getSpotlightProduct(): Promise<Product | null> {
  await connection();
  try {
    const rows = await sql()`
      select * from shop_products where status = 'published' and spotlight
      order by position, id desc limit 1`;
    return (rows[0] as Product | undefined) ?? null;
  } catch {
    return null;
  }
}

// The yellow box on one blog post: the product the post picked (if it's live), else the site-wide one
export async function getProductForPost(productId: number | null | undefined): Promise<Product | null> {
  if (productId) {
    try {
      const rows = await sql()`select * from shop_products where id = ${productId} and status = 'published'`;
      if (rows[0]) return rows[0] as Product;
    } catch { /* fall back to the site-wide one */ }
  }
  return getSpotlightProduct();
}

export async function listProducts(): Promise<Product[]> {
  const rows = await sql()`select * from shop_products order by position, id desc`;
  return rows as Product[];
}

export async function getProduct(id: number): Promise<Product | null> {
  const rows = await sql()`select * from shop_products where id = ${id}`;
  return (rows[0] as Product | undefined) ?? null;
}

// ---- Site settings (admin → Products & links → Navbar button) ----

export type NavSettings = { mode: NavMode; productId: number | null; label: string; url: string };
export const NAV_DEFAULTS: NavSettings = { mode: "link", productId: null, label: "Free gift list", url: FREE_GIFT_LIST_URL };

export async function getNavSettings(): Promise<NavSettings> {
  try {
    const rows = await sql()`select key, value from site_settings where key like 'nav_%'`;
    const s = Object.fromEntries(rows.map((r) => [r.key as string, r.value as string]));
    const mode = (["product", "link", "hidden"].includes(s.nav_mode) ? s.nav_mode : "link") as NavMode;
    return { mode, productId: Number(s.nav_product_id) || null, label: s.nav_label || NAV_DEFAULTS.label, url: s.nav_url || NAV_DEFAULTS.url };
  } catch {
    return NAV_DEFAULTS; // before db/week-25.sql has been run
  }
}

// The navbar button, the same on every page (blog posts don't change it)
export async function getNavButton(): Promise<NavButton | null> {
  await connection();
  const s = await getNavSettings();
  const custom: NavButton = { label: s.label, url: s.url, sponsored: false, external: /^https:/.test(s.url) };
  if (s.mode === "hidden") return null;
  if (s.mode === "product") {
    const p = s.productId ? await getProduct(s.productId).catch(() => null) : null;
    if (p && p.status === "published") return navButtonFor(p);
  }
  return custom; // your own words and link (also if the picked product is a draft or deleted)
}
