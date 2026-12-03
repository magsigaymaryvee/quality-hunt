// app/admin/(panel)/items/page.tsx  →  yoursite/admin/items
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import AdminHeader from "@/components/admin/AdminHeader";
import StatusPill from "@/components/admin/StatusPill";
import { itemStatusLabel, listItems } from "@/lib/items";

export default function ItemsPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  return (
    <div className="grid gap-6">
      <AdminHeader eyebrow="Amazon finds" title="Items" action={{ href: "/admin/items/new", label: "Add item" }} />
      <Suspense fallback={null}>
        <DeletedNote searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<p>Loading…</p>}>
        <ItemTable />
      </Suspense>
    </div>
  );
}

async function ItemTable() {
  await requireAdmin();
  const items = await listItems();
  if (items.length === 0) return <p className="rounded-3xl bg-white p-6">No items yet. Add your first find!</p>;

  return (
    <div className="overflow-x-auto rounded-3xl bg-white p-2">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-floor text-xs uppercase tracking-wider text-ink/70">
          <tr>
            <th className="p-3">Name</th>
            <th className="p-3">Slot</th>
            <th className="p-3">Status</th>
            <th className="p-3">Drawings</th>
            <th className="p-3"><span className="sr-only">Edit</span></th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-b border-dashed border-floor last:border-0 hover:bg-background">
              <td className="p-3 font-semibold"><Link href={`/admin/items/${item.id}`} className="hover:underline underline-offset-4">{item.name}</Link></td>
              <td className="p-3 capitalize">{item.slot}</td>
              <td className="p-3"><StatusPill status={itemStatusLabel(item)} /></td>
              <td className={`p-3 ${item.drawings < 2 ? "font-semibold text-brick-text" : ""}`}>{item.drawings} of 2</td>
              <td className="p-3 text-right">
                <Link href={`/admin/items/${item.id}`} className="font-semibold text-eucalyptus underline">Edit</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
async function DeletedNote({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  if (!deleted) return null;
  return <p role="status" className="rounded-2xl bg-wall p-4 font-semibold">✓ Deleted. The item is gone from the website and the database.</p>;
}
