// lib/categories.ts
// Plain category facts with NO database code, so browser-side files (like the post form) can use them.
// lib/posts.ts re-exports all of this, so server files can keep importing from there.

export type Category = "style" | "home" | "money";

export const CATEGORIES: Category[] = ["style", "home", "money"];

// The words visitors see for each category
export const CATEGORY_LABELS: Record<Category, string> = {
  style: "Style",
  home: "Home fixes",
  money: "Money",
};

// A picture for each category, used until posts have their own photos
export const CATEGORY_ART: Record<Category, string> = {
  style: "/studio/look-03-weekend-errands.png",
  home: "/studio/room-living-room-tidy.svg",
  money: "/studio/plant-coin.svg",
};

// The text colour for each category's little label
export const CATEGORY_TEXT: Record<Category, string> = {
  style: "text-eucalyptus",
  home: "text-brick-text",
  money: "text-mustard-text",
};
