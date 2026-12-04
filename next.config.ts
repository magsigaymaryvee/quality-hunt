import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Content Security Policy: the list of places this site is allowed to load things from.
// If someone ever sneaks a bad script into a page, the browser refuses to run code from anywhere else.
const csp = [
  "default-src 'self'",
  // React needs small inline scripts to start the page. (Dev mode also needs eval for its error overlay.)
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Pictures may come from any https site (Amazon product photos, post covers), plus Style Studio's own drawings
  "img-src 'self' https: data: blob:",
  "font-src 'self'", // fonts are served from this site, not Google
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`, // dev mode's live reload uses a websocket
  "worker-src 'self' blob:", // the framework starts small background helpers from this site's own code
  "media-src 'self' blob:", // the Social kit plays back the videos it makes in the browser
  // Only YouTube's privacy-enhanced player may appear inside a page (videos in blog posts). Nothing else.
  "frame-src https://www.youtube-nocookie.com",
  "frame-ancestors 'none'", // no other site can show this site inside a frame (stops click-jacking)
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'", // forms can only send to this site
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  // Browsers only ever use HTTPS for this site after the first visit (ignored on localhost)
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The Savings Challenge app is plain files in public/savings/; send its short link to its page
  async redirects() {
    // ("/savings/" first loses its slash through the site's usual rule, then lands here)
    return [{ source: "/savings", destination: "/savings/index.html", permanent: false }];
  },
  async headers() {
    return [
      // Every page and file, except uploaded drawings: that route sends its own, stricter rule
      // ("never run anything"), and this general one must not replace it.
      { source: "/((?!api/drawings/).*)", headers: securityHeaders },
    ];
  },
};

export default nextConfig;
