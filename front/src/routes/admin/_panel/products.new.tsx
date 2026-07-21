import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { adminAPI } from "@/api/admin";
import { ProductForm, type ProductFormValues } from "@/components/admin/ProductForm";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/_panel/products/new")({
  component: NewProductPage,
});

function NewProductPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [submitting, setSubmitting] = useState(false);

  const create = async (values: ProductFormValues, image: File | null) => {
    setSubmitting(true);
    try {
      const res = await adminAPI.createProduct({ ...values, image });
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["products"] }); // appears on storefront immediately
      toast.success("محصول ایجاد شد");
      // Jump to the edit page so sized products can get their sizes added.
      navigate({
        to: "/admin/products/$id",
        params: { id: String(res.data.id) },
        search: res.data.requires_size ? { tab: "sizes" } : { tab: "details" },
      });
    } catch (err: any) {
      const data = err?.response?.data;
      toast.error(data?.detail || data?.image?.[0] || "ایجاد محصول ناموفق بود");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link to="/admin/products" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-gold">
        <ArrowRight className="w-4 h-4" />
        بازگشت به محصولات
      </Link>
      <h1 className="text-2xl font-light">محصول جدید</h1>
      <ProductForm submitting={submitting} submitLabel="ایجاد محصول" onSubmit={create} />
    </div>
  );
}
