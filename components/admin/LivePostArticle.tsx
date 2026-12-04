"use client";
// The admin Preview page, live: while the editor is open in another tab, every change you type shows
// here straight away, before you save. The editor (components/PostForm.tsx) sends the boxes' text over
// a BroadcastChannel, which only reaches tabs of this same site in this same browser. Nothing is saved.
import { useEffect, useState, type ReactNode } from "react";
import PostArticle from "@/components/PostArticle";
import type { Item, Post } from "@/lib/posts";
import type { Product } from "@/lib/product-types";

export const PREVIEW_CHANNEL = "qh-post-preview";
export type LiveEdit = { type: "edit"; id: number; title: string; summary: string; body: string; sources: string; category: string; image_url: string; product_id: string };

// products = every live product, siteProduct = the site-wide yellow box one: so picking another product
// in the editor shows straight away here too
export default function LivePostArticle({ post, items, related, siteUrl, product = null, products = [], siteProduct = null, children }:
  { post: Post; items: Item[]; related: Post[]; siteUrl: string; product?: Product | null; products?: Product[]; siteProduct?: Product | null; children: ReactNode }) {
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
    || (Number(live.product_id) || null) !== (post.product_id ?? null);
  const pickedId = Number(live.product_id) || 0;
  const shownProduct = pickedId === (post.product_id ?? 0) ? product // not changed: the saved one
    : pickedId ? products.find((p) => p.id === pickedId) ?? siteProduct : siteProduct;
  const shown: Post = {
    ...post,
    title: live.title, summary: live.summary, body: live.body, sources: live.sources, image_url: live.image_url || null,
    category: (["style", "home", "money"].includes(live.category) ? live.category : post.category) as Post["category"],
  };
  return (
    <>
      {changed && (
        <p role="status" className="mx-auto mt-4 max-w-4xl px-4 md:px-6">
          <span className="inline-block rounded-full bg-eucalyptus px-3 py-1 text-xs font-semibold text-white">
            Live: showing your unsaved changes. Save in the editor to keep them.
          </span>
        </p>
      )}
      <PostArticle post={shown} items={items} related={related} siteUrl={siteUrl} product={shownProduct} />
    </>
  );
}
