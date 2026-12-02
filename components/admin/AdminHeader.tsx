// The title row at the top of each admin page: small label, big title, optional button
import Link from "next/link";

type Props = {
  eyebrow?: string;
  title: string;
  action?: { href: string; label: string };
};

export default function AdminHeader({ eyebrow, title, action }: Props) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="grid gap-1">
        {eyebrow && <p className="text-xs font-semibold uppercase tracking-wider text-eucalyptus">{eyebrow}</p>}
        <h1 className="text-[32px] md:text-[40px] font-extrabold leading-tight">{title}</h1>
      </div>
      {action && (
        <Link
          href={action.href}
          className="inline-flex min-h-11 items-center rounded-full bg-eucalyptus px-5 font-semibold text-white hover:bg-ink transition-colors"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
