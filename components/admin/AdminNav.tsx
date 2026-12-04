"use client"; // needs to know which page you're on, so it runs in the browser

import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { href: "/admin", label: "Dashboard", icon: "M4 13h6V4H4v9Zm0 7h6v-4H4v4Zm10 0h6v-9h-6v9Zm0-16v4h6V4h-6Z" },
  { href: "/admin/plan", label: "This month", icon: "M5 5h14v15H5V5Zm0 5h14M9 3v4m6-4v4m-6 8 2 2 4-4" },
  { href: "/admin/village", label: "Village", icon: "M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6" },
  { href: "/admin/posts", label: "Posts", icon: "M6 3h9l4 4v14H6V3Zm9 0v4h4M9 11h7M9 14h7M9 17h4" },
  { href: "/admin/items", label: "Items", icon: "M4 11V4h7l9 9-7 7-9-9Zm4-4h.01" },
  { href: "/admin/products", label: "Products & links", icon: "M6 8h12l-1 12H7L6 8Zm3 0V6a3 3 0 0 1 6 0v2" },
  { href: "/admin/messages", label: "Messages", icon: "M4 6h16v12H4V6Zm0 0 8 7 8-7" },
];

export default function AdminNav({ newMessages }: { newMessages: number }) {
  const pathname = usePathname() ?? "/admin";
  const isCurrent = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <nav aria-label="Admin">
      <ul className="flex md:grid gap-1 overflow-x-auto">
        {nav.map((link) => {
          const current = isCurrent(link.href);
          return (
            <li key={link.href} className="shrink-0">
              <Link
                href={link.href}
                aria-current={current ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 min-h-11 text-[15px] font-medium transition-colors ${
                  current ? "bg-white text-ink" : "text-wall hover:bg-white/10"
                }`}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
                  <path d={link.icon} />
                </svg>
                {link.label}
                {link.href === "/admin/messages" && newMessages > 0 && (
                  <span className="ml-auto rounded-full bg-mustard px-2 text-xs font-semibold text-ink">
                    {newMessages}<span className="sr-only"> new</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
