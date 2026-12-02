"use client"; // plays an animation in the browser

import { useEffect, useRef, useState } from "react";

// The first-visit entrance (about 3 seconds, no skip button):
// on a dark, starry stage a magpie flies in carrying the box, drops it
// (shadow grows, dust puffs), the cat pops out and looks around, the name
// appears, then the dark closes into the logo spot in the top bar while the
// cat-in-a-box lands there.
//
// It only shows when the little script in app/layout.tsx has set
// <html data-entrance>: only on the HOME page, every time it's opened or reloaded.
// Other pages (blog posts, shop, admin…) never show it, and moving around with the menu doesn't replay it.

// Runs in <head> before the page paints, so the page never flashes before the entrance.
export const entranceScript = `try{if(location.pathname==='/')document.documentElement.setAttribute('data-entrance','')}catch(e){}`;

type KF = Keyframe[];
// "play" steps hold their starting look until they begin; "then" steps only apply once they start
const play = (el: Element | null, frames: KF, start: number, duration: number, easing = "ease-out") =>
  el?.animate(frames, { delay: start, duration, easing, fill: "both" });
const then = (el: Element | null, frames: KF, start: number, duration: number, easing = "ease-out") =>
  el?.animate(frames, { delay: start, duration, easing, fill: "forwards" });

// fixed positions (no randomness, so the server and browser draw the same thing)
const STARS: [number, number, number][] = [
  [8, 12, 2], [18, 30, 1.5], [27, 8, 1.5], [41, 20, 2], [57, 6, 1.5], [66, 24, 1.5], [78, 10, 2], [90, 22, 1.5],
  [12, 48, 1.5], [88, 44, 2], [6, 78, 1.5], [94, 74, 1.5], [22, 90, 2], [76, 88, 1.5],
];
const DUST = [-150, -120, -95, -60, -30, -10];

// a soft moonlit rim so the near-black magpie and cat read on the dark stage
const RIM = "drop-shadow(0 0 1.2px rgba(241,243,240,.75)) drop-shadow(0 0 10px rgba(240,207,122,.22))";

