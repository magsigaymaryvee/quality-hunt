"use client"; // picks a photo from your computer, so it runs in the browser

import { useRef, useState } from "react";
import { uploadPostPhoto } from "@/app/admin/upload-actions";

const MAX_SIDE = 1600; // longest side after shrinking: sharp on screens, still quick to load

// Shrinks a photo in the browser, keeping its own shape (tall stays tall, wide stays wide)
async function shrink(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const cv = document.createElement("canvas");
  cv.width = Math.round(bmp.width * s);
  cv.height = Math.round(bmp.height * s);
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#ffffff"; // see-through PNGs get a white background
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
  bmp.close();
  return cv.toDataURL("image/jpeg", 0.85);
}

// "Add photo" for the Post text box: upload a photo from your computer, describe it,
// and the picture line is put into the text where your cursor was.
export default function PhotoInsertButton({ textareaId }: { textareaId: string }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const cursor = useRef(0);
  const [ready, setReady] = useState<{ data: string } | null>(null);
  const [alt, setAlt] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);

  const box = () => document.getElementById(textareaId) as HTMLTextAreaElement | null;

  function choose() {
    cursor.current = box()?.selectionStart ?? box()?.value.length ?? 0; // remember where you were typing
    setNote(null);
    fileInput.current?.click();
  }

  async function picked(file: File | undefined) {
    if (fileInput.current) fileInput.current.value = ""; // so the same file can be picked again
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setNote({ text: "Choose a JPG, PNG or WebP photo.", bad: true });
      return;
    }
    try {
      setReady({ data: await shrink(file) });
      setAlt("");
    } catch {
      setNote({ text: "That photo couldn't be opened. Try another one.", bad: true });
    }
  }

  async function insert() {
    if (!ready) return;
    setBusy(true);
    const saved = await uploadPostPhoto(ready.data);
    setBusy(false);
    if ("error" in saved) {
      setNote({ text: saved.error, bad: true });
      return;
    }
    const ta = box();
    if (ta) {
      const words = alt.trim().replace(/[[\]]/g, "") || "Photo";
      const before = ta.value.slice(0, cursor.current), after = ta.value.slice(cursor.current);
      // the picture needs its own line, with a blank line before and after
      const pre = before === "" || before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
      const post = after.startsWith("\n\n") ? "" : after.startsWith("\n") ? "\n" : "\n\n";
      const line = `${pre}![${words}](${saved.url})${post}`;
      ta.value = before + line + after;
      ta.dispatchEvent(new Event("input", { bubbles: true })); // lets the form's live source check update
      const end = before.length + line.length;
      ta.focus();
      ta.setSelectionRange(end, end);
    }
    setReady(null);
    setNote({ text: "✓ Photo added to the text. It's saved with the post when you click Save." });
  }

  return (
    <div className="grid gap-2">
      <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => picked(e.target.files?.[0])} />
      <button
        type="button"
        onClick={choose}
        className="justify-self-start min-h-10 rounded-full bg-mustard px-4 text-sm font-semibold text-ink hover:bg-mustard-soft transition-colors"
      >
        📷 Add photo from your computer
      </button>

      {ready && (
        <div className="grid gap-3 rounded-2xl bg-wall p-3 md:grid-cols-[160px_1fr] items-start">
          <img src={ready.data} alt="" className="w-full max-h-40 rounded-xl bg-white object-contain" />
          <div className="grid gap-2">
            <label htmlFor="photo-alt" className="text-sm font-semibold">What does the photo show?</label>
            <input
              id="photo-alt"
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              placeholder="e.g. Step 2: the three piles on the bed"
              className="min-h-11 w-full rounded-xl border-[1.5px] border-floor bg-white px-3 text-sm focus:border-eucalyptus"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault(); // don't save the whole form
                  insert();
                }
              }}
            />
            <p className="text-xs text-ink/70">Shown under the photo, and read aloud for people who can&apos;t see it.</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={insert}
                disabled={busy}
                className="min-h-10 rounded-full bg-eucalyptus px-4 text-sm font-semibold text-white hover:bg-ink disabled:opacity-60 transition-colors"
              >
                {busy ? "Uploading…" : "Put it in the text"}
              </button>
              <button type="button" onClick={() => setReady(null)} className="min-h-10 rounded-full px-4 text-sm font-semibold hover:bg-white">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {note && <p role="status" className={`text-sm ${note.bad ? "font-semibold text-brick-text" : "text-eucalyptus font-semibold"}`}>{note.text}</p>}
    </div>
  );
}
