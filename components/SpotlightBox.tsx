// components/SpotlightBox.tsx
// The big yellow box on a page: the product you ticked in admin → Products, or the free gift list
// when no product is ticked yet. Server only (asks the database). Wrap it in <Suspense>.
import ProductSpotlight from "@/components/ProductSpotlight";
import { FREE_GIFT_LIST, getSpotlightProduct } from "@/lib/products";

export default async function SpotlightBox() {
  const product = await getSpotlightProduct();
  return <ProductSpotlight product={product ?? FREE_GIFT_LIST} />;
}
