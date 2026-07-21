import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Pencil, Trash2, Boxes } from "lucide-react";
import { adminAPI, type AdminProduct } from "@/api/admin";
import { formatPrice, toFa } from "@/lib/format";
import { handleProductImageError } from "@/lib/products";
import { useCategories } from "@/lib/products-api";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/_panel/products/")({
  component: ProductsPage,
});

function ProductsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const { data: categories = [] } = useCategories();

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["admin-products", { search, category }],
    queryFn: () =>
      adminAPI
        .listProducts({
          search: search || undefined,
          category: category || undefined,
        })
        .then((r) => r.data),
  });

  const remove = async (p: AdminProduct) => {
    if (!confirm(`حذف «${p.name}»؟ این عملیات قابل بازگشت نیست.`)) return;
    try {
      await adminAPI.deleteProduct(p.id);
      toast.success("محصول حذف شد");
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["products"] }); // storefront, live
      qc.invalidateQueries({ queryKey: ["categories"] });
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "حذف ناموفق بود (نیاز به دسترسی مدیر ارشد)");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="font-serif-en text-[11px] text-gold mb-1">PRODUCTS</div>
          <h1 className="text-2xl font-light">محصولات</h1>
        </div>
        <Link
          to="/admin/products/new"
          className="flex items-center gap-2 bg-foreground text-ivory px-4 py-2.5 text-sm rounded-lg hover:bg-gold-deep transition-colors"
        >
          <Plus className="w-4 h-4" />
          محصول جدید
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 -translate-y-1/2 start-3 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجوی نام محصول..."
            className="w-full bg-transparent border border-border rounded-lg ps-9 pe-4 py-2.5 text-sm focus:outline-none focus:border-gold"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="border border-border rounded-lg px-4 py-2.5 text-sm bg-transparent focus:outline-none focus:border-gold"
        >
          <option value="">همه دسته‌ها</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="lux-card overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">در حال بارگذاری...</div>
        ) : products.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">محصولی یافت نشد.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-sand/50 text-muted-foreground text-xs">
                <tr>
                  <th className="text-start font-medium px-4 py-3">محصول</th>
                  <th className="text-start font-medium px-4 py-3 hidden md:table-cell">دسته</th>
                  <th className="text-start font-medium px-4 py-3">قیمت</th>
                  <th className="text-start font-medium px-4 py-3">موجودی</th>
                  <th className="text-start font-medium px-4 py-3 hidden sm:table-cell">وضعیت</th>
                  <th className="text-end font-medium px-4 py-3">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-gold-soft/10 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-sand overflow-hidden shrink-0">
                          {p.image_url && (
                            <img
                              src={p.image_url}
                              alt=""
                              onError={handleProductImageError}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <span className="font-medium line-clamp-1">{p.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">
                      {p.category ? p.category.name : "—"}
                    </td>
                    <td className="px-4 py-3">{formatPrice(p.final_price)}</td>
                    <td className="px-4 py-3">
                      <span className={p.total_stock <= 2 ? "text-rose-600" : ""}>
                        {toFa(p.total_stock)}
                      </span>
                      {p.requires_size && (
                        <span className="text-[10px] text-muted-foreground ms-1">(سایزی)</span>
                      )}
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <span
                        className={`text-[11px] px-2 py-1 rounded-full ${
                          p.is_active
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {p.is_active ? "فعال" : "غیرفعال"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {p.requires_size && (
                          <Link
                            to="/admin/products/$id"
                            params={{ id: String(p.id) }}
                            search={{ tab: "sizes" }}
                            className="p-2 rounded-lg hover:bg-gold-soft/40 text-gold-deep"
                            title="موجودی سایزها"
                          >
                            <Boxes className="w-4 h-4" />
                          </Link>
                        )}
                        <button
                          onClick={() =>
                            navigate({
                              to: "/admin/products/$id",
                              params: { id: String(p.id) },
                              search: { tab: "details" },
                            })
                          }
                          className="p-2 rounded-lg hover:bg-gold-soft/40"
                          title="ویرایش"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => remove(p)}
                          className="p-2 rounded-lg hover:bg-rose-50 text-rose-600"
                          title="حذف"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
