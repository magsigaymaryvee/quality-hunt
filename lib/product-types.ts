// lib/product-types.ts
// Your products and affiliate links, as the site shows them. NO database code, so the browser can use it too.
// The site only shows them and links out: buying, paying and downloading all happen on the other shop's site.
import { checkAmazonLink } from "@/lib/amazon";
import { FREE_GIFT_LIST_URL } from "@/lib/shops";

export type Shop = "etsy" | "gumroad" | "amazon" | "other";
export const SHOP_NAMES: Record<Shop, string> = { etsy: "Etsy", gumroad: "Gumroad", amazon: "Amazon", other: "Other shop (affiliate link)" };

export type Product = {
  id: number;
  name: string;
  blurb: string;
  price: string;
  shop: Shop;
  store_name?: string | null; // for "other": the shop's name
  url: string;
  image_url: string | null;
  label: string | null;
  button: string | null;
  nav_text?: string | null; // short words for the navbar button
  post_only?: boolean; // made inside one blog post: not on the Shop page or in the product lists
  spotlight: boolean;
  position: number;
  status: "draft" | "published";
};

const isFree = (p: Pick<Product, "price">) => /^\s*(free|\$?0(\.00)?)\s*$/i.test(p.price);

// Your own digital product (Etsy, Gumroad) or someone else's product you earn a commission on?
export const isAffiliate = (p: Pick<Product, "shop">) => p.shop === "amazon" || p.shop === "other";

// The shop's name as readers see it: "Etsy", "Amazon", "Target"…
export function storeName(p: Pick<Product, "shop" | "store_name">): string {
  if (p.shop === "other") return p.store_name?.trim() || "the shop";
  return SHOP_NAMES[p.shop];
}

// Affiliate links must be marked "sponsored" for Google and the FTC
export const linkRel = (p: Pick<Product, "shop">) => (isAffiliate(p) ? "sponsored noopener" : "noopener");

// The words on the button when you leave it empty
export function buttonText(p: Pick<Product, "button" | "shop" | "price" | "store_name">): string {
  if (p.button?.trim()) return p.button.trim();
  return isFree(p) && !isAffiliate(p) ? `Get it free on ${storeName(p)}` : `See it on ${storeName(p)}`;
}

// The small word above the name when you leave it empty
export function labelText(p: Pick<Product, "label" | "shop" | "price" | "store_name">): string {
  if (p.label?.trim()) return p.label.trim();
  if (p.shop === "amazon") return "Our Amazon find";
  if (p.shop === "other") return `Our pick · ${storeName(p)}`;
  return isFree(p) ? "Free printable" : `On ${storeName(p)}`;
}

// The line under the price
export function shopLine(p: Pick<Product, "shop" | "store_name">): string {
  return isAffiliate(p) ? "Affiliate link: we may earn a small commission, at no extra cost to you" : `Instant download from ${storeName(p)}`;
}

// The navbar button's words for this product: your own words, or the name if it's short enough
export function navText(p: Pick<Product, "nav_text" | "name" | "label" | "shop" | "price" | "store_name">): string {
  if (p.nav_text?.trim()) return p.nav_text.trim();
  return p.name.length <= 22 ? p.name : labelText(p);
}

// The link must be a real https link, and for Etsy / Gumroad / Amazon really that shop,
// so a mistyped or strange link can't go live
export function checkProductLink(shop: string, value: string): string | null {
  if (shop === "amazon") return checkAmazonLink(value);
  let url: URL;
  try { url = new URL(value); } catch { return "Paste the full link, starting with https://"; }
  if (url.protocol !== "https:") return "The link must start with https://";
  const host = url.hostname.toLowerCase();
  if (shop === "etsy" && !/(^|\.)etsy\.(com|me)$/.test(host)) return "That isn't an Etsy link. Copy it from your Etsy listing (etsy.com/listing/…).";
  if (shop === "gumroad" && !/(^|\.)(gumroad\.com|gum\.co)$/.test(host)) return "That isn't a Gumroad link. Copy it from your Gumroad product (…gumroad.com/l/…).";
  return null;
}

// ---- The navbar button (its own setting, separate from the yellow box and from posts) ----
// mode "link":    your own words and link, like a sale or a discount code page
// mode "product": one of your products or affiliate links
// mode "hidden":  no button
export type NavMode = "link" | "product" | "hidden";
export type NavButton = { label: string; url: string; sponsored: boolean; external: boolean };

export function navButtonFor(p: Product): NavButton {
  return { label: navText(p), url: p.url, sponsored: isAffiliate(p), external: true };
}

// What the yellow box shows until you pick a product (admin → Products & links): the free gift list,
// drawn with the same box design as your products so every box on the site looks alike
export const FREE_GIFT_LIST: Product = {
  id: 0, name: "Christmas Gift List", blurb: "One page for every person, gift and budget. Type or print.",
  price: "Free", shop: "gumroad", url: FREE_GIFT_LIST_URL, image_url: null, label: "Free printable",
  button: "Send it to me", spotlight: true, position: 0, status: "published",
};
