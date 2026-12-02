import Link from "next/link";
import Disclosure from "@/components/Disclosure";
import { SOCIAL } from "@/lib/site";

const footerLinks = [
  { href: "/about", label: "About" },
  { href: "/village", label: "Meet the village" },
  { href: "/shop", label: "Shop" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
  { href: "/disclosure", label: "Affiliate disclosure" },
];

const socials = [
  { href: SOCIAL.pinterest, label: "Pinterest" },
  { href: SOCIAL.tiktok, label: "TikTok" },
  { href: SOCIAL.facebook, label: "Facebook" },
].filter((s) => s.href !== ""); // hide any profile without a link yet

export default function Footer() {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto max-w-6xl px-4 md:px-6 py-10 grid gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/" className="font-heading font-extrabold text-lg">
            Quality Hunt
          </Link>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
              {footerLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="underline underline-offset-4 hover:text-mustard-soft">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <Disclosure tone="dark" />
        <p className="text-sm text-wall">
          © {new Date().getFullYear()} Quality Hunt
          {socials.map((s) => (
            <span key={s.label}>
              {" · "}
              <a href={s.href} target="_blank" rel="noopener" className="hover:underline underline-offset-4">
                {s.label}
              </a>
            </span>
          ))}
        </p>
      </div>
    </footer>
  );
}
