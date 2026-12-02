// components/ComingSoon.tsx
// A friendly "closed for now" box for pages that aren't ready yet.
import Button from "@/components/Button";

type Props = {
  title: string;
  message: string;
};

export default function ComingSoon({ title, message }: Props) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 grid gap-5 text-center justify-items-center">
      <span className="rounded-full bg-mustard-soft px-4 py-1 text-sm font-semibold">Closed for now</span>
      <h1 className="text-[32px] md:text-5xl font-extrabold leading-tight">{title}</h1>
      <p className="text-lg">{message}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button href="/blog">Browse finds</Button>
        <Button href="/" variant="outline">Back home</Button>
      </div>
    </div>
  );
}
