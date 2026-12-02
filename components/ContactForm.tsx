"use client";

import { useActionState } from "react";
import { sendMessage, type ContactState } from "@/app/contact/actions";

const start: ContactState = { ok: false, message: "", errors: {} };
const inputClass = "min-h-12 w-full rounded-xl border-[1.5px] border-floor bg-background px-4";

export default function ContactForm() {
  const [state, formAction, pending] = useActionState(sendMessage, start);

  // Sent: swap the form for a thank-you note
  if (state.ok) {
    return (
      <p role="status" className="rounded-2xl bg-wall p-5 font-semibold">
        {state.message}
      </p>
    );
  }

  const v = state.values ?? { name: "", email: "", body: "" };
  const e = state.errors;

  return (
    <form action={formAction} className="grid gap-5 rounded-2xl bg-white p-5" noValidate>
      <Field label="Your name" name="name" error={e.name}>
        <input id="name" name="name" defaultValue={v.name} autoComplete="name" className={inputClass}
          aria-invalid={!!e.name} aria-describedby={e.name ? "name-error" : undefined} />
      </Field>

      <Field label="Your email" name="email" error={e.email}>
        <input id="email" name="email" type="email" defaultValue={v.email} autoComplete="email" className={inputClass}
          aria-invalid={!!e.email} aria-describedby={e.email ? "email-error" : undefined} />
      </Field>

      <Field label="Message" name="body" error={e.body}>
        <textarea id="body" name="body" defaultValue={v.body} rows={6} className={`${inputClass} py-3`}
          aria-invalid={!!e.body} aria-describedby={e.body ? "body-error" : undefined} />
      </Field>

      {/* Bot trap: hidden from people and screen readers. Leave empty. */}
      <div aria-hidden="true" className="hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {state.message && <p role="alert" className="font-semibold text-brick-text">{state.message}</p>}

      <button type="submit" disabled={pending}
        className="min-h-11 rounded-full bg-eucalyptus px-5 font-semibold text-white hover:bg-ink disabled:opacity-60">
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}

function Field({ label, name, error, children }: { label: string; name: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1">
      <label htmlFor={name} className="text-sm font-semibold">{label}</label>
      {children}
      {error && <p id={`${name}-error`} className="text-sm text-brick-text">{error}</p>}
    </div>
  );
}
