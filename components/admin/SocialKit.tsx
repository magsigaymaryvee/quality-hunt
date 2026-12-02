"use client"; // draws on <canvas> and records video, so it runs in the browser

import { useEffect, useRef, useState } from "react";
import { makeCaptions } from "@/lib/social-captions";
import {
  FORMATS,
  VIDEO,
  drawStill,
  drawVideoFrame,
  loadAssets,
  pickVideoType,
  videoLength,
  type Assets,
  type Format,
  type SocialItem,
  type SocialPost,
} from "@/lib/social-draw";

type Props = { post: SocialPost; items: SocialItem[]; siteUrl: string };

// File names like "quality-hunt_black-shirt_pin.png"
const fileName = (slug: string, what: string, ext: string) => `quality-hunt_${slug}_${what}.${ext}`;

export default function SocialKit({ post, items, siteUrl }: Props) {
  const [assets, setAssets] = useState<Assets | null>(null);
  const [problem, setProblem] = useState("");
  const [coverFailed, setCoverFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadAssets(post, items, siteUrl)
      .then((a) => {
        if (cancelled) return;
        setAssets(a);
        setCoverFailed(a.coverFailed);
      })
      .catch(() => !cancelled && setProblem("Something didn't load. Refresh the page to try again."));
    return () => {
      cancelled = true;
    };
  }, [post, items, siteUrl]);

  if (problem) return <p role="alert" className="rounded-2xl bg-white p-5 font-semibold text-brick-text">{problem}</p>;
  if (!assets) return <p className="rounded-2xl bg-white p-5">Getting your pictures ready…</p>;

  return (
    <div className="grid gap-8">
      {coverFailed && (
        <p role="alert" className="rounded-2xl bg-mustard-soft p-4 text-sm font-semibold">
          The post&apos;s cover picture couldn&apos;t be loaded, so the category drawing is used instead. Check the
          cover picture link on the edit page.
        </p>
      )}

      <section aria-labelledby="pictures-heading" className="grid gap-4">
        <h2 id="pictures-heading" className="text-[22px] font-extrabold">Pictures</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 items-start">
          {FORMATS.map((format) => (
            <StillCard key={format.key} format={format} post={post} assets={assets} />
          ))}
        </div>
      </section>

      <VideoMaker post={post} assets={assets} />

      <Captions post={post} siteUrl={siteUrl} />
    </div>
  );
}

function StillCard({ format, post, assets }: { format: Format; post: SocialPost; assets: Assets }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) drawStill(ctx, format, post, assets);
  }, [format, post, assets]);

  function download() {
    canvasRef.current?.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = fileName(post.slug, format.key, "png");
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, "image/png");
  }

  return (
    <figure className="grid gap-3 rounded-3xl bg-white p-4">
      <canvas
        ref={canvasRef}
        width={format.width}
        height={format.height}
        className="w-full h-auto rounded-xl bg-wall"
        role="img"
        aria-label={`${format.label} preview`}
      />
      <figcaption className="grid gap-1">
        <span className="font-bold">{format.label}</span>
        <span className="text-xs text-ink/70">{format.width} × {format.height} · {format.use}</span>
      </figcaption>
      <button
        type="button"
        onClick={download}
        className="min-h-11 rounded-full bg-eucalyptus px-5 text-sm font-semibold text-white hover:bg-ink transition-colors"
      >
        Download PNG
      </button>
    </figure>
  );
}

