// components/ProductCard.tsx
// One product on the Shop page: picture, name, price and a link to its shop (opens in a new tab).
import { buttonText, labelText, isAffiliate, linkRel, storeName, type Product } from "@/lib/product-types";

export default function ProductCard({ product }: { product: Product }) {
  return (
    <a href={product.url} target="_blank" rel={linkRel(product)} data-reveal
      className="group grid content-start overflow-hidden rounded-3xl bg-white hover:-translate-y-1 hover:shadow-xl active:scale-[.98]">
      <div className="relative aspect-square overflow-hidden bg-floor">
        {product.image_url ? (
          <img src={product.image_url} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
        ) : (
          <div aria-hidden="true" className="grid h-full place-items-center">
            <div className="grid w-20 gap-1.5 rounded-lg bg-white p-2.5 shadow-sm rotate-3 transition-transform duration-300 group-hover:rotate-[8deg]">
              <span className="h-2 w-10 rounded bg-eucalyptus" />
              <span className="h-1.5 rounded bg-floor" /><span className="h-1.5 rounded bg-floor" /><span className="h-1.5 w-8 rounded bg-floor" />
            </div>
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold">{labelText(product)}</span>
      </div>
      <div className="grid gap-2 p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[19px] font-extrabold leading-snug group-hover:underline underline-offset-4">{product.name}</h3>
          <span className="shrink-0 rounded-full bg-mustard-soft px-3 py-1 text-sm font-bold">{product.price}</span>
        </div>
        <p className="text-sm">{product.blurb}</p>
        {isAffiliate(product) && <p className="text-xs text-ink/70">Affiliate link: we may earn a small commission.</p>}
        <span className="text-sm font-semibold text-eucalyptus">
          {buttonText(product)} <span aria-hidden="true" className="inline-block transition-transform duration-300 group-hover:translate-x-1">→</span>
          <span className="sr-only"> (opens {storeName(product)} in a new tab)</span>
        </span>
      </div>
    </a>
  );
}
