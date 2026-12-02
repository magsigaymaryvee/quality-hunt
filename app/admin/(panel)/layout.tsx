// app/admin/(panel)/layout.tsx
// Wraps every admin page except Sign in. Nobody gets past this without signing in.
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import AdminNav from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { signOutAction, signOutEverywhereAction } from "@/app/admin/actions";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-10">Checking your sign-in…</p>}>
      <Guard>{children}</Guard>
    </Suspense>
  );
}

async function Guard({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin(); // not signed in → sent to Sign in
  const [row] = await sql()`select count(*)::int as n from messages where status = 'new'`;

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 md:px-6 py-8 md:grid-cols-[230px_1fr] items-start">
      <aside className="grid gap-5 rounded-3xl bg-ink p-4 text-white md:sticky md:top-6">
        <div className="flex items-center gap-3 px-2 pt-1">
          <img src="/logo/logo-icon.svg" alt="" className="h-9 w-9 rounded-lg bg-wall p-0.5" />
          <div className="min-w-0">
            <p className="font-heading font-extrabold leading-tight">Admin</p>
            <p className="truncate text-xs text-wall" title={admin.email}>{admin.email}</p>
          </div>
        </div>

        <AdminNav newMessages={row.n} />

        <div className="grid gap-2 border-t border-white/15 pt-4">
          <Link href="/" className="flex items-center min-h-11 rounded-xl px-3 text-sm text-wall hover:bg-white/10">
            ← View the site
          </Link>
          <form action={signOutAction}>
            <button className="min-h-11 w-full rounded-full border-[1.5px] border-wall px-4 text-sm font-semibold hover:bg-white hover:text-ink transition-colors">
              Sign out
            </button>
          </form>
          <form action={signOutEverywhereAction}>
            <button className="min-h-11 w-full rounded-full px-4 text-xs font-semibold text-mustard-soft underline underline-offset-4">
              Sign out everywhere
            </button>
          </form>
        </div>
      </aside>
      <section className="min-w-0">{children}</section>
    </div>
  );
}
