"use client"; // the village moves and reacts to taps, so it runs in the browser

import { useEffect, useRef, useState } from "react";
import { VILLAGER_STORIES } from "@/lib/village-stories";

type Villager = { id: string; name: string; role: string; lines: string[]; pic: string };
type Running = { select: (id: string | null) => void; stop: () => void };

// The pixel village from the Quality Hunt workshop, public version.
// Drawing code lives in lib/village-world.ts (no private data there).
export default function VillageWorld() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const running = useRef<Running | null>(null);
  const [people, setPeople] = useState<Villager[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [line, setLine] = useState(0);
  const [tag, setTag] = useState<{ label: string; x: number; y: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    import("@/lib/village-world").then(({ villagers, startVillage }) => {
      if (cancelled || !canvas.current) return;
      setPeople(villagers());
      running.current = startVillage(canvas.current, {
        calm: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        onPick: (id: string) => pick(id),
        onHover: (label: string | null, x: number, y: number) => setTag(label ? { label, x, y } : null),
      });
    });
    return () => {
      cancelled = true;
      running.current?.stop();
    };
  }, []);

  // picking the same villager again moves on to their next line
  function pick(id: string) {
    setPicked((prev) => {
      setLine((n) => (prev === id ? n + 1 : 0));
      return id;
    });
    running.current?.select(id);
  }

  const who = people.find((p) => p.id === picked);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_300px] items-start">
      <div className="relative overflow-hidden rounded-3xl border-4 border-ink bg-ink shadow-[0_18px_40px_-20px_rgba(27,42,40,0.6)]">
        <canvas
          ref={canvas}
          width={480}
          height={300}
          className="block w-full h-auto [image-rendering:pixelated]"
          role="img"
          aria-label="A pixel-art village where the Quality Hunt helpers walk around their houses. Use the villager buttons below to meet each one."
        />
        {tag && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-md bg-ink/90 px-2 py-1 text-xs font-semibold text-white whitespace-nowrap"
            style={{ left: `${tag.x}%`, top: `calc(${tag.y}% - 12px)` }}
          >
            {tag.label}
          </div>
        )}
      </div>

      {/* who you're talking to */}
      <div aria-live="polite" className="rounded-3xl bg-white p-5 grid gap-3 min-h-52 content-start">
        {who ? (
          <>
            <div className="flex items-center gap-3">
              <img src={who.pic} alt="" width={72} height={72} className="h-18 w-18 rounded-2xl bg-wall [image-rendering:pixelated]" />
              <div>
                <h3 className="text-xl font-extrabold">{who.name}</h3>
                <p className="text-sm text-eucalyptus font-medium">{who.role}</p>
              </div>
            </div>
            <p key={`${who.id}-${line}`} className="qh-rise-in rounded-2xl bg-background p-4 text-[15px] leading-relaxed">
              “{who.lines[line % who.lines.length]}”
            </p>
            {VILLAGER_STORIES[who.id] && (
              <p className="text-sm leading-relaxed text-ink/80">
                <span className="font-semibold text-ink">Their story: </span>
                {VILLAGER_STORIES[who.id]}
              </p>
            )}
            <button
              type="button"
              onClick={() => pick(who.id)}
              className="justify-self-start text-sm font-semibold text-eucalyptus hover:underline"
            >
              Say hi again →
            </button>
          </>
        ) : (
          <>
            <h3 className="text-xl font-extrabold">Say hi to someone</h3>
            <p className="text-[15px] leading-relaxed">
              Tap a villager or their house in the village, or pick a name below. Each helper will tell you what they do.
            </p>
          </>
        )}
      </div>

      {/* every villager as a button, so it works with a keyboard too */}
      <ul className="lg:col-span-2 flex flex-wrap gap-2" aria-label="Villagers">
        {people.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => pick(p.id)}
              aria-pressed={picked === p.id}
              className={`flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm font-semibold transition-[background-color,translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                picked === p.id ? "bg-mustard text-ink" : "bg-white text-ink hover:bg-mustard-soft"
              }`}
            >
              <img src={p.pic} alt="" width={28} height={28} className="h-7 w-7 rounded-full bg-wall [image-rendering:pixelated]" />
              {p.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
