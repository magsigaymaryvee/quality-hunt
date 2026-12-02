"use server"; // runs only on the server

import { z } from "zod";
import { sql } from "@/lib/db";

export type ContactState = {
  ok: boolean;
  message: string;
  errors: Record<string, string>;
  values?: Record<string, string>; // what they typed, so nothing is lost on an error
};

const ContactSchema = z.object({
  name: z.string().trim().min(1, "Please add your name.").max(80, "Keep your name under 80 characters."),
  email: z.email("That email doesn't look right.").max(200),
  body: z.string().trim().min(10, "Write a little more (10+ characters).").max(2000, "Keep it under 2,000 characters."),
});

export async function sendMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const values = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? "").trim(),
    body: String(formData.get("body") ?? ""),
  };

  // Bot trap: a hidden box people never see. Bots fill every box.
  // Pretend it worked so the bot doesn't learn anything.
  if (String(formData.get("website") ?? "") !== "") {
    return { ok: true, message: "Thanks! Your message is on its way.", errors: {} };
  }

  const parsed = ContactSchema.safeParse(values);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { ok: false, message: "Please fix the marked fields.", errors, values };
  }

  const db = sql();
  const msg = parsed.data;

  // Spam limit: max 3 messages from one email per hour
  const [recent] = await db`
    select count(*)::int as n from messages
    where lower(email) = lower(${msg.email}) and created_at > now() - interval '1 hour'`;
  if (recent.n >= 3) {
    return { ok: false, message: "You've sent a few messages already. Please try again in an hour.", errors: {}, values };
  }

  // Flood limit: max 30 messages per hour for the whole site, so a bot using many fake emails
  // can't fill the inbox or the database. Real visitors almost never hit this.
  const [all] = await db`select count(*)::int as n from messages where created_at > now() - interval '1 hour'`;
  if (all.n >= 30) {
    return { ok: false, message: "We're getting a lot of messages right now. Please try again in an hour.", errors: {}, values };
  }

  await db`insert into messages (name, email, body) values (${msg.name}, ${msg.email}, ${msg.body})`;
  return { ok: true, message: "Thanks! Your message is on its way. We'll reply by email.", errors: {} };
}
