// app/style-studio/page.tsx  →  yoursite/style-studio
import { Suspense } from "react";
import StudioClient from "@/components/StudioClient";
import { getLooks, getStudioItems } from "@/lib/studio";
import ComingSoon from "@/components/ComingSoon";
import { STUDIO_OPEN } from "@/lib/features";

// While the studio is paused, Google shouldn't list this page
export const metadata = STUDIO_OPEN ? {} : { robots: { index: false, follow: false } };

export default function StyleStudioPage() {
  // Paused: show the "closed" box. Your studio code below stays safe for later.
  if (!STUDIO_OPEN) {
    return (
      <ComingSoon
        title="Style Studio is getting dressed"
        message="Our try-it-on outfit studio opens later. Until then, our style finds are on the blog."
      />
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 grid gap-6">
      <div className="grid gap-2">
        <h1 className="text-[32px] font-extrabold">Style Studio</h1>
        <p>Pick a model, then tap items to try them on.</p>
      </div>
      <Suspense fallback={<p>Loading the studio…</p>}>
        <StudioData />
      </Suspense>
    </div>
  );
}

async function StudioData() {
  const [items, looks] = await Promise.all([getStudioItems(), getLooks()]);
  return <StudioClient items={items} looks={looks} />;
}