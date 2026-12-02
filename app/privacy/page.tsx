// app/privacy/page.tsx  →  yoursite/privacy
// ⚠️ A plain starter policy, not legal advice. Update it when you add analytics, an email list,
// or anything else that collects information.
import Prose from "@/components/Prose";

export const metadata = {
  title: "Privacy",
  description: "What Quality Hunt collects and why.",
};

export default function PrivacyPage() {
  return (
    <Prose>
      <h1 className="text-[32px] md:text-5xl font-extrabold leading-tight">Privacy policy</h1>
      <p>Last updated: December 2, 2026</p>

      <p className="text-lg">
        Short version: you can read this whole site without telling us anything. We only get your name
        and email if you choose to send us a message.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <b>Contact form:</b> your name, email and message, only when you send one. We use them to
          reply to you, nothing else.
        </li>
        <li>
          <b>Basic server logs:</b> our host (Cloudflare) may keep short-term technical logs, like IP
          addresses, to keep the site safe and working.
        </li>
      </ul>

      <h2>What we don&apos;t collect</h2>
      <ul>
        <li>No payments: we don&apos;t sell anything on this site, so we never see card or bank details.</li>
        <li>No accounts or passwords for visitors.</li>
        <li>No ad trackers or analytics, and no cookies for visitors.</li>
        <li>We don&apos;t sell or share your information with anyone.</li>
      </ul>
      <p>Please don&apos;t send passwords, card numbers or other private details in a message.</p>

      <h2>Pictures and links from other sites</h2>
      <p>
        Some product photos load from the shop that sells them (for example Amazon). When you click a
        link to Amazon, Etsy, Gumroad or another shop, that shop may use cookies to know you came from
        us. Their own privacy policies apply there.
      </p>

      <h2>How long we keep messages</h2>
      <p>Contact messages are deleted automatically after 12 months.</p>

      <h2>Children</h2>
      <p>This site is meant for adults. We don&apos;t knowingly collect information from children under 13.</p>

      <h2>Your choices</h2>
      <p>
        Want us to delete your message, or see what we have? <a href="/contact">Contact us</a> and we&apos;ll
        do it.
      </p>
    </Prose>
  );
}
