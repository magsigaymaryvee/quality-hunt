"use client"; // shows a live preview, a crop box and reacts to dragging, so it runs in the browser

import { useEffect, useRef, useState } from "react";

type Props = {
  name: string;
  label: string;
  hint: string;
  defaultValue: string;
  error?: string;
  /** also offer "Upload a photo" with a crop box (saved with the form as `${name}_upload`) */
  allowUpload?: boolean;
  /** crop shape: "wide" (16:9, post covers) or "square" (product photos) */
  shape?: "wide" | "square";
  /** what the save button is called, for the hints ("post" or "item") */
  saveWhat?: string;
};

// Uploads are cropped to an exact size: wide 16:9 for post covers, square for product photos
const SIZES = { wide: [1600, 900], square: [1200, 1200] } as const;

// A picture field: paste a picture's web address, or (with allowUpload) upload and crop one
export default function ImageUrlField({ name, label, hint, defaultValue, error, allowUpload, shape = "wide", saveWhat = "post" }: Props) {
  const [OUT_W, OUT_H] = SIZES[shape];
  const [mode, setMode] = useState<"link" | "upload">("link");
  const [url, setUrl] = useState(defaultValue);
  const [broken, setBroken] = useState(false);
  const [upload, setUpload] = useState(""); // the cropped photo, ready to send
  const [photo, setPhoto] = useState<ImageBitmap | null>(null);
  const [zoom, setZoom] = useState(1);
  const [problem, setProblem] = useState("");
  const center = useRef({ x: 0, y: 0 }); // middle of the crop, in photo pixels
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);

  const isUploaded = url.startsWith("/api/images/");
  const preview = mode === "upload" ? upload : url.startsWith("https://") || isUploaded ? url : "";

  // Draw the crop: the photo always fills the whole 16:9 box
  // the zoom where the WHOLE photo fits in the box (with white around it); 1 = fills the box
  const fitZoom = photo
    ? Math.min(1, Math.min(OUT_W / photo.width, OUT_H / photo.height) / Math.max(OUT_W / photo.width, OUT_H / photo.height))
    : 1;

  function draw(save: boolean) {
    const cv = canvas.current;
    if (!cv || !photo) return;
    const s = Math.max(OUT_W / photo.width, OUT_H / photo.height) * zoom;
    const vw = OUT_W / s, vh = OUT_H / s; // how much of the photo fits in the box
    const c = center.current;
    // zoomed in: keep the box inside the photo. Zoomed out (photo smaller than the box): keep it centred
    c.x = vw >= photo.width ? photo.width / 2 : Math.min(Math.max(c.x, vw / 2), photo.width - vw / 2);
    c.y = vh >= photo.height ? photo.height / 2 : Math.min(Math.max(c.y, vh / 2), photo.height - vh / 2);
    const ctx = cv.getContext("2d")!;
    ctx.fillStyle = "#ffffff"; // white around a zoomed-out photo (and behind see-through PNGs)
    ctx.fillRect(0, 0, OUT_W, OUT_H);
    ctx.drawImage(photo, OUT_W / 2 - c.x * s, OUT_H / 2 - c.y * s, photo.width * s, photo.height * s);
    if (save) setUpload(cv.toDataURL("image/jpeg", 0.85));
  }

  useEffect(() => draw(true), [photo, zoom]); // eslint-disable-line react-hooks/exhaustive-deps

  async function pick(file: File | undefined) {
    setFromLink(false);
    setProblem("");
    setUpload("");
    setPhoto(null);
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setProblem("Choose a JPG, PNG or WebP photo.");
      return;
    }
    try {
      startCrop(await createImageBitmap(file));
    } catch {
      setProblem("That photo couldn't be opened. Try another one.");
    }
  }

  function startCrop(bmp: ImageBitmap) {
    center.current = { x: bmp.width / 2, y: bmp.height / 2 };
    setZoom(1);
    setPhoto(bmp);
    setMode("upload");
  }

  // Brings a pasted (or already uploaded) picture into the crop box. Pictures from other
  // websites come through the admin picture fetcher, because browsers won't let a page
  // crop pictures straight from another site.
  const [fetching, setFetching] = useState(false);
  async function adjustLinked() {
    setProblem("");
    setFetching(true);
    try {
      const src = isUploaded ? url : `/api/admin/image-proxy?url=${encodeURIComponent(url)}`;
      const res = await fetch(src);
      if (!res.ok) throw new Error(String(res.status));
      setUpload("");
      setFromLink(true);
      startCrop(await createImageBitmap(await res.blob()));
    } catch {
      setLinkProblem("That picture couldn't be loaded for cropping. Save it to your computer and use Upload a photo instead.");
    } finally {
      setFetching(false);
    }
  }
  const [fromLink, setFromLink] = useState(false);
  const [linkProblem, setLinkProblem] = useState("");

  // Dragging the photo inside the box moves the crop
  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    drag.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drag.current || !photo) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const s = Math.max(OUT_W / photo.width, OUT_H / photo.height) * zoom;
    const toPhoto = OUT_W / rect.width / s; // screen pixels → photo pixels
    center.current.x -= (e.clientX - drag.current.x) * toPhoto;
    center.current.y -= (e.clientY - drag.current.y) * toPhoto;
    drag.current = { x: e.clientX, y: e.clientY };
    draw(false);
  }
  function onPointerUp() {
    if (!drag.current) return;
    drag.current = null;
    draw(true);
  }
  // Arrow keys move the crop too (for keyboard users)
  function onKeyDown(e: React.KeyboardEvent<HTMLCanvasElement>) {
    if (!photo) return;
    const step = Math.max(photo.width, photo.height) * 0.02;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const m = moves[e.key];
    if (!m) return;
    e.preventDefault();
    center.current.x += m[0];
    center.current.y += m[1];
    draw(true);
  }

  const tab = (value: "link" | "upload", text: string) => (
    <button
      type="button"
      onClick={() => setMode(value)}
      aria-pressed={mode === value}
      className={`min-h-10 rounded-full px-4 text-sm font-semibold transition-colors ${
        mode === value ? "bg-eucalyptus text-white" : "bg-background text-ink hover:bg-wall"
      }`}
    >
      {text}
    </button>
  );

  return (
    <div className="grid gap-1">
      <label htmlFor={mode === "upload" ? `${name}-file` : name} className="text-sm font-semibold">{label}</label>

      {allowUpload && (
        <div className="flex flex-wrap gap-2 py-1" role="group" aria-label="How to add the picture">
          {tab("upload", "Upload a photo")}
          {tab("link", "Paste a link")}
        </div>
      )}

      {mode === "upload" ? (
        <>
          <p id={`${name}-hint`} className="text-xs text-ink/70">
            {fromLink
              ? `Cropping the picture from your link. Move and zoom it, then save the ${saveWhat}. Or choose a different photo below.`
              : "JPG, PNG or WebP from your computer or phone. You can move and zoom it to choose what shows."}
          </p>
          <input
            id={`${name}-file`}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => pick(e.target.files?.[0])}
            aria-describedby={`${name}-hint`}
            className="text-sm file:mr-3 file:min-h-10 file:rounded-full file:border-0 file:bg-wall file:px-4 file:font-semibold file:text-ink hover:file:bg-floor"
          />
          {/* the pasted link is replaced by the upload when the form is saved */}
          <input type="hidden" name={name} value={upload ? "" : url} />
          <input type="hidden" name={`${name}_upload`} value={upload} />
          {problem && <p className="text-sm font-semibold text-brick-text">{problem}</p>}

          {photo && (
            <div className="mt-2 grid gap-2 rounded-2xl bg-wall p-3">
              <p className="text-xs font-semibold">Crop · drag the photo to move it</p>
              <canvas
                ref={canvas}
                width={OUT_W}
                height={OUT_H}
                tabIndex={0}
                aria-label="Crop box. Drag, or use the arrow keys, to move the photo."
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onKeyDown={onKeyDown}
                className={`w-full ${shape === "square" ? "max-w-xs aspect-square" : "max-w-xl aspect-video"} rounded-xl bg-white cursor-grab active:cursor-grabbing touch-none outline-offset-2`}
              />
              <label className="flex items-center gap-3 text-xs font-semibold max-w-xl">
                Zoom
                <span className="font-normal">fit whole</span>
                <input type="range" min={fitZoom} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1 accent-eucalyptus" />
                <span className="font-normal">close up</span>
              </label>
            </div>
          )}
        </>
      ) : (
        <>
          <p id={`${name}-hint`} className="text-xs text-ink/70">
            {isUploaded ? "This is a photo you uploaded. Paste a link here to use a different picture instead." : hint}
          </p>
          <input
            id={name}
            name={name}
            type="text"
            inputMode="url"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value.trim());
              setBroken(false);
              setLinkProblem("");
            }}
            placeholder="https://…"
            aria-describedby={`${name}-hint`}
            className="min-h-12 w-full rounded-xl border-[1.5px] border-floor bg-background px-4 focus:border-eucalyptus focus:bg-white"
          />
          {allowUpload && preview && !broken && (
            <button
              type="button"
              onClick={adjustLinked}
              disabled={fetching}
              className="mt-1 justify-self-start min-h-10 rounded-full bg-mustard px-4 text-sm font-semibold text-ink hover:bg-mustard-soft disabled:opacity-60 transition-colors"
            >
              {fetching ? "Loading the picture…" : "✂ Adjust / crop this picture"}
            </button>
          )}
          {linkProblem && <p className="text-sm font-semibold text-brick-text">{linkProblem}</p>}
        </>
      )}

      {error && <p className="text-sm text-brick-text">{error}</p>}

      {preview &&
        (broken ? (
          <p className="mt-2 text-xs font-semibold text-brick-text">
            This picture didn&apos;t load. Make sure you copied the image address, not the page address.
          </p>
        ) : allowUpload && shape === "square" ? (
          // How the product photo will look on an item card (same box as the real card)
          <div className="mt-2 grid gap-2">
            <p className="text-xs font-semibold">How it will look</p>
            <figure className="grid gap-1">
              <div className="w-56 rounded-2xl bg-background p-3 grid gap-2">
                <div className="h-40 rounded-xl bg-white grid place-items-center overflow-hidden">
                  <img src={preview} alt="" onError={() => setBroken(true)} className="h-full w-full object-contain p-2" />
                </div>
                <span className="h-2 w-3/4 rounded bg-floor" />
              </div>
              <figcaption className="text-xs text-ink/70">On an item card</figcaption>
            </figure>
          </div>
        ) : allowUpload ? (
          // How the cover will look on the site (same shapes as the real pages)
          <div className="mt-2 grid gap-2">
            <p className="text-xs font-semibold">How it will look</p>
            <div className="flex flex-wrap items-end gap-4">
              <figure className="grid gap-1">
                <div className="w-56 overflow-hidden rounded-2xl bg-white shadow-sm">
                  <img src={preview} alt="" onError={() => setBroken(true)} className="h-[123px] w-full object-cover" />
                  <div className="grid gap-1 p-2">
                    <span className="h-2 w-3/4 rounded bg-floor" />
                    <span className="h-2 w-1/2 rounded bg-floor" />
                  </div>
                </div>
                <figcaption className="text-xs text-ink/70">On a card (the post page itself doesn't show the cover)</figcaption>
              </figure>
            </div>
          </div>
        ) : (
          <div className="mt-2 flex items-center gap-3">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-floor">
              <img src={preview} alt="" className="h-full w-full object-cover" onError={() => setBroken(true)} />
            </div>
            <p className="text-xs text-ink/70">Preview</p>
          </div>
        ))}

      {mode === "upload" && upload && (
        <p className="text-xs text-ink/70">The photo is saved when you save the {saveWhat}.</p>
      )}
      {(url || upload) && (
        <button
          type="button"
          onClick={() => {
            setUrl("");
            setUpload("");
            setPhoto(null);
            setBroken(false);
          }}
          className="justify-self-start text-xs font-semibold text-brick-text hover:underline"
        >
          Remove picture
        </button>
      )}
    </div>
  );
}
