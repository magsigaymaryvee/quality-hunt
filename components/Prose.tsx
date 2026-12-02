// components/Prose.tsx
// Nice spacing for long text pages (About, Privacy, Disclosure).
export default function Prose({ children }: { children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-2xl px-4 py-10 grid gap-4 leading-relaxed [&_h2]:mt-4 [&_h2]:text-[22px] [&_h2]:font-extrabold [&_a:not([data-button])]:text-eucalyptus [&_a:not([data-button])]:underline [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:grid [&_ul]:gap-1">
      {children}
    </article>
  );
}
