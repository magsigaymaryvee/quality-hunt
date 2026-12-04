// app/page.tsx  →  yoursite/  (the home page)
import { Suspense } from "react";
import Link from "next/link";
import Button from "@/components/Button";
import CategoryArt from "@/components/CategoryArt";
import SpotlightBox from "@/components/SpotlightBox";
import ItemCard from "@/components/ItemCard";
import PostCard from "@/components/PostCard";
import ShopDoors from "@/components/ShopDoors";
import VillageWorld from "@/components/VillageWorld";
import { STUDIO_OPEN } from "@/lib/features";
import { CATEGORY_LABELS, CATEGORY_TEXT, getPublishedPosts, getRecentItems } from "@/lib/posts";

const needs = [
  {
    title: "Style an outfit",
    text: "Outfit ideas and the pieces that make them work.",
    link: "Style posts",
    // While the studio is paused, "Style an outfit" goes to the style posts instead
    href: STUDIO_OPEN ? "/style-studio" : "/blog?category=style",
    colors: "bg-eucalyptus text-white",
    icon: (
      <path d="M8 3 4 6l2 4 2-1v12h8V9l2 1 2-4-4-3c-.5 1.5-2 2.5-4 2.5S8.5 4.5 8 3Z" />
    ),
  },
  {
    title: "Fix a problem",
    text: "Small home fixes for messy rooms and everyday annoyances.",
    link: "Home fixes",
    href: "/blog?category=home",
    colors: "bg-brick text-white",
    icon: <path d="M3 11 12 4l9 7M5 9.5V20h5v-6h4v6h5V9.5" />,
  },
  {
    title: "Get a planner",
    text: "Printable budget and gift planners that do the boring part.",
    link: "Shop planners",
    href: "/shop",
    colors: "bg-mustard-soft text-ink",
    icon: <path d="M7 3h7l4 4v14H7V3Zm7 0v4h4M10 11h5M10 14h5M10 17h3" />,
  },
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="bg-wall">
        <div className="mx-auto max-w-6xl px-4 md:px-6 py-12 md:py-16 grid gap-10 md:grid-cols-2 items-center">
          <div className="qh-stagger grid gap-5 justify-items-start">
            <span className="rounded-full bg-white px-3 py-1 text-xs font-medium">
              <span className="qh-pop text-eucalyptus">✓</span> Every find checked before we recommend it
            </span>
            <h1 className="text-[40px] md:text-[56px] font-extrabold leading-[1.05] tracking-tight">
              Good things come in{" "}
              <span className="relative inline-block">
                checked boxes.
                {/* a mustard underline that draws itself */}
                <svg aria-hidden="true" className="qh-underline absolute left-0 -bottom-2 w-full h-3 overflow-visible" viewBox="0 0 300 12" preserveAspectRatio="none">
                  <path d="M3 8 C 60 2, 120 11, 180 6 S 270 3, 297 7" fill="none" stroke="var(--color-mustard)" strokeWidth="5" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p className="text-lg max-w-md">
              Fashion finds, home fixes and money planners — tested, compared and explained so you only buy
              what&apos;s worth it.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button href="/blog">Read the latest finds</Button>
              <Button href="/shop" variant="outline">Get a planner</Button>
            </div>
          </div>
          <div className="qh-slide-in">
            <Suspense fallback={<div className="h-80 rounded-3xl bg-floor" />}>
              <FeaturedPost />
            </Suspense>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 md:px-6 py-14 grid gap-16">
        {/* What do you need today? */}
        <section aria-labelledby="need-heading" className="grid gap-5">
          <h2 id="need-heading" className="text-[28px] font-extrabold">
            What do you need today?
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {needs.map((need) => (
              <Link
                key={need.title}
                href={need.href}
                data-reveal
                className={`group grid gap-3 content-start rounded-3xl p-6 min-h-52 hover:-translate-y-1.5 hover:shadow-xl ${need.colors}`}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="h-7 w-7 text-mustard-soft transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-125"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  style={need.colors.includes("mustard") ? { color: "var(--color-ink)" } : undefined}
                >
                  {need.icon}
                </svg>
                <h3 className="text-[22px] font-extrabold">{need.title}</h3>
                <p className="text-sm">{need.text}</p>
                <span className="mt-auto pt-4 text-sm font-semibold group-hover:underline underline-offset-4">
                  {need.link} <span aria-hidden="true" className="inline-block transition-transform duration-300 group-hover:translate-x-1">→</span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Latest finds */}
        <section aria-labelledby="latest-heading" className="grid gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="latest-heading" className="text-[28px] font-extrabold">
              Latest finds
            </h2>
            <Link href="/blog" className="text-sm font-semibold text-eucalyptus underline underline-offset-4">
              See all posts
            </Link>
          </div>
          <Suspense fallback={<p className="text-sm">Loading…</p>}>
            <LatestFinds />
          </Suspense>
        </section>

        {/* the product ticked in admin → Products (or the free gift list) */}
        <Suspense fallback={null}>
          <SpotlightBox />
        </Suspense>

        {/* Checked & worth it */}
        <Suspense fallback={null}>
          <CheckedItems />
        </Suspense>

        {/* Planners */}
        <section aria-labelledby="planners-heading" className="grid gap-5">
          <div className="grid gap-1">
            <h2 id="planners-heading" className="text-[28px] font-extrabold">
              Planners that do the boring part
            </h2>
            <p className="text-sm">Printable planners in two shops. Instant download.</p>
          </div>
          <ShopDoors />
        </section>

        {/* The village: the AI helpers behind the site (full page at /village) */}
        <section aria-labelledby="village-heading" className="grid gap-5">
          <div className="grid gap-1">
            <h2 id="village-heading" className="text-[28px] font-extrabold">
              Meet the village behind Quality Hunt
            </h2>
            <p className="text-sm max-w-2xl">
              One real person and a little village of AI helpers. They draft, the owner checks everything. Tap someone to say hi.
            </p>
          </div>
          <VillageWorld />
          <Link href="/village" className="group justify-self-start text-sm font-semibold text-eucalyptus">
            How the village works <span aria-hidden="true" className="inline-block transition-transform duration-300 group-hover:translate-x-1">→</span>
          </Link>
        </section>
      </div>

      {/* About strip */}
      <section className="bg-wall">
        <div className="mx-auto max-w-6xl px-4 md:px-6 py-12 grid gap-8 md:grid-cols-[220px_1fr] items-center">
          <div data-reveal className="h-52 w-52 rounded-t-full rounded-b-3xl bg-floor grid place-items-center">
            <img src="/logo/logo-icon.svg" alt="" className="qh-float h-28 w-28" />
          </div>
          <div data-reveal className="grid gap-4 justify-items-start">
            <h2 className="text-[28px] font-extrabold">Hi, this is Quality Hunt</h2>
            <p className="max-w-2xl">
              A small, one-person project about finding things that are actually worth it — outfits that work,
              fixes for everyday home problems, and planners that make money stuff easier.
            </p>
            <ul className="flex flex-wrap gap-2 text-sm">
              {["Real buyer reviews read", "Says who it's for", "Friend-test passed"].map((check) => (
                <li key={check} className="rounded-full bg-white px-3 py-1.5">
                  ✓ {check}
                </li>
              ))}
            </ul>
            <Link href="/about" className="text-sm font-semibold text-eucalyptus underline underline-offset-4">
              More about how we pick →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

async function FeaturedPost() {
  const [post] = await getPublishedPosts(undefined, 1); // the newest
  if (!post) {
    return (
      <div className="rounded-3xl bg-white p-8 grid gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-brick-text">Editor&apos;s check</p>
        <p className="text-xl font-heading font-extrabold">New finds coming soon.</p>
      </div>
    );
  }
  return (
    <Link href={`/blog/${post.slug}`} className="group block overflow-hidden rounded-3xl bg-white shadow-sm transition-[translate,box-shadow,scale] duration-300 hover:-translate-y-1 hover:shadow-xl active:scale-[.98]">
      <CategoryArt category={post.category} src={post.image_url} className="h-56 md:h-64" />
      <div className="grid gap-2 p-6">
        <p className={`text-xs font-semibold uppercase tracking-wider ${CATEGORY_TEXT[post.category]}`}>
          Editor&apos;s check · {CATEGORY_LABELS[post.category]}
        </p>
        <h2 className="text-2xl font-extrabold leading-snug group-hover:underline">{post.title}</h2>
        <span className="text-sm font-semibold text-eucalyptus">Read the post <span aria-hidden="true" className="inline-block transition-transform duration-300 group-hover:translate-x-1">→</span></span>
      </div>
    </Link>
  );
}

async function LatestFinds() {
  const posts = await getPublishedPosts(undefined, 3); // the 3 newest
  if (posts.length === 0) return <p className="text-sm">New finds coming soon.</p>;
  return (
    <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
}

async function CheckedItems() {
  const items = await getRecentItems(4);
  if (items.length === 0) return null; // nothing to show yet → hide the whole section
  return (
    <section aria-labelledby="checked-heading" className="grid gap-5">
      <div className="grid gap-1">
        <h2 id="checked-heading" className="text-[28px] font-extrabold">
          Checked &amp; worth it
        </h2>
        <p className="text-sm">Amazon finds from recent posts, with the reason each one made the cut.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <ItemCard key={item.id} item={item} showPrice={false} />
        ))}
      </div>
    </section>
  );
}
