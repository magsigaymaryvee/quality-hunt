// app/admin/(panel)/items/new/page.tsx  →  yoursite/admin/items/new
import ItemForm from "@/components/ItemForm";
import AdminHeader from "@/components/admin/AdminHeader";

export default function NewItemPage() {
  return (
    <div className="grid gap-6">
      <AdminHeader eyebrow="New item" title="Add item" />
      <ItemForm />
    </div>
  );
}