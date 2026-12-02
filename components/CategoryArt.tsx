// The picture area on post cards and at the top of a post.
// Shows the post's own cover picture when it has one, otherwise the category's drawing.
import { CATEGORY_ART, type Category } from "@/lib/categories";

type Props = {
  category: Category;
  src?: string | null; // the post's own picture, if any
  alt?: string;
  className?: string;
};

export default function CategoryArt({ category, src, alt = "", className = "" }: Props) {
  const own = Boolean(src);
  return (
    <div className={`relative bg-floor overflow-hidden ${className}`}>
      {/* It fills the box; the box's height comes from className. The drawing is decorative, so alt is empty. */}
      <img
        src={src || CATEGORY_ART[category]}
        alt={own ? alt : ""}
        className={`absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 ${!own && category === "style" ? "object-top" : ""}`}
        loading="lazy"
      />
    </div>
  );
}