export default function Entrance() {
  const [gone, setGone] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const stage = root.current;
    if (!stage || !html.hasAttribute("data-entrance")) {
      setGone(true);
      return;
    }

    const q = (s: string) => stage.querySelector(s);
    const qa = (s: string) => Array.from(stage.querySelectorAll(s));
    const finish = () => {
      html.removeAttribute("data-entrance");
      setGone(true);
    };

    // People who ask their device for less motion get a short, calm fade.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      qa(".qe-hide-calm").forEach((n) => ((n as HTMLElement).style.display = "none"));
      (q(".qe-logo") as HTMLElement).style.transform = "none";
      (q(".qe-cat") as HTMLElement).style.transform = "none";
      play(stage, [{ opacity: 1 }, { opacity: 0 }], 300, 500, "ease-in-out")?.finished.then(finish, finish);
      return;
    }

    const logo = q(".qe-logo") as HTMLElement;
    logo.style.transform = "none";
    const r = logo.getBoundingClientRect();
    logo.style.transform = "translate(-70vw, -34vh)";
    const target = document.querySelector("[data-logo-target]")?.getBoundingClientRect();
    const W = window.innerWidth,
      H = window.innerHeight,
      vw = W / 100,
      vh = H / 100;

    // ---- 0–0.4s: stars and a glint come out
    qa(".qe-star").forEach((s, i) => {
      play(s, [{ opacity: 0 }, { opacity: 0.8 }], 60 + i * 25, 300);
      s.animate([{ opacity: 0.8 }, { opacity: 0.25 }, { opacity: 0.8 }], { delay: 400 + i * 70, duration: 900, iterations: 3, easing: "ease-in-out", composite: "replace" });
    });
    play(q(".qe-glint"), [{ opacity: 0, transform: "scale(.2) rotate(0deg)" }, { opacity: 1, transform: "scale(1.5) rotate(90deg)" }, { opacity: 0.9, transform: "scale(1) rotate(135deg)" }], 0, 450);

    // ---- 0.2–1.15s: magpie swoops in on a gentle arc, carrying the box
    const path = (dy = 0) => [
      { transform: `translate(${-70 * vw}px, ${-34 * vh + dy}px)` },
      { transform: `translate(${-38 * vw}px, ${-20 * vh + dy}px)`, offset: 0.45 },
      { transform: `translate(${-12 * vw}px, ${-30 * vh + dy}px)`, offset: 0.8 },
      { transform: `translate(0px, ${-27 * vh + dy}px)` },
    ];
    const magpie = q(".qe-magpie");
    play(magpie, path(), 200, 950, "ease-in-out");
    then(magpie, [{ transform: `translate(0px, ${-27 * vh}px)` }, { transform: `translate(${10 * vw}px, ${-38 * vh}px)` }], 1150, 350, "ease-out");
    then(magpie, [{ transform: `translate(${10 * vw}px, ${-38 * vh}px)` }, { transform: `translate(${75 * vw}px, ${-60 * vh}px)` }], 1500, 550, "ease-in");
    const flap = (o: number) => [{ opacity: o }, { opacity: o, offset: 0.5 }, { opacity: 1 - o, offset: 0.5 }, { opacity: 1 - o }];
    q(".qe-wings-up")?.animate(flap(1), { duration: 260, iterations: 8 });
    q(".qe-wings-down")?.animate(flap(0), { duration: 260, iterations: 8 });

    // the box hangs from its feet and swings like a pendulum
    play(
      logo,
      path().map((k, i) => ({ ...k, transform: `${k.transform} rotate(${[-10, 7, -5, 2][i]}deg)` })),
      200,
      950,
      "ease-in-out",
    );

    // ---- 1.15–1.55s: dropped — it speeds up as it falls, its shadow grows
    then(
      logo,
      [
        { transform: `translate(0px, ${-27 * vh}px) rotate(2deg) scale(1, 1)` },
        { transform: "translate(0px, 0px) rotate(0deg) scale(.94, 1.06)", offset: 0.9 },
        { transform: "translate(0px, 0px) rotate(0deg) scale(1.14, .86)" },
      ],
      1150,
      420,
      "cubic-bezier(.55,0,1,.45)",
    );
    then(logo, [{ transform: "translate(0px, 0px) scale(1.14, .86)" }, { transform: "translate(0px, 0px) scale(.97, 1.03)", offset: 0.5 }, { transform: "translate(0px, 0px) scale(1, 1)" }], 1570, 260);
    play(q(".qe-shadow"), [{ opacity: 0, transform: "scale(.25)" }, { opacity: 0.55, transform: "scale(1)" }], 300, 1270, "ease-in");

    // ---- 1.57s: impact — a tiny shake, dust puffs, flaps burst, cat springs out
    then(q(".qe-shake"), [{ transform: "translate(0,0)" }, { transform: "translate(-3px,2px)" }, { transform: "translate(3px,-1px)" }, { transform: "translate(-1px,1px)" }, { transform: "translate(0,0)" }], 1570, 180, "linear");
    qa(".qe-dust").forEach((d, i) => {
      const a = (DUST[i] * Math.PI) / 180,
        side = i % 2 ? 1 : -1,
        dist = 0.32;
      then(
        d,
        [
          { opacity: 0.9, transform: "translate(0,0) scale(.4)" },
          { opacity: 0, transform: `translate(calc(var(--qe-l) * ${(side * Math.abs(Math.cos(a)) * dist).toFixed(3)}), calc(var(--qe-l) * ${(Math.sin(a) * dist * 0.35).toFixed(3)})) scale(1.6)` },
        ],
        1570,
        520,
      );
    });
    play(q(".qe-flap-l"), [{ transform: "scale(0) rotate(20deg)" }, { transform: "scale(1.2) rotate(-6deg)" }, { transform: "scale(1) rotate(0deg)" }], 1580, 300);
    play(q(".qe-flap-r"), [{ transform: "scale(0) rotate(-20deg)" }, { transform: "scale(1.2) rotate(6deg)" }, { transform: "scale(1) rotate(0deg)" }], 1580, 300);
    play(
      q(".qe-cat"),
      [
        { transform: "translateY(60px) scale(1, 1)" },
        { transform: "translateY(-18px) scale(.94, 1.12)", offset: 0.42 },
        { transform: "translateY(4px) scale(1.04, .96)", offset: 0.72 },
        { transform: "translateY(0px) scale(1, 1)" },
      ],
      1590,
      520,
    );
    play(q(".qe-tail"), [{ opacity: 0, transform: "rotate(-30deg)" }, { opacity: 1, transform: "rotate(8deg)", offset: 0.6 }, { opacity: 1, transform: "rotate(0deg)" }], 1640, 420);
    play(q(".qe-glow"), [{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "scale(1)" }], 1590, 500);

    // ---- 1.85–2.5s: rays, the cat looks around, monocle sparkle, the name
    play(q(".qe-rays"), [{ opacity: 0, transform: "rotate(-30deg) scale(.5)" }, { opacity: 0.32, transform: "rotate(0deg) scale(1)" }], 1800, 500);
    then(q(".qe-rays"), [{ transform: "rotate(0deg) scale(1)" }, { transform: "rotate(12deg) scale(1.05)" }], 2300, 600, "linear");
    play(q(".qe-eyes"), [{ transform: "translateX(0)" }, { transform: "translateX(-5px)", offset: 0.25 }, { transform: "translateX(-5px)", offset: 0.4 }, { transform: "translateX(5px)", offset: 0.65 }, { transform: "translateX(5px)", offset: 0.8 }, { transform: "translateX(0)" }], 1950, 600, "ease-in-out");
    play(q(".qe-sparkle"), [{ opacity: 0, transform: "scale(0) rotate(0deg)" }, { opacity: 1, transform: "scale(1.4) rotate(45deg)" }, { opacity: 1, transform: "scale(1) rotate(90deg)" }], 2200, 320);
    play(q(".qe-name"), [{ opacity: 0, transform: "translateY(10px)", letterSpacing: "0.2em" }, { opacity: 1, transform: "translateY(0)", letterSpacing: "0.04em" }], 1950, 450);

    // ---- 2.6–3.25s: everything closes into the logo spot in the top bar
    const tx = target && target.width > 0 ? target.left + target.width / 2 : W / 2;
    const ty = target && target.width > 0 ? target.top + target.height / 2 : 32;
    const s = target && target.width > 0 ? target.width / r.width : 0.2;
    // the box shrinks from its bottom edge, so lift it by the space the shrink opens up
    const end = `translate(${tx - (r.left + r.width / 2)}px, ${ty - (r.top + r.height / 2) - ((1 - s) * r.height) / 2}px) scale(${s})`;
    then(logo, [{ transform: "translate(0px, 0px) scale(1)" }, { transform: "translate(0px, -12px) scale(1.06)", offset: 0.18 }, { transform: end }], 2600, 620, "cubic-bezier(.5,0,.25,1)");
    qa(".qe-fade-out").forEach((el) => then(el, [{ opacity: 1 }, { opacity: 0 }], 2550, 220, "ease-in"));
    const big = Math.hypot(Math.max(tx, W - tx), Math.max(ty, H - ty)) + 20;
    then(q(".qe-bg"), [{ clipPath: `circle(${big}px at ${tx}px ${ty}px)` }, { clipPath: `circle(${big * 0.55}px at ${tx}px ${ty}px)`, offset: 0.35 }, { clipPath: `circle(0px at ${tx}px ${ty}px)` }], 2650, 600, "cubic-bezier(.6,0,.4,1)")?.finished.then(finish, finish);
  }, []);

  if (gone) return null;

  const L = (k: number) => `calc(var(--qe-l) * ${k})`;
  const at = { left: "50%", top: "58%" } as const;

  return (
    <div ref={root} className="qh-entrance fixed inset-0 z-[100] overflow-hidden" aria-hidden="true">
      <div className="qe-bg absolute inset-0" style={{ background: "radial-gradient(circle at 50% 58%, #2A403C 0%, #1B2A28 42%, #0F1817 100%)" }}>
        {STARS.map(([x, y, d], i) => (
          <span key={i} className="qe-star qe-fade-out qe-hide-calm absolute rounded-full bg-mustard-soft opacity-0" style={{ left: `${x}%`, top: `${y}%`, width: d * 2, height: d * 2 }} />
        ))}
        <svg className="qe-glint qe-fade-out qe-hide-calm absolute left-[12%] top-[14%] h-4 w-4 opacity-0" viewBox="-10 -10 20 20">
          <path d="M0 -10L2 -2L10 0L2 2L0 10L-2 2L-10 0L-2 -2Z" fill="#E2A93B" />
        </svg>
      </div>

      <div className="qe-shake absolute inset-0">
        {/* warm glow and rays behind the box once the cat is out */}
        <div className="qe-glow qe-fade-out qe-hide-calm absolute rounded-full opacity-0" style={{ ...at, width: L(2.4), height: L(2.4), marginLeft: L(-1.2), marginTop: L(-1.2), background: "radial-gradient(circle, rgba(240,207,122,.28) 0%, rgba(240,207,122,0) 62%)" }} />
        <svg className="qe-rays qe-fade-out qe-hide-calm absolute opacity-0" style={{ ...at, width: L(2.3), height: L(2.3), marginLeft: L(-1.15), marginTop: L(-1.15) }} viewBox="-100 -100 200 200">
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d={i % 2 ? "M-3 0 L0 -70 L3 0 Z" : "M-4.5 0 L0 -100 L4.5 0 Z"} fill="#F0CF7A" transform={`rotate(${i * 30 + 15})`} />
          ))}
        </svg>

        {/* ground shadow and dust where the box lands */}
        <div className="qe-shadow qe-fade-out qe-hide-calm absolute rounded-[50%] bg-black opacity-0" style={{ ...at, width: L(0.8), height: L(0.09), marginLeft: L(-0.4), marginTop: L(0.41), filter: "blur(4px)" }} />
        {DUST.map((_, i) => (
          <span key={i} className="qe-dust qe-hide-calm absolute rounded-full opacity-0" style={{ ...at, width: L(0.07), height: L(0.07), marginLeft: L(-0.035), marginTop: L(0.4), background: "#C7D6CF" }} />
        ))}

        {/* the box with the cat (same drawing as the logo, split into parts) */}
        <svg className="qe-logo absolute" style={{ ...at, width: "var(--qe-l)", height: "var(--qe-l)", marginLeft: L(-0.5), marginTop: L(-0.5), transformOrigin: "50% 100%", transform: "translate(-70vw, -34vh)", filter: RIM }} viewBox="0 0 240 240" fill="none">
          <g className="qe-fade-out">
            <path className="qe-tail qe-hide-calm" style={{ opacity: 0, transformBox: "fill-box", transformOrigin: "0% 100%" }} d="M196 196C226 194 232 156 210 146" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" stroke="#1B2A28" />
            <path className="qe-flap-l qe-hide-calm" style={{ transformBox: "fill-box", transformOrigin: "100% 100%", transform: "scale(0)" }} d="M40 132L10 112L30 98L66 132H40Z" fill="#9E4931" />
            <path className="qe-flap-r qe-hide-calm" style={{ transformBox: "fill-box", transformOrigin: "0% 100%", transform: "scale(0)" }} d="M200 132L230 112L210 98L174 132H200Z" fill="#9E4931" />
          </g>
          <g className="qe-cat" style={{ transformBox: "fill-box", transformOrigin: "50% 100%", transform: "translateY(60px)" }}>
            <path d="M58 134C58 104 64 86 72 74L68 38L98 60C112.667 56 127.333 56 142 60L172 38L168 74C176 86 182 104 182 134H58Z" fill="#1B2A28" />
            <path d="M74 52L76 68L88 60L74 52Z" fill="#B4553A" />
            <path d="M166 52L164 68L152 60L166 52Z" fill="#B4553A" />
            <g className="qe-eyes">
              <circle cx="96" cy="102" r="11" fill="white" strokeWidth="4" stroke="#E2A93B" />
              <circle cx="96" cy="102" r="5" fill="#1B2A28" />
              <circle cx="146" cy="102" r="6" fill="#F0CF7A" />
              <path d="M96 115C98 124 104 128 108 132" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" stroke="#E2A93B" />
              <path className="qe-sparkle qe-hide-calm" style={{ opacity: 0, transformBox: "fill-box", transformOrigin: "50% 50%" }} d="M84 82L87.5 92L98 95.5L87.5 99L84 109L80.5 99L70 95.5L80.5 92Z" fill="white" />
            </g>
          </g>
          <rect x="40" y="130" width="160" height="90" rx="8" fill="#B4553A" />
          <rect x="40" y="156" width="160" height="12" fill="#E2A93B" />
          <path d="M120 172L131 184L120 196L109 184L120 172Z" fill="#F0CF7A" />
        </svg>

        {/* the name, under the box */}
        <p className="qe-name qe-fade-out qe-hide-calm absolute w-[90vw] text-center font-heading font-extrabold text-background opacity-0" style={{ ...at, marginLeft: "-45vw", marginTop: L(0.62), fontSize: "clamp(22px, 6vw, 34px)" }}>
          Quality Hunt
        </p>

        {/* the magpie: feet line up with the top of the box */}
        <div className="qe-magpie qe-hide-calm absolute" style={{ ...at, width: L(0.75), height: L(0.6), marginLeft: L(-0.41), marginTop: L(-0.63), transform: "translate(-70vw, -34vh)", filter: RIM }}>
          <svg className="qe-wings-up absolute inset-0 h-full w-full" viewBox="0 0 200 160" fill="none">
            <MagpieBody />
            <path d="M82 90C76 54 104 22 138 14C142 48 126 80 106 96L82 90Z" fill="#1B2A28" />
            <path d="M96 74C100 54 114 40 128 34C126 52 116 68 104 78L96 74Z" fill="white" />
          </svg>
          <svg className="qe-wings-down absolute inset-0 h-full w-full opacity-0" viewBox="0 0 200 160" fill="none">
            <MagpieBody />
            <path d="M76 88C96 66 132 68 142 90C122 112 92 110 76 88Z" fill="#1B2A28" />
            <path d="M92 90C104 80 122 80 130 90C118 100 102 100 92 90Z" fill="white" />
          </svg>
        </div>
      </div>
    </div>
  );
}

function MagpieBody() {
  return (
    <>
      <path d="M46 92L0 122L8 132L56 106L46 92Z" fill="#1B2A28" />
      <path d="M40 92C60 52 120 46 150 70C170 86 168 112 150 120C120 132 70 130 40 92Z" fill="#1B2A28" />
      <path d="M84 104C104 94 132 98 148 110C128 124 100 122 84 104Z" fill="white" />
      <circle cx="152" cy="68" r="22" fill="#1B2A28" />
      <path d="M170 62L196 70L170 78V62Z" fill="#E2A93B" />
      <circle cx="155" cy="63" r="5" fill="white" />
      <circle cx="155.5" cy="63.5" r="2.5" fill="#1B2A28" />
      <path d="M100 124L98 146" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" stroke="#E2A93B" />
      <path d="M118 124L120 146" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" stroke="#E2A93B" />
    </>
  );
}
