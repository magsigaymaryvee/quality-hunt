// lib/uploads.ts
// Photos uploaded from the admin (e.g. a post's cover picture). The browser shrinks the photo
// first, then it's stored in the uploaded_images table and shown from /api/images/<id>.
import "server-only";
import { sql } from "@/lib/db";

const MAX_BYTES = 2_000_000; // 2 MB after shrinking (a 1600px photo is usually 150–400 KB)

// The first bytes of each allowed picture type. We check the real bytes, not just the label,
// so a file pretending to be a photo is refused.
function realType(bytes: Uint8Array): string | null {
  const at = (i: number, ...b: number[]) => b.every((v, k) => bytes[i + k] === v);
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (at(0, 0x89, 0x50, 0x4e, 0x47)) return "image/png";
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  return null;
}

/**
 * Checks and saves an uploaded photo sent as "data:image/...;base64,...".
 * Returns { url } on success or { error } with a message for the form.
 */
export async function saveUploadedImage(dataUrl: string): Promise<{ url: string } | { error: string }> {
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) return { error: "That file didn't look like a photo. Use a JPG, PNG or WebP." };

  const base64 = match[2];
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  } catch {
    return { error: "That photo couldn't be read. Try choosing it again." };
  }
  if (bytes.length > MAX_BYTES) return { error: "That photo is too big, even after shrinking. Try a smaller one." };

  const type = realType(bytes);
  if (!type) return { error: "That file didn't look like a photo. Use a JPG, PNG or WebP." };

  const rows = await sql()`
    insert into uploaded_images (content_type, data) values (${type}, ${base64}) returning id`;
  return { url: `/api/images/${rows[0].id}` };
}

/** true for the address of a photo uploaded here, e.g. /api/images/12 */
export const isUploadedImagePath = (value: string) => /^\/api\/images\/\d+$/.test(value);

/**
 * Deletes uploaded photos that nothing uses any more: not a post's cover, not inside a post's text,
 * not an item's picture. Photos uploaded in the last day are always kept, so a photo you just added
 * to a form you haven't saved yet is never lost. Returns how many were deleted.
 */
export async function removeUnusedImages(): Promise<number> {
  const rows = await sql()`
    delete from uploaded_images u
    where u.created_at < now() - interval '1 day'
      and not exists (select 1 from posts p
        where p.image_url = '/api/images/' || u.id or p.body ~ ('/api/images/' || u.id || '([^0-9]|$)'))
      and not exists (select 1 from items i where i.image_url = '/api/images/' || u.id)
      and not exists (select 1 from shop_products pr where pr.image_url = '/api/images/' || u.id)
    returning u.id`;
  return rows.length;
}
