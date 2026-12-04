// components/PostArticle.tsx
// The blog post itself, exactly as readers see it. Used by the real post page (app/blog/[slug])
// and by the admin preview (app/admin/preview/posts/[id]), so the preview can never look different,
// including the live preview while you type.
//
// Layout: a hero card (title, date, reading time, the category drawing), the hook, then the post with a
// sticky "In this post" list beside it on wide screens (it highlights the section you're reading).
// Movement: blocks rise in as you scroll (components/Reveal.tsx), headings draw a mustard line, step
// circles and bullet dots pop in, and a mustard bar along the top fills as you read. All in app/globals.css.
import Link from "next/link";
import Button from "@/components/Button";
import CategoryArt from "@/components/CategoryArt";
import ItemCard from "@/components/ItemCard";
import PostCard from "@/components/PostCard";
import ProductSpotlight, { ProductMini } from "@/components/ProductSpotlight";
import RichText, { postHeadings } from "@/components/RichText";
import { PostToc, ReadingProgress, ShareButtons } from "@/components/PostExtras";
import { isAmazonHost } from "@/lib/amazon";
import { parseSources } from "@/lib/sources";
import { CATEGORY_LABELS } from "@/lib/categories";
import { formatDate, readMinutes } from "@/lib/post-format";
import type { Item, Post } from "@/lib/posts";
import { FREE_GIFT_LIST, type Product } from "@/lib/product-types";

// Small line icons (no emoji), drawn like the rest of the site's icons
function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}
const CALENDAR = "M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z";
const CLOCK = "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z";
const CHECK = "M9 12l2 2 4-4M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z";

