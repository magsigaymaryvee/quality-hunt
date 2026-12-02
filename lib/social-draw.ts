// lib/social-draw.ts
// The Social kit's templates. Everything is drawn in the browser on a <canvas> from your own
// article (title, summary, cover photo, product photos) in the Quality Hunt colours and fonts.
// No AI and no outside service: the same article always gives the same pictures.
import { CATEGORY_ART, CATEGORY_LABELS, type Category } from "@/lib/categories";

export const BRAND = {
  background: "#F1F3F0",
  wall: "#DCE6E1",
  floor: "#C7D6CF",
  ink: "#1B2A28",
  eucalyptus: "#2F6B62",
  mustard: "#E2A93B",
  mustardSoft: "#F0CF7A",
  brick: "#B4553A",
  white: "#FFFFFF",
};

const CATEGORY_COLOR: Record<Category, string> = {
  style: BRAND.eucalyptus,
  home: BRAND.brick,
  money: "#7A5A12",
};

export type SocialPost = {
  title: string;
  summary: string;
  category: Category;
  slug: string;
  image_url: string | null;
};

export type SocialItem = { name: string; price_range: string; image_url: string | null };

export type Assets = {
  cover: HTMLImageElement;
  logo: HTMLImageElement;
  items: { item: SocialItem; img: HTMLImageElement | null }[];
  heading: string; // font family names from the page
  body: string;
  domain: string; // "qualityhunt.com"
};

export type Format = { key: string; label: string; width: number; height: number; use: string };

export const FORMATS: Format[] = [
  { key: "pin", label: "Pinterest pin", width: 1000, height: 1500, use: "Pinterest" },
  { key: "post", label: "Feed post", width: 1080, height: 1350, use: "Instagram & Facebook" },
  { key: "story", label: "Story", width: 1080, height: 1920, use: "Instagram, Facebook & TikTok stories" },
];

// ---------- loading

// Pictures from other websites come through our own admin-only loader,
// otherwise the browser refuses to let us save the canvas.
function sameOrigin(src: string): string {
  if (src.startsWith("/")) return src;
  return `/api/admin/image-proxy?url=${encodeURIComponent(src)}`;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Couldn't load picture: ${src}`));
    img.src = sameOrigin(src);
  });
}

async function tryLoad(src: string | null): Promise<HTMLImageElement | null> {
  if (!src) return null;
  try {
    return await loadImage(src);
  } catch {
    return null;
  }
}

// The page's fonts are self-hosted with generated names; read them from the CSS variables.
function fontFamily(variable: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return value || fallback;
}

export async function loadAssets(post: SocialPost, items: SocialItem[], siteUrl: string): Promise<Assets & { coverFailed: boolean }> {
  const heading = fontFamily("--font-bricolage", "system-ui");
  const body = fontFamily("--font-dm-sans", "system-ui");
  await Promise.all([
    document.fonts.load(`800 80px ${heading}`),
    document.fonts.load(`700 40px ${heading}`),
    document.fonts.load(`400 32px ${body}`),
    document.fonts.load(`600 32px ${body}`),
  ]).catch(() => undefined);

  const ownCover = await tryLoad(post.image_url);
  const cover = ownCover ?? (await loadImage(CATEGORY_ART[post.category]));
  const logo = await loadImage("/logo/logo-icon.svg");
  const loaded = await Promise.all(items.slice(0, 3).map(async (item) => ({ item, img: await tryLoad(item.image_url) })));

  let domain = siteUrl;
  try {
    domain = new URL(siteUrl).host.replace(/^www\./, "");
  } catch {}

  return { cover, logo, items: loaded, heading, body, domain, coverFailed: Boolean(post.image_url) && !ownCover };
}

// ---------- drawing helpers

type Ctx = CanvasRenderingContext2D;

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

// Draw a picture filling a box (cropping the edges), optionally zoomed in
function drawCover(ctx: Ctx, img: HTMLImageElement, x: number, y: number, w: number, h: number, zoom = 1, alignTop = false) {
  const scale = Math.max(w / img.width, h / img.height) * zoom;
  const iw = img.width * scale;
  const ih = img.height * scale;
  const dy = alignTop ? y : y + (h - ih) / 2;
  ctx.drawImage(img, x + (w - iw) / 2, dy, iw, ih);
}

