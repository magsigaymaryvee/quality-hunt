// The two shop cards (Gumroad and Etsy). Used on the home page and the Shop page.
import { SHOPS } from "@/lib/shops";

export default function ShopDoors() {
  const doors = [
    { url: SHOPS.gumroad, name: "Gumroad", text: "Budget and money planners you can use anywhere in the world." },
    { url: SHOPS.etsy, name: "Etsy", text: "Printable planners, checklists and gift tags." },
  ].filter((door) => door.url !== ""); // hide a shop with no link yet

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {doors.map((door) => (
        <a
          key={door.name}
          href={door.url}
          target="_blank"
          rel="noopener"
          data-reveal
          className="group grid grid-cols-[auto_1fr] gap-5 items-center rounded-3xl bg-white p-5 hover:-translate-y-1 hover:shadow-lg"
        >
          <div aria-hidden="true" className="h-28 w-28 rounded-2xl bg-floor grid place-items-center">
            <div className="w-14 h-18 rounded-md bg-white shadow-sm p-1.5 grid gap-1 content-start rotate-3 transition-transform duration-300 group-hover:rotate-[10deg] group-hover:-translate-y-1.5 group-hover:scale-105">
              <span className="h-1.5 w-8 rounded bg-eucalyptus" />
              <span className="h-1 rounded bg-floor" />
              <span className="h-1 rounded bg-floor" />
              <span className="h-1 w-6 rounded bg-floor" />
            </div>
          </div>
          <div className="grid gap-1.5">
            <h3 className="text-[22px] font-extrabold group-hover:underline">{door.name} shop</h3>
            <p className="text-sm">{door.text}</p>
            <span className="text-sm font-semibold text-eucalyptus">
              Visit the {door.name} shop <span aria-hidden="true" className="inline-block transition-transform duration-300 group-hover:translate-x-1">→</span><span className="sr-only"> (opens in a new tab)</span>
            </span>
          </div>
        </a>
      ))}
    </div>
  );
}