// No database code in here or in what it uses: the admin Preview also draws it in the browser, live while you type.
// siteUrl = SITE_URL from lib/site (passed in, because the browser can't read the server's settings).
// products = the post's links in order (the first goes in the big yellow box, all of them beside "Save it for
// later"), else the site-wide yellow box product; none → the free gift list, drawn the same way.
export default function PostArticle({ post, items, related, siteUrl, products = [] }:
  { post: Post; items: Item[]; related: Post[]; siteUrl: string; products?: Product[] }) {
  const boxes = products.length > 0 ? products : [FREE_GIFT_LIST]; // same design either way
  const [box, ...more] = boxes;
  const cards = boxes.map((p) => <ProductMini key={p.id} product={p} />);
  const headings = postHeadings(post.body); // ## subheadings and numbered step titles
  // only well-formed sources are shown (a bad link is left out rather than shown broken)
  const sources = parseSources(post.sources ?? "").sources.filter((s) => {
    if (!s.url) return true;
    try { return new URL(s.url).protocol === "https:"; } catch { return false; }
  });
  const label = CATEGORY_LABELS[post.category];

  const postUrl = `${siteUrl}/blog/${post.slug}`;
  const pinUrl = `https://www.pinterest.com/pin/create/button/?url=${encodeURIComponent(postUrl)}&description=${encodeURIComponent(post.title)}`;
  const hasToc = headings.length >= 2;
  const hasSide = true; // the side column on wide screens: contents (if any), share, and the product

  return (
    <article className="mx-auto max-w-6xl px-4 md:px-6 py-8 md:py-12 grid gap-10">
      <ReadingProgress />

      {/* Hero card. The picture card beside the title is the post's cover picture (admin → the post →
          "Cover picture"), so you can change it any time. No cover → the category's drawing. */}
      <header className={`relative grid items-center gap-8 overflow-hidden rounded-[2rem] bg-wall px-6 py-8 md:px-12 md:py-12 ${
        post.image_url ? "md:grid-cols-[minmax(0,1fr)_320px]" : "md:grid-cols-[minmax(0,1fr)_240px]"}`}>
        <span aria-hidden="true" className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-mustard-soft/50" />
        <div className="qh-stagger relative grid justify-items-start gap-4">
          <nav aria-label="Breadcrumb" className="text-xs">
            <Link href="/blog" className="underline underline-offset-4 hover:text-eucalyptus">Blog</Link>
            {" › "}
            <Link href={`/blog?category=${post.category}`} className="underline underline-offset-4 hover:text-eucalyptus">{label}</Link>
          </nav>
          <span className="rounded-full bg-eucalyptus px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white">{label}</span>
          <h1 className="relative max-w-3xl text-[34px] font-extrabold leading-[1.08] md:text-[50px]">
            {post.title}
            <svg aria-hidden="true" className="qh-underline mt-3 block h-3 w-40 overflow-visible text-mustard" viewBox="0 0 300 12" preserveAspectRatio="none">
              <path d="M2 8 C 50 2, 100 12, 150 6 S 250 2, 298 7" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
            </svg>
          </h1>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <span className="inline-flex items-center gap-1.5"><Icon d={CALENDAR} />{formatDate(post.publish_at ?? post.updated_at)}</span>
            <span className="inline-flex items-center gap-1.5"><Icon d={CLOCK} />{readMinutes(post.body)} min read</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-medium text-eucalyptus"><Icon d={CHECK} />Checked by Quality Hunt</span>
          </div>
          {/* The disclosure must come BEFORE any buy link */}
          {items.length > 0 && (
            <p className="text-xs">
              This post has affiliate links.{" "}
              <Link href="/disclosure" className="underline underline-offset-4">Read the disclosure.</Link>
            </p>
          )}
        </div>
        <div className="qh-slide-in relative hidden md:block">
          <CategoryArt category={post.category} src={post.image_url} alt="" className={`qh-float rounded-3xl shadow-lg [--qh-tilt:2deg] ${post.image_url ? "aspect-[4/3]" : "aspect-[4/5]"}`} />
        </div>
      </header>

      <div className={`grid gap-10 ${hasSide ? "lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start" : ""}`}>
        <div className="grid min-w-0 max-w-3xl gap-10">
          {/* The hook, right under the title */}
          <p className="border-l-4 border-mustard pl-5 text-lg leading-relaxed md:text-xl">{post.summary}</p>

          {hasToc && <div className="lg:hidden"><PostToc headings={headings} inline /></div>}

          {/* The post itself */}
          <div data-post-body className="qh-prose grid gap-5 text-[17px] leading-[1.75]">
            <RichText body={post.body} />
          </div>

          {/* Where every fact and tip comes from: [1] in the text jumps to line 1 here */}
          {sources.length > 0 && (
            <section data-reveal aria-labelledby="sources-heading" className="grid gap-4 rounded-3xl bg-white p-5 md:p-7">
              <h2 id="sources-heading" className="text-[20px] font-extrabold">Sources</h2>
              <ol className="grid gap-2.5 text-sm">
                {sources.map((s, i) => (
                  <li key={i} id={`source-${i + 1}`} className="flex scroll-mt-24 items-start gap-3 rounded-xl p-1 transition-colors duration-500 target:bg-mustard-soft/60">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-wall text-xs font-bold text-eucalyptus">{i + 1}</span>
                    {s.url ? (
                      <a href={s.url} target="_blank" rel={isAmazonHost(new URL(s.url).hostname) ? "sponsored noopener" : "noopener"}
                        className="pt-1 break-words underline decoration-floor underline-offset-4 transition-colors hover:decoration-eucalyptus">
                        {s.name}<span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    ) : (
                      <span className="pt-1">{s.name}</span>
                    )}
                  </li>
                ))}
              </ol>
              <p className="text-xs text-ink/70">Checked on {formatDate(post.updated_at)}. Prices and details can change after that.</p>
            </section>
          )}

          {/* Share, at the end of the post (and in the side column on wide screens) */}
          <div data-reveal className={`grid gap-4 rounded-3xl bg-wall p-5 md:p-7 ${hasSide ? "lg:hidden" : ""}`}>
            <p className="text-[18px] font-extrabold">Found this useful? Save it for later.</p>
            <ShareButtons pinUrl={pinUrl} postUrl={postUrl} />
            {cards}
          </div>
        </div>

        {hasSide && (
          <aside className="sticky top-24 hidden max-h-[calc(100vh-7rem)] gap-4 overflow-y-auto overscroll-contain pb-2 lg:grid">
            {hasToc && <PostToc headings={headings} />}
            <div className="grid gap-3 rounded-3xl bg-wall p-5">
              <p className="font-extrabold">Save it for later</p>
              <ShareButtons pinUrl={pinUrl} postUrl={postUrl} />
            </div>
            {/* the product from the big yellow box, always in reach while reading */}
            {boxes.length > 1 && <p className="-mb-2 px-1 text-xs font-semibold uppercase tracking-wider">Picks for this post</p>}
            {cards}
          </aside>
        )}
      </div>

      {items.length > 0 && (
        <section data-reveal aria-labelledby="finds-heading" className="grid gap-5 rounded-3xl bg-white p-5 md:p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="finds-heading" className="text-[24px] font-extrabold">The pieces we checked</h2>
            <span className="text-xs">Our Amazon finds</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {items.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-4">
        <ProductSpotlight product={box} />
        {more.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {more.map((p) => <div key={p.id} data-reveal><ProductMini product={p} /></div>)}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/blog" className="group inline-flex min-h-11 items-center gap-2 font-semibold text-eucalyptus">
          <span aria-hidden="true" className="inline-block transition-transform duration-300 group-hover:-translate-x-1">←</span>
          <span className="underline-offset-4 group-hover:underline">Back to the blog</span>
        </Link>
        <Button href="/shop" variant="outline">Shop the planners</Button>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="more-heading" className="grid gap-5">
          <h2 id="more-heading" className="text-[24px] font-extrabold">Keep reading</h2>
          <div className="grid gap-5 sm:grid-cols-3">
            {related.map((p) => (
              <PostCard key={p.id} post={p} size="small" />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
