// app/admin/(panel)/products/[id]/page.tsx  →  yoursite/admin/products/3
import { Suspense } from "react";
import { notFound } from "next/navigation";
import AdminHeader from "@/components/admin/AdminHeader";
import DeleteBox from "@/components/admin/DeleteBox";
import ProductForm from "@/components/admin/ProductForm";
import { deleteProduct } from "@/app/admin/product-actions";
import { requireAdmin } from "@/lib/auth";
import { getProduct } from "@/lib/products";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> };

export default function EditProductPage(props: Props) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <EditProduct {...props} />
    </Suspense>
  );
}

async function EditProduct({ params, searchParams }: Props) {
  await requireAdmin();
  const { id } = await params;
  const { saved } = await searchParams;
  const product = await getProduct(Number(id) || 0);
  if (!product) notFound();

  return (
    <div className="grid gap-6">
      <AdminHeader eyebrow="Edit product" title={product.name} />
      {saved && (
        <p role="status" className="rounded-2xl bg-wall p-4 font-semibold">
          Saved. {product.status === "published" ? "It's on the Shop page" : "It's a draft, so only you can see it"}
          {product.status === "published" && product.spotlight ? ", and in the big yellow box." : "."}
        </p>
      )}
      <ProductForm product={product} />
      <DeleteBox action={deleteProduct} id={product.id} what="product" name={product.name}
        notes={["It's only taken off this website. Your listing in the shop stays as it is.", "Its uploaded picture is deleted too, unless something else still uses it."]} />
    </div>
  );
}
