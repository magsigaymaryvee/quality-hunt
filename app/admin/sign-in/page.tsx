// app/admin/sign-in/page.tsx  →  yoursite/admin/sign-in
import type { Metadata } from "next";
import SignInForm from "./SignInForm";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false }, // keep search engines away
};

export default function SignInPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="grid gap-6 rounded-3xl bg-white p-6 md:p-8">
        <div className="grid justify-items-center gap-2 text-center">
          <img src="/logo/logo-icon.svg" alt="" className="h-14 w-14 rounded-2xl bg-wall p-1" />
          <h1 className="text-[28px] font-extrabold">Admin sign in</h1>
          <p className="text-sm">Only the Quality Hunt owner can get in here.</p>
        </div>
        <SignInForm />
      </div>
    </div>
  );
}