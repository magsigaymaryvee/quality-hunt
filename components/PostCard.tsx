import Link from "next/link";
import CategoryArt from "@/components/CategoryArt";
import { CATEGORY_LABELS, CATEGORY_TEXT } from "@/lib/categories";
import { formatDate, readMinutes } from "@/lib/post-format";
import type { Post } from "@/lib/posts";

// size="small" = just the picture and title (for "Keep reading")
export default function PostCard({ post, size = "normal" }: { post: Post; size?: "normal" | "small" }) {
  return (
    <Link
      href={`/blog/${post.slug}`}
      data-reveal
      // lift on hover, a little "press" when clicked (the smooth timing comes from [data-reveal] in globals.css),
      // then the post page rises in block by block
      className="group grid content-start overflow-hidden rounded-2xl bg-white hover:-translate-y-1 hover:shadow-lg active:scale-[.97]"
    >
      <CategoryArt category={post.category} src={post.image_url} className={size === "small" ? "h-36" : "h-48"} />
      <div className="grid gap-1.5 p-4 md:p-5">
        {size === "normal" && (
          <span className={`text-xs font-semibold uppercase tracking-wider ${CATEGORY_TEXT[post.category]}`}>
            {CATEGORY_LABELS[post.category] ?? post.category}
          </span>
        )}
        <h3 className="text-[17px] font-bold leading-snug group-hover:underline">{post.title}</h3>
        {size === "normal" && (
          <>
            <p className="text-sm">{post.summary}</p>
            <p className="text-xs text-ink/70">
              {formatDate(post.publish_at ?? post.updated_at)} · {readMinutes(post.body)} min read
            </p>
          </>
        )}
      </div>
    </Link>
  );
}
