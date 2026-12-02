// A small coloured label for Live / Scheduled / Draft
const styles: Record<string, string> = {
  Live: "bg-eucalyptus text-white",
  Scheduled: "bg-mustard-soft text-ink",
  Draft: "bg-floor text-ink",
};

export default function StatusPill({ status }: { status: string }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[status] ?? "bg-floor text-ink"}`}>
      {status}
    </span>
  );
}
