// app/not-found.tsx  →  shows for any address that doesn't exist
import Button from "@/components/Button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 grid gap-5 text-center justify-items-center">
      <span className="rounded-full bg-mustard-soft px-4 py-1 text-sm font-semibold">404</span>
      <h1 className="text-[32px] md:text-5xl font-extrabold leading-tight">This box is empty</h1>
      <p>The page moved or never existed. Let&apos;s hunt somewhere else.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button href="/">Back home</Button>
        <Button href="/blog" variant="outline">Browse finds</Button>
      </div>
    </div>
  );
}
