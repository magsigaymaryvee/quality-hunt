import type { Item } from "@/lib/posts";

export default function ItemCard({ item, showPrice = true }: { item: Item; showPrice?: boolean }) {
  return (
    <div data-reveal className="group grid grid-rows-[auto_1fr_auto] gap-3 rounded-2xl bg-background p-3 hover:-translate-y-1 hover:shadow-lg">
      {/* Product photo. Without one, a simple "checked" tag stands in. */}
      <div className="h-40 rounded-xl bg-white grid place-items-center overflow-hidden">
        {item.image_url ? (
          <img src={item.image_url} alt={item.name} loading="lazy" className="h-full w-full object-contain p-2 transition-transform duration-500 group-hover:scale-105" />
        ) : (
        <svg aria-hidden="true" viewBox="0 0 48 48" className="h-14 w-14 transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110" fill="none" strokeLinejoin="round" strokeLinecap="round">
          <path d="M8 22V8h14l18 18-14 14L8 22Z" fill="var(--color-wall)" stroke="var(--color-eucalyptus)" strokeWidth="2" />
          <circle cx="15" cy="15" r="2.5" fill="var(--color-mustard)" />
          <path d="m20 28 4 4 8-8" stroke="var(--color-eucalyptus)" strokeWidth="2.5" />
        </svg>
        )}
      </div>
      <div className="grid content-start gap-1 px-1">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-[15px] font-bold leading-snug">{item.name}</h3>
          {showPrice && item.price_range && <span className="text-sm whitespace-nowrap">{item.price_range}</span>}
        </div>
        <p className="text-sm">{item.why_it_works}</p>
      </div>
      <a
        href={item.amazon_url}
        target="_blank"
        rel="sponsored noopener"
        className="inline-flex items-center justify-center min-h-11 px-5 rounded-full text-sm font-semibold bg-eucalyptus text-white hover:bg-ink transition-[background-color,scale] duration-200 active:scale-[.97]"
      >
        Check price on Amazon
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </div>
  );
}
