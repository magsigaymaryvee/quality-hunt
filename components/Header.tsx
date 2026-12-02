"use client"; // this part reacts to taps, so it runs in the browser

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { STUDIO_OPEN } from "@/lib/features";
import { FREE_GIFT_LIST_URL } from "@/lib/shops";

const allLinks = [
  { href: "/", label: "Home" },
  { href: "/blog", label: "Blog" },
  { href: "/shop", label: "Shop" },
  { href: "/style-studio", label: "Style Studio" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

// Style Studio is paused, so its link hides until STUDIO_OPEN is true
const links = allLinks.filter((link) => STUDIO_OPEN || link.href !== "/style-studio");

export default function Header() {
  const [open, setOpen] = useState(false); // is the phone menu open?
  const pathname = usePathname() ?? "/";
  const isCurrent = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  // The header stays on top while you scroll and gets a soft shadow once the page moves
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 border-b border-floor bg-white/90 backdrop-blur-md transition-shadow duration-300 ${
        scrolled ? "shadow-[0_8px_24px_-14px_rgba(27,42,40,0.45)]" : ""
      }`}
    >
      <div className="mx-auto max-w-6xl flex items-center justify-between gap-4 px-4 md:px-6 h-16">
        <Link href="/" className="group flex items-center gap-2 font-heading font-extrabold text-lg">
          <Image
            src="/logo/logo-icon.svg"
            alt=""
            width={32}
            height={32}
            data-logo-target
            className="transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110"
          />
          Quality Hunt
        </Link>

        <div className="flex items-center gap-2 md:gap-8">
          <nav
            id="site-menu"
            aria-label="Main"
            className={`${open ? "block" : "hidden"} md:block absolute md:static top-16 left-0 right-0 z-20 bg-white md:bg-transparent border-b md:border-0 border-floor`}
          >
            <ul className="flex flex-col md:flex-row md:gap-6 p-2 md:p-0">
              {links.map((link) => {
                const current = isCurrent(link.href);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => setOpen(false)}
                      aria-current={current ? "page" : undefined}
                      // a line under the link that slides in on hover and stays under the current page
                      className={`relative block px-2 py-3 md:px-0 md:py-1 text-[15px] font-medium transition-colors hover:text-eucalyptus md:after:absolute md:after:inset-x-0 md:after:-bottom-0.5 md:after:h-0.5 md:after:rounded-full md:after:bg-eucalyptus md:after:origin-left md:after:transition-transform md:after:duration-300 md:hover:after:scale-x-100 ${
                        current ? "text-eucalyptus md:after:scale-x-100" : "md:after:scale-x-0"
                      }`}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <a
            href={FREE_GIFT_LIST_URL}
            target="_blank"
            rel="noopener"
            className="hidden sm:inline-flex items-center min-h-11 px-5 rounded-full bg-mustard font-semibold text-ink text-[15px] hover:bg-mustard-soft transition-[background-color,translate,box-shadow,scale] duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[.97]"
          >
            Free gift list<span className="sr-only"> (opens in a new tab)</span>
          </a>

          <button
            type="button"
            className="md:hidden h-11 w-11 grid place-items-center rounded-full text-2xl"
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen(!open)}
          >
            {open ? "✕" : "☰"}
          </button>
        </div>
      </div>
    </header>
  );
}
