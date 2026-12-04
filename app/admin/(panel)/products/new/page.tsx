// app/admin/(panel)/products/new/page.tsx  →  yoursite/admin/products/new
import AdminHeader from "@/components/admin/AdminHeader";
import ProductForm from "@/components/admin/ProductForm";

export default function NewProductPage() {
  return (
    <div className="grid gap-6">
      <AdminHeader eyebrow="New product" title="Add product" />
      <ProductForm />
    </div>
  );
}
