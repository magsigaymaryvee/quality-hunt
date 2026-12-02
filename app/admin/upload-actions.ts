"use server";

import { requireAdmin } from "@/lib/auth";
import { saveUploadedImage } from "@/lib/uploads";

// Saves a photo for the middle of a post (the "Add photo" button above Post text).
// Returns the photo's address on this site, or a message to show.
export async function uploadPostPhoto(dataUrl: string): Promise<{ url: string } | { error: string }> {
  await requireAdmin(); // only you
  try {
    return await saveUploadedImage(dataUrl);
  } catch {
    return { error: "The photo couldn't be saved. Did you run db/week-20.sql in Neon?" };
  }
}
