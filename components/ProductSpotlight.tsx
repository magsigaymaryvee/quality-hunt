// components/ProductSpotlight.tsx
// The big yellow box with a product or affiliate link (admin → Products & links), or the one a blog post picked.
// Used on the home page, the Shop page and at the end of every blog post, in place of the free gift list.
// NO database code: the admin Preview also draws it in the browser.
import { buttonText, isAffiliate, labelText, linkRel, shopLine, storeName, type Product } from "@/lib/product-types";

export default function ProductSpotlight({ product }: { product: Product }) {
  return (
    <div data-reveal className="relative grid items-center gap-6 overflow-hidden rounded-3xl bg-mustard-soft p-6 md:grid-cols-[auto_1fr_auto] md:p-8">
      <span aria-hidden="true" className="absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-mustard/30" />
      {product.image_url ? (
        <div className="qh-float relative mx-auto w-40 md:w-36" style={{ "--qh-tilt": "-3deg" } as React.CSSProperties}>
          <img src={product.image_url} alt="" loading="lazy" className="aspect-square w-full rounded-2xl bg-white object-cover shadow-md" />
        </div>
      ) : (
        // no picture yet: a little printable page, like the free gift list always had
        <div aria-hidden="true" className="qh-float hidden h-36 w-28 content-start gap-2 rounded-xl bg-white p-3 shadow-sm md:grid"
          style={{ "--qh-tilt": "-3deg" } as React.CSSProperties}>
          <span className="h-2 w-16 rounded bg-brick" />
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm border border-eucalyptus" />
              <span className="h-1.5 flex-1 rounded bg-floor" />
            </span>
          ))}
        </div>
      )}
      <div className="relative grid gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider">{labelText(product)}</p>
        <h2 className="text-2xl font-extrabold leading-tight md:text-[28px]">{product.name}</h2>
        <p className="text-sm">{product.blurb}</p>
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-white px-3 py-1 font-bold">{product.price}</span>
          <span className="text-ink/80">{shopLine(product)}</span>
        </p>
      </div>
      <a href={product.url} target="_blank" rel={linkRel(product)}
        className="relative inline-flex min-h-11 items-center justify-center justify-self-start rounded-full bg-ink px-6 font-semibold text-white transition-[background-color,translate,box-shadow,scale] duration-200 hover:-translate-y-0.5 hover:bg-eucalyptus hover:shadow-md active:scale-[.97] md:justify-self-end">
        {buttonText(product)}<span className="sr-only"> (opens {storeName(product)} in a new tab)</span>
      </a>
    </div>
  );
}

// A small version for the post's side column (beside "In this post" and Copy link), so readers can reach
// the product without scrolling to the end. Same product as the big yellow box.
export function ProductMini({ product }: { product: Product }) {
  return (
    <a href={product.url} target="_blank" rel={linkRel(product)}
      className="group grid grid-cols-[auto_1fr] items-center gap-3 rounded-3xl bg-mustard-soft p-4 transition-[translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {product.image_url ? (
        <img src={product.image_url} alt="" loading="lazy" className="h-16 w-16 rounded-xl bg-white object-cover shadow-sm transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105" />
      ) : (
        <span aria-hidden="true" className="grid h-16 w-16 place-items-center rounded-xl bg-white">
          <span className="grid w-8 gap-1"><span className="h-1.5 w-6 rounded bg-eucalyptus" /><span className="h-1 rounded bg-floor" /><span className="h-1 rounded bg-floor" /></span>
        </span>
      )}
      <span className="grid min-w-0 gap-0.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider">{labelText(product)}</span>
        <span className="font-extrabold leading-snug group-hover:underline underline-offset-4">{product.name}</span>
        <span className="text-sm">
          <b>{product.price}</b> · <span className="font-semibold text-eucalyptus">{buttonText(product)} <span aria-hidden="true" className="inline-block transition-transform duration-300 group-hover:translate-x-1">→</span></span>
        </span>
        {isAffiliate(product) && <span className="text-[11px] text-ink/70">Affiliate link</span>}
        <span className="sr-only"> (opens {storeName(product)} in a new tab)</span>
      </span>
    </a>
  );
}
