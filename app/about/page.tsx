// app/about/page.tsx  →  yoursite/about
// ✏️ This is a first draft. Rewrite it in your own words: visitors trust a real voice.
import Button from "@/components/Button";
import Prose from "@/components/Prose";

export const metadata = {
  title: "About",
  description: "Who is behind Quality Hunt and how we pick what we recommend.",
};

export default function AboutPage() {
  return (
    <Prose>
      <h1 className="text-[32px] md:text-5xl font-extrabold leading-tight">Hi, this is Quality Hunt</h1>
      <p className="text-lg">
        Quality Hunt is a small, one-person project about finding things that are actually worth it:
        outfits that work, fixes for everyday home problems, and planners that make money stuff easier.
      </p>

      <h2>How we pick finds</h2>
      <ul>
        <li>We look at what real buyers say, not only the product photos.</li>
        <li>We say why something works, and who it&apos;s for.</li>
        <li>If we wouldn&apos;t recommend it to a friend, it doesn&apos;t go on the site.</li>
      </ul>

      <h2>How the site makes money</h2>
      <p>
        Some links are affiliate links. If you buy through them, we may earn a small commission at no
        extra cost to you. We also sell our own printable planners. Read the full{" "}
        <a href="/disclosure">affiliate disclosure</a>.
      </p>

      <h2>Say hi</h2>
      <p>Questions, ideas or a find you love? Send a message.</p>
      <div>
        <Button href="/contact">Contact us</Button>
      </div>
    </Prose>
  );
}
