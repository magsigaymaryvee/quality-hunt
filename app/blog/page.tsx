// app/blog/page.tsx  →  yoursite/blog   (and yoursite/blog?category=home, yoursite/blog?q=jacket)
import { Suspense } from "react";
import Link from "next/link";
import CategoryArt from "@/components/CategoryArt";
import PostCard from "@/components/PostCard";
import { ProductMini } from "@/components/ProductSpotlight";
import { getSpotlightProduct, type Product } from "@/lib/products";
import { FREE_GIFT_LIST_URL } from "@/lib/shops";
import { SOCIAL } from "@/lib/site";
import {
  CATEGORY_LABELS,
  formatDate,
  getPublishedPosts,
  isCategory,
  readMinutes,
  type Category,
  type Post,
} from "@/lib/posts";

export const metadata = {
  title: "Blog",
  description: "Fashion finds, home fixes and money tips, checked before we recommend them.",
};

type Props = { searchParams: Promise<{ category?: string; q?: string }> };

export default function BlogPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-6xl px-4 md:px-6 py-10 md:py-14 grid gap-8">
      <Suspense fallback={<p className="text-sm">Loading…</p>}>
        <PostList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PostList({ searchParams }: Props) {
  const { category, q } = await searchParams;
  // Only accept our 3 real categories. Anything else = show all posts.
  const active: Category | undefined = isCategory(category) ? category : undefined;
  const search = q?.trim().slice(0, 80) || undefined;
  const [posts, product] = await Promise.all([getPublishedPosts(active, 50, search), getSpotlightProduct()]);

  const tabs = [
    { value: undefined, label: "All" },
    ...Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ value, label })),
  ];

  // The newest post is the big "lead story", but only on the plain, unfiltered page
  const showLead = !active && !search && posts.length > 0;
  const lead = showLead ? posts[0] : null;
  const rest = showLead ? posts.slice(1) : posts;

  return (
    <>
      <header className="relative flex flex-wrap items-end justify-between gap-6 overflow-hidden rounded-[2rem] bg-wall px-6 py-8 md:px-10 md:py-10">
        <span aria-hidden="true" className="absolute -right-12 -top-20 h-56 w-56 rounded-full bg-mustard-soft/50" />
        <div className="qh-stagger relative grid gap-2">
          <h1 className="text-[40px] md:text-[56px] font-extrabold leading-tight">
            The <span className="relative inline-block">blog
              <svg aria-hidden="true" className="qh-underline absolute left-0 -bottom-1 h-3 w-full overflow-visible text-mustard" viewBox="0 0 300 12" preserveAspectRatio="none">
                <path d="M2 8 C 50 2, 100 12, 150 6 S 250 2, 298 7" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
              </svg>
            </span>
          </h1>
          <p className="text-lg">Fashion finds, home fixes and money tips. Every find is checked before it lands here.</p>
        </div>
        <form role="search" action="/blog" className="relative w-full sm:w-72">
          {active && <input type="hidden" name="category" value={active} />}
          <svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/60" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" />
          </svg>
          <label htmlFor="post-search" className="sr-only">
            Search posts
          </label>
          <input
            id="post-search"
            type="search"
            name="q"
            defaultValue={search}
            placeholder="Search posts…"
            className="w-full min-h-12 rounded-full border-[1.5px] border-transparent bg-white pl-11 pr-5 text-sm shadow-sm transition-[border-color,box-shadow] duration-200 placeholder:text-ink/60 focus:border-eucalyptus focus:shadow-md"
          />
        </form>
      </header>

      <nav aria-label="Categories">
        <ul className="flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const isActive = tab.value === active;
            return (
              <li key={tab.label}>
                <Link
                  href={tab.value ? `/blog?category=${tab.value}` : "/blog"}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center rounded-full px-5 text-sm font-semibold transition-[background-color,border-color,translate,box-shadow] duration-200 ${
                    isActive ? "bg-eucalyptus text-white shadow-md" : "border-[1.5px] border-ink/40 hover:-translate-y-0.5 hover:border-ink hover:bg-white"
                  }`}
                >
                  {tab.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {search && (
        <p className="text-sm">
          {posts.length} {posts.length === 1 ? "post" : "posts"} found for “{search}”.{" "}
          <Link href={active ? `/blog?category=${active}` : "/blog"} className="underline underline-offset-4">
            Clear search
          </Link>
        </p>
      )}

      {lead && <LeadStory post={lead} />}

      <div className="grid gap-8 lg:grid-cols-[1fr_300px] items-start">
        {rest.length === 0 && !lead ? (
          <p>No posts here yet. New finds are coming soon.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {rest.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        )}
        <Sidebar product={product} />
      </div>
    </>
  );
}

function LeadStory({ post }: { post: Post }) {
  return (
    <Link
      href={`/blog/${post.slug}`}
      data-reveal
      className="group grid md:grid-cols-[1.1fr_1fr] overflow-hidden rounded-3xl bg-white hover:-translate-y-1 hover:shadow-xl active:scale-[.98]"
    >
      <CategoryArt category={post.category} src={post.image_url} className="h-60 md:h-auto md:min-h-80" />
      <div className="grid gap-3 content-center p-6 md:p-10">
        <span className="justify-self-start rounded-full bg-mustard-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider">
          New · {CATEGORY_LABELS[post.category]}
        </span>
        <h2 className="text-[26px] md:text-[32px] font-extrabold leading-tight group-hover:underline">
          {post.title}
        </h2>
        <p>{post.summary}</p>
        <p className="text-xs text-ink/70">
          {formatDate(post.publish_at ?? post.updated_at)} · {readMinutes(post.body)} min read
        </p>
        <span className="text-sm font-semibold text-eucalyptus">Read the post <span aria-hidden="true" className="inline-block transition-transform duration-300 group-hover:translate-x-1">→</span></span>
      </div>
    </Link>
  );
}

function Sidebar({ product }: { product: Product | null }) {
  return (
    <aside className="grid gap-4">
      <div data-reveal className="rounded-3xl bg-wall p-6 grid gap-2 justify-items-center text-center">
        <img src="/logo/logo-icon.svg" alt="" className="qh-float h-16 w-16" />
        <h2 className="text-lg font-extrabold">Hi, this is Quality Hunt</h2>
        <p className="text-sm">Fashion finds and home fixes, checked before we recommend them.</p>
        <Link href="/about" className="text-sm text-eucalyptus underline underline-offset-4">
          About me →
        </Link>
      </div>

      {product ? (
        // the product ticked in admin → Products
        <div data-reveal><ProductMini product={product} /></div>
      ) : (
      <div data-reveal className="rounded-3xl bg-mustard-soft p-6 grid gap-3">
        <p className="text-xs font-semibold uppercase tracking-wider">Free printable</p>
        <h2 className="text-xl font-extrabold">Christmas Gift List</h2>
        <p className="text-sm">One page for every person, gift and budget.</p>
        <a
          href={FREE_GIFT_LIST_URL}
          target="_blank"
          rel="noopener"
          className="inline-flex items-center justify-center min-h-11 rounded-full bg-ink text-white text-sm font-semibold hover:bg-eucalyptus transition-colors"
        >
          Send it to me<span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
      )}

      {SOCIAL.pinterest && (
        <a
          href={SOCIAL.pinterest}
          target="_blank"
          rel="noopener"
          className="flex items-center justify-between min-h-12 rounded-2xl bg-brick px-5 text-sm font-semibold text-white hover:bg-brick-text transition-colors"
        >
          Follow on Pinterest <span aria-hidden="true">→</span>
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
    </aside>
  );
}
