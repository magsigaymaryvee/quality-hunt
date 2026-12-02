"use client"; // the studio reacts to taps, so it runs in the browser

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Disclosure from "@/components/Disclosure";
import type { BodyShape, Look, StudioItem } from "@/lib/studio";

// Bottom to top, same order as the layer frames in your Figma model
const LAYER_ORDER = [
  "bottom", "top", "belt", "necklace", "outerwear", "scarf",
  "shoes", "bag", "wrist", "earrings", "eyewear", "hat",
];

const SHAPES: { value: BodyShape; label: string }[] = [
  { value: "hourglass", label: "Hourglass" },
  { value: "pear", label: "Pear" },
];

const HAIRS = ["long", "bob", "bun", "curly", "ponytail", "pixie"];

// Your 6 Figma skin styles, lightest to deepest. The drawings use tone 3.
const TONES = ["#F6D9C6", "#EDC3A2", "#D9A27C", "#B97F58", "#8C5A3C", "#5C3A27"];
const DRAWN_TONE = "#D9A27C";

type Props = { items: StudioItem[]; looks: Look[] };

export default function StudioClient({ items, looks }: Props) {
  const params = useSearchParams(); // reads ?shape=pear&hair=bob… from a shared link

  const [shape, setShape] = useState<BodyShape>(params.get("shape") === "pear" ? "pear" : "hourglass");
  const [hair, setHair] = useState(HAIRS.includes(params.get("hair") ?? "") ? params.get("hair")! : "long");
  const [tone, setTone] = useState(() => {
    const n = Number(params.get("tone"));
    return n >= 1 && n <= TONES.length ? n - 1 : 2;
  });
  const [wearing, setWearing] = useState<Record<string, number>>(() =>
    wearingFromIds(items, (params.get("items") ?? "").split(",").map(Number))
  );
  const [copied, setCopied] = useState(false);

  const modelSrc = useToneModel(shape, TONES[tone]);

  // Keep the address bar in step, so the link always opens this exact look
  useEffect(() => {
    const query = new URLSearchParams({
      shape,
      hair,
      tone: String(tone + 1),
      items: Object.values(wearing).join(","),
    });
    window.history.replaceState(null, "", `?${query}`);
    setCopied(false);
  }, [shape, hair, tone, wearing]);

  // Tap once to wear. Tap again to take off. A new top replaces the old top.
  function toggle(item: StudioItem) {
    setWearing((prev) => {
      const next = { ...prev };
      if (next[item.slot] === item.id) delete next[item.slot];
      else next[item.slot] = item.id;
      return next;
    });
  }

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
  }

  const available = items.filter((item) => item.drawings[shape]); // has a drawing for this shape
  const worn = LAYER_ORDER.map((slot) => available.find((item) => item.id === wearing[slot])).filter(
    (item): item is StudioItem => item !== undefined
  );
  const wornNames = worn.map((item) => item.name).join(", ");

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(260px,380px)_1fr]">
      {/* The model: layers stacked on top of each other */}
      <div className="h-fit rounded-3xl bg-wall p-3 md:sticky md:top-4">
        <div
          className="relative mx-auto aspect-[2/5] w-full max-w-[320px]"
          role="img"
          aria-label={`Model wearing ${wornNames || "the base outfit"}`}
        >
          <Layer src={`/studio/hair-back-${hair}.svg`} />
          <Layer src={modelSrc} />
          {worn.map((item) => (
            <Layer key={item.id} src={item.drawings[shape]!} />
          ))}
          <Layer src={`/studio/hair-front-${hair}.svg`} />
        </div>
      </div>

      <div className="grid content-start gap-6 rounded-3xl bg-white p-5">
        {looks.length > 0 && (
          <ChipGroup label="Ready-made looks">
            {looks.map((look) => (
              <Chip key={look.id} on={false} onClick={() => setWearing(wearingFromIds(items, look.item_ids))}>
                {look.title}
              </Chip>
            ))}
          </ChipGroup>
        )}

        <ChipGroup label="Body shape">
          {SHAPES.map((s) => (
            <Chip key={s.value} on={shape === s.value} onClick={() => setShape(s.value)}>
              {s.label}
            </Chip>
          ))}
        </ChipGroup>

        <ChipGroup label="Skin tone">
          {TONES.map((hex, i) => (
            <button
              key={hex}
              type="button"
              aria-pressed={tone === i}
              aria-label={`Skin tone ${i + 1} of ${TONES.length}`}
              onClick={() => setTone(i)}
              className={`h-11 w-11 rounded-full border-[3px] ${tone === i ? "border-ink" : "border-white"}`}
              style={{ backgroundColor: hex }}
            />
          ))}
        </ChipGroup>

        <ChipGroup label="Hair">
          {HAIRS.map((h) => (
            <Chip key={h} on={hair === h} onClick={() => setHair(h)}>
              {h[0].toUpperCase() + h.slice(1)}
            </Chip>
          ))}
        </ChipGroup>

        <div className="grid gap-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-wide">Items</h2>
            <button
              type="button"
              onClick={() => setWearing({})}
              disabled={worn.length === 0}
              className="min-h-11 rounded-full px-3 text-sm font-semibold text-eucalyptus underline disabled:text-floor disabled:no-underline"
            >
              Clear all
            </button>
          </div>
          {available.length === 0 ? (
            <p className="text-sm">No items yet. Check back soon.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {available.map((item) => {
                const isOn = wearing[item.slot] === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={isOn}
                    onClick={() => toggle(item)}
                    className={`grid gap-1 rounded-2xl border-[1.5px] p-3 text-left text-sm ${
                      isOn ? "border-eucalyptus bg-wall" : "border-floor bg-background"
                    }`}
                  >
                    <span className="font-semibold">{item.name}</span>
                    <span>{item.price_range}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-wide">Your look</h2>
            {worn.length > 0 && (
              <button type="button" onClick={copyLink} className="min-h-11 rounded-full px-3 text-sm font-semibold text-eucalyptus underline">
                Copy link to this look
              </button>
            )}
          </div>
          <p role="status" className="text-sm">{copied ? "Link copied. Paste it anywhere to share this look." : ""}</p>
          {worn.length === 0 ? (
            <p className="text-sm">Tap items to build a look.</p>
          ) : (
            <>
              <Disclosure />
              <ul className="grid gap-3">
                {worn.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-floor pb-3">
                    <div>
                      <p className="font-semibold">{item.name}</p>
                      <p className="text-sm">{item.why_it_works}</p>
                    </div>
                    <a
                      href={item.amazon_url}
                      target="_blank"
                      rel="sponsored noopener"
                      className="inline-flex min-h-11 items-center rounded-full border-[1.5px] border-ink px-4 font-semibold hover:bg-wall"
                    >
                      Check price on Amazon
                      <span className="sr-only"> for {item.name} (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// Turns a list of item ids into "what she wears in each slot" (one item per slot)
function wearingFromIds(items: StudioItem[], ids: number[]): Record<string, number> {
  const result: Record<string, number> = {};
  for (const id of ids) {
    const item = items.find((i) => i.id === id);
    if (item) result[item.slot] = item.id;
  }
  return result;
}

// Loads the model drawing and repaints her skin in the chosen tone
function useToneModel(shape: BodyShape, toneHex: string): string {
  const original = `/studio/model-${shape}.svg`;
  const [src, setSrc] = useState(original);

  useEffect(() => {
    if (toneHex === DRAWN_TONE) {
      setSrc(original);
      return;
    }
    let url = "";
    let cancelled = false;
    fetch(original)
      .then((res) => res.text())
      .then((svg) => {
        if (cancelled) return;
        const repainted = svg.replaceAll(DRAWN_TONE, toneHex).replaceAll(DRAWN_TONE.toLowerCase(), toneHex);
        url = URL.createObjectURL(new Blob([repainted], { type: "image/svg+xml" }));
        setSrc(url);
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [original, toneHex]);

  return src;
}

function Layer({ src }: { src: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" className="absolute inset-0 h-full w-full" />;
}

function ChipGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="grid gap-2">
      <h2 className="text-xs font-semibold uppercase tracking-wide">{label}</h2>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-11 rounded-full border-[1.5px] px-4 ${
        on ? "border-mustard-soft bg-mustard-soft" : "border-ink bg-white"
      }`}
    >
      {children}
    </button>
  );
}