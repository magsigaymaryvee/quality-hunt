"use client";
// The admin Preview page, live: while the editor is open in another tab, every change you type shows
// here straight away, before you save. The editor (components/PostForm.tsx) sends the boxes' text over
// a BroadcastChannel, which only reaches tabs of this same site in this same browser. Nothing is saved.
import { useEffect, useState, type ReactNode } from "react";
import PostArticle from "@/components/PostArticle";
import type { Item, Post } from "@/lib/posts";
import type { Product } from "@/lib/product-types";
import { rowAsProduct, type BoxRow } from "@/lib/product-schema";

export const PREVIEW_CHANNEL = "qh-post-preview";
export type LiveEdit = { type: "edit"; id: number; title: string; summary: string; body: string; sources: string; category: string; image_url: string; boxes: BoxRow[] };

// products = every live product, siteProduct = the site-wide yellow box one: so picking another product
// in the editor shows straight away here too
// shown = the saved links; products = every live product (to pick from); siteProduct = the site-wide yellow box one
export default function LivePostArticle({ post, items, related, siteUrl, shown: savedLinks = [], products = [], siteProduct = null, children }:
  { post: Post; items: Item[]; related: Post[]; siteUrl: string; shown?: Product[]; products?: Product[]; siteProduct?: Product | null; children: ReactNode }) {
  const [live, setLive] = useState<LiveEdit | null>(null);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(PREVIEW_CHANNEL);
    channel.onmessage = (e: MessageEvent<LiveEdit>) => {
      if (e.data?.type === "edit" && e.data.id === post.id) setLive(e.data);
    };
    channel.postMessage({ type: "hello", id: post.id }); // the editor answers with what's in its boxes now
    return () => channel.close();
  }, [post.id]);

  if (!live) return <>{children}</>; // the saved version, drawn on the server

  const changed = live.title !== post.title || live.summary !== post.summary || live.body !== post.body
    || live.sources !== (post.sources ?? "") || live.category !== post.category || live.image_url !== (post.image_url ?? "")
;
  // the links as they are in the editor now (a pick that's a draft or not chosen yet is left out)
  const liveLinks = (live.boxes ?? []).flatMap((row, i): Product[] => {
    if (row.kind === "new") return [rowAsProduct(row, -1 - i)];
    const p = products.find((x) => x.id === Number(row.product_id));
    return p ? [p] : [];
  });
  const links = (live.boxes ?? []).length > 0 ? liveLinks : siteProduct ? [siteProduct] : [];
  const linksChanged = JSON.stringify(links.map((p) => [p.id, p.name, p.url, p.price, p.blurb, p.image_url]))
    !== JSON.stringify(savedLinks.map((p) => [p.id, p.name, p.url, p.price, p.blurb, p.image_url]));
  const showChanged = changed || linksChanged;
  const shown: Post = {
    ...post,
    title: live.title, summary: live.summary, body: live.body, sources: live.sources, image_url: live.image_url || null,
    category: (["style", "home", "money"].includes(live.category) ? live.category : post.category) as Post["category"],
  };
  return (
    <>
      {showChanged && (
        <p role="status" className="mx-auto mt-4 max-w-4xl px-4 md:px-6">
          <span className="inline-block rounded-full bg-eucalyptus px-3 py-1 text-xs font-semibold text-white">
            Live: showing your unsaved changes. Save in the editor to keep them.
          </span>
        </p>
      )}
      <PostArticle post={shown} items={items} related={related} siteUrl={siteUrl} products={links} />
    </>
  );
}
