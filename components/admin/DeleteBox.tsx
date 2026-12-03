// components/admin/DeleteBox.tsx
// "Delete for good" at the bottom of an edit page. Two steps (open, then confirm), so it can't happen by accident.
type Props = {
  action: (formData: FormData) => Promise<void>;
  id: number;
  what: string; // "item" or "post"
  name: string;
  notes?: string[]; // what else changes, shown before you confirm
};

export default function DeleteBox({ action, id, what, name, notes = [] }: Props) {
  return (
    <details className="group rounded-3xl border-[1.5px] border-dashed border-brick/40 p-5">
      <summary className="cursor-pointer list-none font-semibold text-brick-text">Delete this {what}…</summary>
      <form action={action} className="mt-3 grid gap-3 text-sm">
        <input type="hidden" name="id" value={id} />
        <p>
          <b>&ldquo;{name}&rdquo;</b> will be deleted from the website and the database for good. This can&rsquo;t be undone.
          Want to hide it instead? Set its status to <b>Draft</b> and save.
        </p>
        {notes.length > 0 && (
          <ul className="list-disc pl-5">
            {notes.map((n) => <li key={n}>{n}</li>)}
          </ul>
        )}
        <label className="flex items-center gap-2">
          <input type="checkbox" name="confirm" value="yes" required className="h-5 w-5 accent-brick" />
          Yes, I&rsquo;m sure. Delete it for good.
        </label>
        <button className="min-h-11 justify-self-start rounded-full bg-brick px-5 font-semibold text-white hover:bg-brick-text">
          Delete {what}
        </button>
      </form>
    </details>
  );
}
