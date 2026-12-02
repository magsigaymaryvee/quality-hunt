// app/shop/page.tsx  →  yoursite/shop
// For now: two doors, one to Gumroad and one to Etsy.
// Later this page can show each product (that's a future week).
import GiftListBand from "@/components/GiftListBand";
import ShopDoors from "@/components/ShopDoors";

export const metadata = {
  title: "Shop",
  description: "Printable planners and budget trackers from Quality Hunt.",
};

export default function ShopPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 md:px-6 py-10 md:py-14 grid gap-10">
      <header className="grid gap-2 max-w-xl">
        <h1 className="text-[40px] md:text-[52px] font-extrabold leading-tight">Planners that do the boring part</h1>
        <p>Printable planners in two shops. Instant download.</p>
      </header>
      <ShopDoors />
      <GiftListBand />
    </div>
  );
}
