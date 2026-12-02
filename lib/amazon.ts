// lib/amazon.ts
// Which product links the shop accepts: Amazon affiliate links from ANY of your
// Amazon Associates accounts, in any Amazon country store.

// Short links made by SiteStripe (they carry your tracking ID inside them)
// (link.amazon is the newer SiteStripe format; Amazon owns the whole .amazon ending)
const SHORT_HOSTS = ["amzn.to", "amzn.eu", "amzn.asia", "a.co", "link.amazon"];

// Amazon's own stores, e.g. amazon.com, amazon.co.uk, amazon.com.au, amazon.ca
const STORE_HOST = /^(www\.|smile\.)?amazon\.(com|ca|com\.mx|com\.br|co\.uk|de|fr|it|es|nl|se|pl|com\.be|com\.tr|ae|sa|eg|in|sg|co\.jp|com\.au)$/;

/** true for any Amazon store or Amazon short-link address */
export function isAmazonHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return SHORT_HOSTS.includes(host) || STORE_HOST.test(host);
}

// Accepts:  https://amzn.to/xxxx                      (SiteStripe short link, any account)
//           https://www.amazon.com/...?tag=yourid-20  (full link with any tracking ID)
export function checkAmazonLink(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return "That isn't a full link. It should start with https://";
  }
  if (url.protocol !== "https:") return "The link must start with https://";
  const host = url.hostname.toLowerCase();
  if (SHORT_HOSTS.includes(host)) return null;
  if (STORE_HOST.test(host)) {
    if (url.searchParams.get("tag")) return null;
    return "This Amazon link has no tracking ID (tag=…), so it wouldn't earn you anything. Copy it from SiteStripe instead.";
  }
  return `"${host}" isn't an Amazon link. Paste the link from SiteStripe (link.amazon/…, amzn.to/… or amazon…?tag=…).`;
}
