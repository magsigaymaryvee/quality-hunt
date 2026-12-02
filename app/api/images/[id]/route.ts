// app/api/images/[id]/route.ts  →  yoursite/api/images/12
// Shows a photo that was uploaded from the admin (see lib/uploads.ts).
import { sql } from "@/lib/db";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rows = await sql()`select content_type, data from uploaded_images where id = ${Number(id) || 0}`;
  if (rows.length === 0) return new Response("Not found", { status: 404 });

  const bytes = Uint8Array.from(atob(rows[0].data as string), (c) => c.charCodeAt(0));
  return new Response(bytes, {
    headers: {
      "Content-Type": rows[0].content_type as string,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
      // an uploaded photo never changes (a new upload gets a new number), so browsers can keep it
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