// Draw a picture inside a box without cropping it
function drawContain(ctx: Ctx, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.min(w / img.width, h / img.height);
  const iw = img.width * scale;
  const ih = img.height * scale;
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
}

function wrapLines(ctx: Ctx, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// Find the biggest font size where the text fits in maxLines
function fitText(ctx: Ctx, text: string, font: (size: number) => string, maxWidth: number, maxLines: number, start: number, min: number) {
  for (let size = start; size >= min; size -= 2) {
    ctx.font = font(size);
    const lines = wrapLines(ctx, text, maxWidth);
    if (lines.length <= maxLines) return { size, lines };
  }
  ctx.font = font(min);
  const lines = wrapLines(ctx, text, maxWidth);
  const cut = lines.slice(0, maxLines);
  if (lines.length > maxLines) cut[maxLines - 1] = cut[maxLines - 1].replace(/\s*\S*$/, "") + "…";
  return { size: min, lines: cut };
}

function drawLines(ctx: Ctx, lines: string[], x: number, y: number, lineHeight: number) {
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight));
  return y + lines.length * lineHeight;
}

function pill(ctx: Ctx, text: string, x: number, y: number, font: string, bg: string, fg: string, padX: number, h: number) {
  ctx.font = font;
  const w = ctx.measureText(text).width + padX * 2;
  ctx.fillStyle = bg;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + padX, y + h / 2 + 1);
  ctx.textBaseline = "alphabetic";
  return w;
}

function brandRow(ctx: Ctx, a: Assets, x: number, y: number, size: number, color: string, domainRightX?: number) {
  ctx.drawImage(a.logo, x, y - size * 0.8, size, size);
  ctx.fillStyle = color;
  ctx.font = `800 ${Math.round(size * 0.62)}px ${a.heading}`;
  ctx.fillText("Quality Hunt", x + size * 1.2, y);
  if (domainRightX !== undefined) {
    ctx.font = `500 ${Math.round(size * 0.5)}px ${a.body}`;
    ctx.textAlign = "right";
    ctx.fillText(a.domain, domainRightX, y);
    ctx.textAlign = "left";
  }
}

// ---------- still pictures (pin, feed post, story)

export function drawStill(ctx: Ctx, format: Format, post: SocialPost, a: Assets) {
  const { width: W, height: H } = format;
  const m = Math.round(W * 0.06);
  const tall = H / W > 1.6; // story
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = BRAND.wall;
  ctx.fillRect(0, 0, W, H);

  // Cover photo
  const wide = H / W < 1.4; // feed post: less height, so a smaller photo leaves room for the words
  const photoH = Math.round(H * (tall ? 0.5 : wide ? 0.4 : 0.5));
  ctx.save();
  roundRect(ctx, m, m, W - 2 * m, photoH, 44);
  ctx.clip();
  ctx.fillStyle = BRAND.floor;
  ctx.fillRect(m, m, W - 2 * m, photoH);
  drawCover(ctx, a.cover, m, m, W - 2 * m, photoH, 1, !post.image_url && post.category === "style");
  ctx.restore();

  // "Checked" badge on the photo
  pill(ctx, "✓ Checked by Quality Hunt", m + 28, m + 28, `600 ${Math.round(W * 0.026)}px ${a.body}`, BRAND.white, BRAND.ink, 22, Math.round(W * 0.056));

  // White card with the words
  const footerH = Math.round(W * 0.12);
  const cardY = m + photoH - Math.round(H * 0.045);
  const cardH = H - cardY - m - footerH;
  const pad = Math.round(W * 0.055);
  ctx.fillStyle = BRAND.white;
  roundRect(ctx, m + 24, cardY, W - 2 * m - 48, cardH, 40);
  ctx.fill();

  const textX = m + 24 + pad;
  const textW = W - 2 * (m + 24 + pad);
  let y = cardY + pad + Math.round(W * 0.02);

  ctx.fillStyle = CATEGORY_COLOR[post.category];
  ctx.font = `600 ${Math.round(W * 0.026)}px ${a.body}`;
  ctx.letterSpacing = "4px";
  ctx.fillText(CATEGORY_LABELS[post.category].toUpperCase(), textX, y);
  ctx.letterSpacing = "0px";
  y += Math.round(W * 0.03);

  // Room left for the title after the label, padding and at least 2 lines of summary
  const spaceForTitle = cardY + cardH - pad - y - Math.round(W * 0.033 * 1.4 * 2) - Math.round(W * 0.02);
  const title = fitText(ctx, post.title, (s) => `800 ${s}px ${a.heading}`, textW, tall ? 5 : 4, Math.round(W * 0.085), Math.round(W * 0.05));
  const titleLH = Math.round(title.size * 1.08);
  const titleLines = title.lines.slice(0, Math.max(1, Math.floor(spaceForTitle / titleLH)));
  ctx.fillStyle = BRAND.ink;
  ctx.font = `800 ${title.size}px ${a.heading}`;
  y = drawLines(ctx, titleLines, textX, y + title.size, titleLH);

  // Summary, as much as fits
  const sumSize = Math.round(W * 0.033);
  const sumLH = Math.round(sumSize * 1.4);
  const roomForSummary = cardY + cardH - pad - y - sumLH;
  const maxSumLines = Math.max(0, Math.min(4, Math.floor(roomForSummary / sumLH)));
  if (maxSumLines > 0) {
    const summary = fitText(ctx, post.summary, (s) => `400 ${s}px ${a.body}`, textW, maxSumLines, sumSize, sumSize);
    ctx.fillStyle = BRAND.ink;
    drawLines(ctx, summary.lines, textX, y + sumLH * 0.9, sumLH);
  }

  // Footer: logo, name and web address
  brandRow(ctx, a, m + 10, H - m - footerH * 0.32, Math.round(W * 0.07), BRAND.ink, W - m - 10);
}

