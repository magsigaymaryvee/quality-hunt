// app/disclosure/page.tsx  →  yoursite/disclosure
// Written for ALL affiliate programs, not only Amazon, so it still fits when you join more.
import Prose from "@/components/Prose";

export const metadata = {
  title: "Affiliate disclosure",
  description: "How Quality Hunt earns money from links.",
};

export default function DisclosurePage() {
  return (
    <Prose>
      <h1 className="text-[32px] md:text-5xl font-extrabold leading-tight">Affiliate disclosure</h1>
      <p>Last updated: November 30, 2026</p>

      <p>
        Quality Hunt is supported by its readers. Some links on this site are affiliate links. When you
        click one and buy something, we may earn a commission. It costs you nothing extra.
      </p>

      <h2>Amazon</h2>
      <p>As an Amazon Associate I earn from qualifying purchases.</p>

      <h2>Other programs</h2>
      <p>
        We may also join other affiliate programs and shops. The same rule applies: a commission for us,
        no extra cost for you.
      </p>

      <h2>Our own products</h2>
      <p>
        Planners and printables on our Gumroad and Etsy shops are made by us. When we link to them,
        we&apos;re recommending our own work.
      </p>

      <h2>Our promise</h2>
      <ul>
        <li>A commission never decides what we recommend.</li>
        <li>Prices and stock can change, so always check the shop before you buy.</li>
        <li>Buy links are marked, and this note shows before them.</li>
      </ul>

      <p>Questions? <a href="/contact">Send us a message</a>.</p>
    </Prose>
  );
}
