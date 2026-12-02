// app/village/page.tsx  →  yoursite/village
// "Meet the village": the little team of AI helpers behind Quality Hunt, shown as a pixel town.
// Public showcase only: no live data, no desk, no approvals. Words live in lib/village-world.ts.
import VillageWorld from "@/components/VillageWorld";
import { VILLAGE_WAITLIST_URL } from "@/lib/shops";

export const metadata = {
  title: "Meet the village",
  description: "The little village of AI helpers behind Quality Hunt, and the one real person who checks everything.",
};

const story = [
  {
    title: "It started with too many tabs",
    text: "Running Quality Hunt alone meant spotting trends, writing listings, designing pins, drafting captions, answering messages and counting the numbers, all in one day. The to-do list kept growing, and it was getting hard to keep everything honest and careful.",
  },
  {
    title: "Why a village?",
    text: "I've always loved cozy farming games like Stardew Valley, where a small town runs on neighbours who each have their own job and their own little house. So instead of a boring list of AI tools, every helper became a villager: Wren watches from the lookout tower, Juno listens at the café, Pip paints in the gallery, Bram counts in his ledger.",
  },
  {
    title: "The Mayor's rule",
    text: "A town needs a mayor, and that's me. The rule is painted over the Town Hall door: show me first, then we go. The villagers draft and suggest. Nothing leaves the village until I've read it and said yes.",
  },
  {
    title: "The town keeps growing",
    text: "It began with a handful of helpers and grew one house at a time, whenever a new job showed up. The newest neighbour is Sage, who moved into the little Web Hut to check this website every morning. Tap anyone above to hear their story.",
  },
];

const steps = [
  { title: "Helpers draft", text: "Each villager has one small job: spotting trends, drafting captions, designing pins, checking links." },
  { title: "A real person checks", text: "Nothing goes out on its own. The owner reads every draft and says yes, changes it, or says no." },
  { title: "Then it goes out", text: "Only approved work reaches the blog, the shops or social media. Honest words, no hype." },
];

export default function VillagePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 md:px-6 py-10 md:py-14 grid gap-10">
      <header className="grid gap-4 max-w-3xl">
        <span className="justify-self-start rounded-full bg-white px-3 py-1 text-xs font-medium">Behind Quality Hunt</span>
        <h1 className="text-[36px] md:text-5xl font-extrabold leading-tight tracking-tight">Meet the village</h1>
        <p className="text-lg leading-relaxed">
          Quality Hunt is run by one person, with a little village of AI helpers. Every helper has one small job,
          and every piece of work lands on the owner&apos;s desk before anyone sees it.
        </p>
      </header>

      <VillageWorld />

      {/* ✏️ The story is a first draft. Rewrite it in your own words: visitors trust a real voice. */}
      <section aria-labelledby="story-heading" className="grid gap-6 md:grid-cols-[1fr_1.2fr] items-start">
        <div data-reveal className="grid gap-3 md:sticky md:top-24">
          <span className="justify-self-start rounded-full bg-mustard-soft px-3 py-1 text-xs font-semibold">The story</span>
          <h2 id="story-heading" className="text-2xl md:text-3xl font-extrabold leading-tight">
            How a one-person shop turned into a little town
          </h2>
          <p className="text-[15px] leading-relaxed">
            Every villager started as a job on a to-do list. Now each one has a house, a name and a personality.
          </p>
        </div>
        <ol className="grid gap-4">
          {story.map((s) => (
            <li key={s.title} data-reveal className="rounded-3xl bg-white p-6 grid gap-2">
              <h3 className="text-lg font-extrabold">{s.title}</h3>
              <p className="text-[15px] leading-relaxed">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="how-heading" className="grid gap-5">
        <h2 id="how-heading" className="text-2xl md:text-3xl font-extrabold">How the village works</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} data-reveal className="rounded-3xl bg-white p-6 grid gap-2 content-start">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-eucalyptus font-heading font-extrabold text-white">{i + 1}</span>
              <h3 className="text-lg font-extrabold">{s.title}</h3>
              <p className="text-[15px] leading-relaxed">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section
        data-reveal
        aria-labelledby="waitlist-heading"
        className="grid gap-5 md:grid-cols-[1fr_auto] items-center rounded-3xl bg-ink p-6 md:p-10 text-white"
      >
        <div className="grid gap-3">
          <h2 id="waitlist-heading" className="text-2xl md:text-3xl font-extrabold">Want a village like this for your shop?</h2>
          <p className="text-[15px] leading-relaxed text-white/85 max-w-2xl">
            People keep asking how this was made, so we&apos;re putting together a guide. Join the waitlist on Gumroad
            and you&apos;ll hear first when it&apos;s ready.
          </p>
          <p className="text-xs text-white/60">Sign-ups happen on Gumroad. This site doesn&apos;t collect your email.</p>
          <p className="text-xs text-white/60">
            The village is our own pixel art, inspired by cozy farming games. Quality Hunt isn&apos;t connected to
            Stardew Valley or its makers.
          </p>
        </div>
        <a
          href={VILLAGE_WAITLIST_URL}
          target="_blank"
          rel="noopener"
          className="justify-self-start md:justify-self-end inline-flex items-center min-h-12 px-6 rounded-full bg-mustard font-semibold text-ink hover:bg-mustard-soft transition-[background-color,translate,box-shadow,scale] duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[.97]"
        >
          Join the waitlist<span className="sr-only"> on Gumroad (opens in a new tab)</span>
        </a>
      </section>
    </div>
  );
}
