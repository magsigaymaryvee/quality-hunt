// app/contact/page.tsx  →  yoursite/contact
import ContactForm from "@/components/ContactForm";

export const metadata = {
  title: "Contact",
  description: "Send Quality Hunt a message.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-10 grid gap-6">
      <header className="grid gap-2">
        <h1 className="text-[32px] md:text-5xl font-extrabold leading-tight">Say hi</h1>
        <p>Questions about a find or a planner? Write here and we&apos;ll reply by email.</p>
      </header>
      <ContactForm />
      <p className="text-sm">
        We only use your name and email to reply, and delete messages after 12 months. Please don&apos;t
        send passwords, card numbers or other private details. See our{" "}
        <a href="/privacy" className="underline">privacy policy</a>.
      </p>
    </div>
  );
}