// ---------- video (1080 × 1920)

export const VIDEO = { width: 1080, height: 1920, fps: 30 };

type Scene = { duration: number; draw: (ctx: Ctx, t: number, p: number) => void };

const easeOut = (p: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);
const fadeIn = (t: number, start: number, length = 0.4) => easeOut((t - start) / length);

function videoScenes(post: SocialPost, a: Assets): Scene[] {
  const W = VIDEO.width;
  const H = VIDEO.height;
  const m = 80;
  const scenes: Scene[] = [];

  // 1. Hook: category + title
  scenes.push({
    duration: 2.8,
    draw(ctx, t) {
      ctx.fillStyle = BRAND.wall;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = fadeIn(t, 0);
      pill(ctx, CATEGORY_LABELS[post.category].toUpperCase(), m, 520, `700 34px ${a.body}`, CATEGORY_COLOR[post.category], BRAND.white, 30, 72);
      const title = fitText(ctx, post.title, (s) => `800 ${s}px ${a.heading}`, W - 2 * m, 6, 112, 64);
      ctx.font = `800 ${title.size}px ${a.heading}`;
      ctx.fillStyle = BRAND.ink;
      title.lines.forEach((line, i) => {
        const appear = fadeIn(t, 0.25 + i * 0.15);
        ctx.globalAlpha = appear;
        ctx.fillText(line, m, 700 + title.size + i * title.size * 1.08 + (1 - appear) * 40);
      });
      ctx.globalAlpha = fadeIn(t, 1);
      brandRow(ctx, a, m, H - 220, 96, BRAND.ink);
      ctx.globalAlpha = 1;
    },
  });

  // 2. Cover photo with a slow zoom + summary
  scenes.push({
    duration: 3.6,
    draw(ctx, t, p) {
      ctx.fillStyle = BRAND.floor;
      ctx.fillRect(0, 0, W, H);
      drawCover(ctx, a.cover, 0, 0, W, H, 1 + p * 0.08, !post.image_url && post.category === "style");
      const grad = ctx.createLinearGradient(0, H * 0.45, 0, H);
      grad.addColorStop(0, "rgba(27,42,40,0)");
      grad.addColorStop(1, "rgba(27,42,40,0.88)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = fadeIn(t, 0.3);
      const summary = fitText(ctx, post.summary, (s) => `600 ${s}px ${a.body}`, W - 2 * m, 5, 58, 40);
      ctx.font = `600 ${summary.size}px ${a.body}`;
      ctx.fillStyle = BRAND.white;
      const lh = summary.size * 1.3;
      drawLines(ctx, summary.lines, m, H - 300 - (summary.lines.length - 1) * lh, lh);
      ctx.globalAlpha = 1;
    },
  });

  // 3. Up to 3 products
  a.items.forEach(({ item, img }, index) => {
    scenes.push({
      duration: 2.2,
      draw(ctx, t) {
        ctx.fillStyle = BRAND.background;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = BRAND.ink;
        ctx.font = `800 64px ${a.heading}`;
        ctx.fillText(index === 0 ? "The pieces we checked" : `Find #${index + 1}`, m, 300);
        const slide = easeOut(t / 0.5);
        const cardY = 400 + (1 - slide) * 120;
        ctx.globalAlpha = slide;
        ctx.fillStyle = BRAND.white;
        roundRect(ctx, m, cardY, W - 2 * m, 1150, 48);
        ctx.fill();
        if (img) {
          drawContain(ctx, img, m + 60, cardY + 60, W - 2 * m - 120, 760);
        } else {
          ctx.fillStyle = BRAND.wall;
          roundRect(ctx, m + 60, cardY + 60, W - 2 * m - 120, 760, 32);
          ctx.fill();
          ctx.drawImage(a.logo, W / 2 - 110, cardY + 330, 220, 220);
        }
        const name = fitText(ctx, item.name, (s) => `800 ${s}px ${a.heading}`, W - 2 * m - 120, 2, 60, 40);
        ctx.font = `800 ${name.size}px ${a.heading}`;
        ctx.fillStyle = BRAND.ink;
        drawLines(ctx, name.lines, m + 60, cardY + 900, name.size * 1.1);
        if (item.price_range) {
          pill(ctx, item.price_range, m + 60, cardY + 1010, `600 36px ${a.body}`, BRAND.mustardSoft, BRAND.ink, 28, 70);
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = BRAND.eucalyptus;
        ctx.font = `600 40px ${a.body}`;
        ctx.fillText("✓ Checked before we recommend it", m, H - 220);
      },
    });
  });

  // 4. Call to action
  scenes.push({
    duration: 2.8,
    draw(ctx, t) {
      ctx.fillStyle = BRAND.eucalyptus;
      ctx.fillRect(0, 0, W, H);
      const pop = easeOut(t / 0.5);
      ctx.globalAlpha = pop;
      ctx.drawImage(a.logo, W / 2 - 120, 520 - (1 - pop) * 40, 240, 240);
      ctx.fillStyle = BRAND.white;
      ctx.textAlign = "center";
      ctx.font = `800 96px ${a.heading}`;
      ctx.fillText("Read the full post", W / 2, 940);
      ctx.font = `500 48px ${a.body}`;
      ctx.fillStyle = BRAND.wall;
      ctx.fillText("Every find checked before we recommend it", W / 2, 1030);
      ctx.globalAlpha = fadeIn(t, 0.5);
      ctx.font = `700 52px ${a.body}`;
      const label = "Link in bio";
      const bw = ctx.measureText(label).width + 120;
      ctx.fillStyle = BRAND.mustard;
      roundRect(ctx, W / 2 - bw / 2, 1160, bw, 120, 60);
      ctx.fill();
      ctx.fillStyle = BRAND.ink;
      ctx.textBaseline = "middle";
      ctx.fillText(label, W / 2, 1222);
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = BRAND.white;
      ctx.font = `600 44px ${a.body}`;
      ctx.fillText(a.domain, W / 2, 1420);
      ctx.textAlign = "left";
      ctx.globalAlpha = 1;
    },
  });

  return scenes;
}

export function videoLength(post: SocialPost, a: Assets): number {
  return videoScenes(post, a).reduce((sum, s) => sum + s.duration, 0);
}

// Draw the video frame at time `time` (seconds)
export function drawVideoFrame(ctx: Ctx, time: number, post: SocialPost, a: Assets) {
  const scenes = videoScenes(post, a);
  let start = 0;
  for (const scene of scenes) {
    if (time < start + scene.duration || scene === scenes[scenes.length - 1]) {
      const t = Math.min(time - start, scene.duration);
      scene.draw(ctx, t, t / scene.duration);
      return;
    }
    start += scene.duration;
  }
}

// Pick the best video format this browser can record. MP4 works everywhere; WebM is the fallback.
export function pickVideoType(): { mime: string; ext: string } | null {
  const options = [
    { mime: "video/mp4;codecs=avc1.42E01F", ext: "mp4" },
    { mime: "video/mp4", ext: "mp4" },
    { mime: "video/webm;codecs=vp9", ext: "webm" },
    { mime: "video/webm", ext: "webm" },
  ];
  if (typeof MediaRecorder === "undefined") return null;
  return options.find((o) => MediaRecorder.isTypeSupported(o.mime)) ?? null;
}
