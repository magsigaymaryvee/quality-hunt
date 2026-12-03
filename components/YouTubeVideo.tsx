// components/YouTubeVideo.tsx
// A YouTube video inside a post. Click-to-play: nothing plays by itself, and readers press YouTube's own
// play button, so every play counts as a real view on your channel (and shows your channel's ads, if you have them).
// Privacy-enhanced player (youtube-nocookie.com): no tracking cookies until someone plays it.
// loading="lazy": the player only loads when the reader scrolls near it, so the page stays fast.
import type { YouTubeVideo as Video } from "@/lib/youtube";

export default function YouTubeVideo({ video, title }: { video: Video; title?: string }) {
  return (
    <figure data-reveal className="grid gap-2">
      <div className={`mx-auto w-full overflow-hidden rounded-3xl bg-ink ${video.short ? "aspect-[9/16] max-w-[22rem]" : "aspect-video"}`}>
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${video.id}?rel=0`}
          title={title || "YouTube video"}
          loading="lazy"
          allow="encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="h-full w-full border-0"
        />
      </div>
      {title && <figcaption className="text-center text-sm text-ink/70">{title}</figcaption>}
    </figure>
  );
}
