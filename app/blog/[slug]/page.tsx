// src/app/blog/[slug]/page.tsx  →  yoursite/blog/any-post-slug
//
// Writing tip: in the post body, a blank line starts a new paragraph.
// Start a paragraph with "## " to make it a subheading — it also shows up in "In this post".
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Button from "@/components/Button";
import GiftListBand from "@/components/GiftListBand";
import ItemCard from "@/components/ItemCard";
import PostCard from "@/components/PostCard";
import RichText, { postHeadings, stepTitle, toId } from "@/components/RichText";
import { SITE_URL } from "@/lib/site";
import { isAmazonHost } from "@/lib/amazon";
import { parseSources } from "@/lib/sources";
import {
  CATEGORY_LABELS,
  formatDate,
  getPostBySlug,
  getPostItems,
  getRelatedPosts,
  readMinutes,
} from "@/lib/posts";

type Props = { params: Promise<{ slug: string }> };

export default function PostPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-4xl px-4 py-10">Loading…</p>}>
      <PostContent params={params} />
    </Suspense>
  );
}

async function PostContent({ params }: Props) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound(); // missing, draft or not yet scheduled → 404

  const [items, related] = await Promise.all([getPostItems(post.id), getRelatedPosts(post)]);
  const headings = postHeadings(post.body); // ## subheadings and numbered step titles
  // only well-formed sources are shown (a bad link is left out rather than shown broken)
  const sources = parseSources(post.sources ?? "").sources.filter((s) => {
    if (!s.url) return true;
    try { return new URL(s.url).protocol === "https:"; } catch { return false; }
  });
  const label = CATEGORY_LABELS[post.category];

  const postUrl = `${SITE_URL}/blog/${post.slug}`;
  const pinUrl = `https://www.pinterest.com/pin/create/button/?url=${encodeURIComponent(postUrl)}&description=${encodeURIComponent(post.title)}`;

  return (
    <article className="mx-auto max-w-4xl px-4 md:px-6 py-10 grid gap-10">
      {/* No cover picture here: it only shows on the post's card (blog list, home, "Keep reading").
          The post's own photos are in the text. */}

      {/* Title area */}
      <header className="grid gap-4 justify-items-start">
        <nav aria-label="Breadcrumb" className="text-xs">
          <Link href="/blog" className="underline underline-offset-4">Blog</Link>
          {" › "}
          <Link href={`/blog?category=${post.category}`} className="underline underline-offset-4">{label}</Link>
        </nav>
        <span className="rounded-full bg-eucalyptus px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white">
          {label}
        </span>
        <h1 className="text-[34px] md:text-[48px] font-extrabold leading-[1.1] max-w-3xl">{post.title}</h1>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <span>{formatDate(post.publish_at ?? post.updated_at)}</span>
          <span>{readMinutes(post.body)} min read</span>
          <span className="rounded-full bg-wall px-3 py-1 font-medium">✓ Checked by Quality Hunt</span>
        </div>
        {/* The disclosure must come BEFORE any buy link */}
        {items.length > 0 && (
          <p className="text-xs">
            This post has affiliate links.{" "}
            <Link href="/disclosure" className="underline underline-offset-4">Read the disclosure.</Link>
          </p>
        )}
      </header>

      {/* The hook, right under the title */}
      <p className="-mt-4 text-lg leading-relaxed max-w-3xl">{post.summary}</p>

      {headings.length >= 2 && (
        // Same width as the cover above it; two columns on wider screens.
        // No automatic numbers: step titles already carry their own ("1. Cozy Sweater Dress").
        // The "In this post" header sits above the white box, styled like the other section headers.
        <nav data-reveal aria-labelledby="toc-heading" className="grid gap-4">
          <h2 id="toc-heading" className="text-[24px] font-extrabold">In this post</h2>
          <ul className="rounded-3xl bg-white p-6 md:px-8 text-[15px] sm:columns-2 sm:gap-10">
            {headings.map((h) => (
              // sections in bold, their numbered steps indented underneath
              <li key={h} className={`break-inside-avoid py-1 ${stepTitle(h) ? "pl-4" : "font-semibold"}`}>
                <a href={`#${toId(h)}`} className={`underline-offset-4 hover:underline ${stepTitle(h) ? "text-eucalyptus" : "text-ink"}`}>{h}</a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {/* The post itself */}
      <div className="grid gap-4 leading-relaxed max-w-3xl">
        <RichText body={post.body} />
      </div>

      {/* Where every fact and tip comes from: [1] in the text jumps to line 1 here */}
      {sources.length > 0 && (
        <section aria-labelledby="sources-heading" className="grid gap-3 rounded-3xl border-[1.5px] border-floor p-5 md:p-7 max-w-3xl">
          <h2 id="sources-heading" className="text-[20px] font-extrabold">Sources</h2>
          <ol className="grid gap-2 text-sm">
            {sources.map((s, i) => (
              <li key={i} id={`source-${i + 1}`} className="flex gap-3 scroll-mt-24 rounded-lg target:bg-mustard-soft/60">
                <span className="w-7 shrink-0 font-semibold text-eucalyptus">[{i + 1}]</span>
                {s.url ? (
                  <a href={s.url} target="_blank" rel={isAmazonHost(new URL(s.url).hostname) ? "sponsored noopener" : "noopener"}
                    className="underline underline-offset-4 decoration-floor hover:decoration-eucalyptus break-words">
                    {s.name}<span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : (
                  <span>{s.name}</span>
                )}
              </li>
            ))}
          </ol>
          <p className="text-xs text-ink/70">Checked on {formatDate(post.updated_at)}. Prices and details can change after that.</p>
        </section>
      )}

      {items.length > 0 && (
        <section data-reveal aria-labelledby="finds-heading" className="rounded-3xl bg-white p-5 md:p-7 grid gap-5">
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

      <GiftListBand
        eyebrow="Free printable"
        title="Want the free Christmas Gift List?"
        text="One page for every person, gift and budget."
        showMockup={false}
      />

      <div className="flex flex-wrap gap-3">
        <a
          href={pinUrl}
          target="_blank"
          rel="noopener"
          className="inline-flex items-center justify-center min-h-11 px-5 rounded-full font-semibold bg-brick text-white hover:bg-brick-text transition-[background-color,translate,box-shadow,scale] duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[.97]"
        >
          Save this on Pinterest<span className="sr-only"> (opens in a new tab)</span>
        </a>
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
