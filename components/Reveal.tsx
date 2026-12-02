"use client"; // watches the page as you scroll, so it runs in the browser

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

// Anything marked data-reveal fades up into place the first time it scrolls into view.
// - On the very first load, things already on screen are shown straight away (no flash).
// - When you move to another page, the cards on screen fade in one after another.
// - Content that streams in later (e.g. "Latest finds") is picked up too.
// - People who ask their device for less motion see everything as normal, no animation.
// The look of the animation lives in app/globals.css ("Scroll reveal").
export default function Reveal() {
  const pathname = usePathname();
  const firstLoad = useRef(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const html = document.documentElement;
    const watched = new WeakSet<Element>();

    const io = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
          .forEach((e, i) => {
            const el = e.target as HTMLElement;
            el.style.setProperty("--reveal-delay", `${Math.min(i, 5) * 80}ms`);
            el.setAttribute("data-in", ""); // an attribute, not a class, so React hydration doesn't see a mismatch
            io.unobserve(el);
          });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.08 },
    );

    const scan = (showWhatsOnScreen: boolean) => {
      document.querySelectorAll<HTMLElement>("[data-reveal]:not([data-in])").forEach((el) => {
        if (watched.has(el)) return;
        watched.add(el);
        if (showWhatsOnScreen) {
          const r = el.getBoundingClientRect();
          if (r.top < window.innerHeight && r.bottom > 0) {
            el.setAttribute("data-in", ""); // an attribute, not a class, so React hydration doesn't see a mismatch
            return;
          }
        }
        io.observe(el);
      });
    };

    scan(firstLoad.current);
    firstLoad.current = false;
    html.classList.add("reveal-ready");

    const mo = new MutationObserver(() => scan(false));
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);

  return null;
}
