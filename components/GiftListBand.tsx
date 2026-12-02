// The yellow "free Christmas Gift List" box. Used on the home page and inside posts.
import { FREE_GIFT_LIST_URL } from "@/lib/shops";

type Props = { eyebrow?: string; title?: string; text?: string; showMockup?: boolean };

export default function GiftListBand({
  eyebrow = "Free printable",
  title = "Get the free Christmas Gift List",
  text = "Track every person, gift and budget on one page. Type or print.",
  showMockup = true,
}: Props) {
  return (
    <div data-reveal className="grid gap-6 md:grid-cols-[auto_1fr_auto] items-center rounded-3xl bg-mustard-soft p-6 md:p-8">
      {showMockup ? (
        <div
          aria-hidden="true"
          className="qh-float hidden md:grid w-28 h-36 rounded-xl bg-white p-3 gap-2 content-start shadow-sm"
          style={{ "--qh-tilt": "-3deg" } as React.CSSProperties}
        >
          <span className="h-2 w-16 rounded bg-brick" />
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm border border-eucalyptus" />
              <span className="h-1.5 flex-1 rounded bg-floor" />
            </span>
          ))}
        </div>
      ) : (
        <span className="hidden md:block" />
      )}
      <div className="grid gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider">{eyebrow}</p>
        <h2 className="text-2xl md:text-[28px] font-extrabold leading-tight">{title}</h2>
        <p className="text-sm">{text}</p>
      </div>
      <a
        href={FREE_GIFT_LIST_URL}
        target="_blank"
        rel="noopener"
        className="inline-flex items-center justify-center min-h-11 px-6 rounded-full bg-ink text-white font-semibold hover:bg-eucalyptus transition-[background-color,translate,box-shadow,scale] duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[.97] justify-self-start md:justify-self-end"
      >
        Send it to me<span className="sr-only"> (opens in a new tab)</span>
      </a>
    </div>
  );
}
