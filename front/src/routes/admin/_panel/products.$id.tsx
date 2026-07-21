import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { adminAPI } from "@/api/admin";
import { ProductForm, type ProductFormValues } from "@/components/admin/ProductForm";
import { SizeManager } from "@/components/admin/SizeManager";
import { toast } from "sonner";

type Tab = "details" | "sizes";

export const Route = createFileRoute("/admin/_panel/products/$id")({
  validateSearch: (search: Record<string, unknown>): { tab: Tab } => ({
    tab: search.tab === "sizes" ? "sizes" : "details",
  }),
  component: EditProductPage,
});

function EditProductPage() {
  const { id } = Route.useParams();
  const { tab } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [submitting, setSubmitting] = useState(false);

  const { data: product, isLoading } = useQuery({
    queryKey: ["admin-product", id],
    queryFn: () => adminAPI.getProduct(id).then((r) => r.data),
  });

  const save = async (values: ProductFormValues, image: File | null) => {
    setSubmitting(true);
    try {
      await adminAPI.updateProduct(id, { ...values, image: image ?? undefined });
      qc.invalidateQueries({ queryKey: ["admin-product", id] });
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      // Storefront list + this product's detail (prefix match) refresh live.
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success("تغییرات ذخیره شد");
    } catch (err: any) {
      const data = err?.response?.data;
      toast.error(data?.detail || data?.image?.[0] || "ذخیره ناموفق بود");
    } finally {
      setSubmitting(false);
    }
  };

  const setTab = (t: Tab) =>
    navigate({ to: "/admin/products/$id", params: { id }, search: { tab: t }, replace: true });

  if (isLoading || !product) {
    return <div className="text-sm text-muted-foreground">در حال بارگذاری...</div>;
  }

  const tabBtn = (t: Tab, label: string) => (
    <button
      onClick={() => setTab(t)}
      className={`px-4 py-2 text-sm border-b-2 -mb-px transition-colors ${
        tab === t ? "border-gold text-gold-deep font-medium" : "border-transparent text-muted-foreground hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-6">
      <Link to="/admin/products" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-gold">
        <ArrowRight className="w-4 h-4" />
        بازگشت به محصولات
      </Link>
      <h1 className="text-2xl font-light">{product.name}</h1>

      <div className="flex gap-2 border-b border-border">
        {tabBtn("details", "جزئیات محصول")}
        {product.requires_size && tabBtn("sizes", "موجودی سایزها")}
      </div>

      {tab === "sizes" && product.requires_size ? (
        <SizeManager productId={product.id} />
      ) : (
        <ProductForm
          initial={product}
          submitting={submitting}
          submitLabel="ذخیره تغییرات"
          onSubmit={save}
        />
      )}
    </div>
  );
}