function VideoMaker({ post, assets }: { post: SocialPost; assets: Assets }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"idle" | "recording" | "done" | "unsupported">("idle");
  const [progress, setProgress] = useState(0);
  const [video, setVideo] = useState<{ url: string; ext: string } | null>(null);
  const length = videoLength(post, assets);

  // Show the first frame as a preview
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) drawVideoFrame(ctx, 1.6, post, assets);
    if (!pickVideoType()) setState("unsupported");
  }, [post, assets]);

  useEffect(() => () => {
    if (video) URL.revokeObjectURL(video.url);
  }, [video]);

  async function record() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const type = pickVideoType();
    if (!canvas || !ctx || !type) return;

    setState("recording");
    setProgress(0);
    if (video) URL.revokeObjectURL(video.url);
    setVideo(null);

    const stream = canvas.captureStream(VIDEO.fps);
    const recorder = new MediaRecorder(stream, { mimeType: type.mime, videoBitsPerSecond: 8_000_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
    const finished = new Promise<void>((resolve) => (recorder.onstop = () => resolve()));

    drawVideoFrame(ctx, 0, post, assets);
    recorder.start(250);
    const start = performance.now();
    await new Promise<void>((resolve) => {
      const tick = () => {
        const t = (performance.now() - start) / 1000;
        drawVideoFrame(ctx, Math.min(t, length), post, assets);
        setProgress(Math.min(1, t / length));
        if (t < length + 0.15) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });
    recorder.stop();
    await finished;
    stream.getTracks().forEach((track) => track.stop());

    const blob = new Blob(chunks, { type: type.mime.split(";")[0] });
    setVideo({ url: URL.createObjectURL(blob), ext: type.ext });
    setState("done");
    drawVideoFrame(ctx, 1.6, post, assets);
  }

  return (
    <section aria-labelledby="video-heading" className="grid gap-4">
      <div className="grid gap-1">
        <h2 id="video-heading" className="text-[22px] font-extrabold">Short video</h2>
        <p className="text-sm">
          {Math.round(length)} seconds, 1080 × 1920, for TikTok, Reels and Shorts: title → cover photo → your finds →
          &ldquo;Read the full post&rdquo;. It has no sound, so add a trending song in the app before posting.
        </p>
      </div>
      <div className="grid gap-5 md:grid-cols-[minmax(0,300px)_1fr] items-start rounded-3xl bg-white p-4 md:p-6">
        <canvas
          ref={canvasRef}
          width={VIDEO.width}
          height={VIDEO.height}
          className="w-full h-auto rounded-xl bg-wall"
          role="img"
          aria-label="Video preview"
        />
        <div className="grid gap-4 content-start">
          {state === "unsupported" ? (
            <p className="text-sm font-semibold text-brick-text">
              This browser can&apos;t record video. Open the admin in Chrome or Edge on a computer.
            </p>
          ) : (
            <>
              <p className="text-sm">
                Making the video plays it once in real time (about {Math.round(length)} seconds). Keep this tab open and
                in front while it records.
              </p>
              <button
                type="button"
                onClick={record}
                disabled={state === "recording"}
                className="justify-self-start min-h-12 rounded-full bg-eucalyptus px-6 font-semibold text-white hover:bg-ink disabled:opacity-60 transition-colors"
              >
                {state === "recording" ? `Recording… ${Math.round(progress * 100)}%` : video ? "Make it again" : "Make the video"}
              </button>
              {state === "recording" && (
                <div className="h-2 rounded-full bg-wall overflow-hidden" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Recording progress">
                  <div className="h-full bg-eucalyptus" style={{ width: `${progress * 100}%` }} />
                </div>
              )}
              {video && (
                <div className="grid gap-3">
                  <video src={video.url} controls playsInline className="w-full max-w-[260px] rounded-xl bg-ink" />
                  <a
                    href={video.url}
                    download={fileName(post.slug, "video", video.ext)}
                    className="justify-self-start inline-flex items-center min-h-11 rounded-full bg-mustard px-5 text-sm font-semibold text-ink hover:bg-mustard-soft"
                  >
                    Download video (.{video.ext})
                  </a>
                  {video.ext === "webm" && (
                    <p className="text-xs text-ink/70">
                      This browser saves .webm. TikTok and Instagram accept it on a computer; if your phone app
                      doesn&apos;t, make the video in the latest Chrome to get .mp4.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function Captions({ post, siteUrl }: { post: SocialPost; siteUrl: string }) {
  const captions = makeCaptions(post, siteUrl);
  const [copied, setCopied] = useState("");

  async function copy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(""), 1800);
    } catch {
      setCopied("");
    }
  }

  return (
    <section aria-labelledby="captions-heading" className="grid gap-4">
      <h2 id="captions-heading" className="text-[22px] font-extrabold">Captions</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {captions.map((c) => (
          <div key={c.key} className="grid gap-2 rounded-3xl bg-white p-5 content-start">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-bold">{c.label}</h3>
              <button
                type="button"
                onClick={() => copy(c.key, c.text)}
                className="min-h-10 rounded-full border-[1.5px] border-ink/40 px-4 text-sm font-semibold hover:bg-background"
              >
                {copied === c.key ? "Copied ✓" : "Copy"}
              </button>
            </div>
            <p className="text-xs text-ink/70">{c.note}</p>
            <pre className="whitespace-pre-wrap rounded-2xl bg-background p-4 text-sm font-[inherit]">{c.text}</pre>
          </div>
        ))}
      </div>
    </section>
  );
}
