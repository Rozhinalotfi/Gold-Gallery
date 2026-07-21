import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Check, X } from "lucide-react";
import { adminAPI, type AdminCategory } from "@/api/admin";
import { toFa } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/_panel/categories")({
  component: CategoriesPage,
});

const slugify = (s: string) =>
  s.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");

function CategoriesPage() {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [editName, setEditName] = useState("");

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: () => adminAPI.listCategories().then((r) => r.data),
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin-categories"] });
    // Storefront category list (menu, home carousel, nav) — shared QueryClient.
    qc.invalidateQueries({ queryKey: ["categories"] });
    qc.invalidateQueries({ queryKey: ["products"] });
  };

  const create = async () => {
    if (!name.trim()) return toast.error("نام دسته را وارد کنید");
    const finalSlug = (slug || slugify(name)).trim();
    if (!finalSlug) return toast.error("اسلاگ نامعتبر است");
    try {
      await adminAPI.createCategory(name.trim(), finalSlug);
      setName("");
      setSlug("");
      refresh();
      toast.success("دسته‌بندی ایجاد شد");
    } catch (err: any) {
      toast.error(err?.response?.data?.slug?.[0] || err?.response?.data?.detail || "ایجاد ناموفق بود");
    }
  };

  const saveEdit = async (cat: AdminCategory) => {
    if (!editName.trim()) return;
    try {
      await adminAPI.updateCategory(cat.id, { name: editName.trim() });
      setEditing(null);
      refresh();
      toast.success("ذخیره شد");
    } catch {
      toast.error("ذخیره ناموفق بود");
    }
  };

  const remove = async (cat: AdminCategory) => {
    if (cat.product_count > 0)
      return toast.error("ابتدا محصولات این دسته را جابه‌جا یا حذف کنید");
    if (!confirm(`حذف دسته «${cat.name}»؟`)) return;
    try {
      await adminAPI.deleteCategory(cat.id);
      refresh();
      toast.success("دسته حذف شد");
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "حذف ناموفق بود (نیاز به دسترسی مدیر ارشد)");
    }
  };

  const field =
    "bg-transparent border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-gold";

  return (
    <div className="space-y-6">
      <div>
        <div className="font-serif-en text-[11px] text-gold mb-1">CATEGORIES</div>
        <h1 className="text-2xl font-light">دسته‌بندی‌ها</h1>
      </div>

      <div className="flex flex-wrap items-end gap-3 lux-card p-4">
        <label className="block">
          <span className="text-xs text-muted-foreground mb-1.5 block">نام دسته</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className={`${field} w-44`} />
        </label>
        <label className="block">
          <span className="text-xs text-muted-foreground mb-1.5 block">اسلاگ (انگلیسی)</span>
          <input
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder={name ? slugify(name) : "rings"}
            dir="ltr"
            className={`${field} w-44 text-left`}
          />
        </label>
        <button
          onClick={create}
          className="flex items-center gap-2 bg-foreground text-ivory px-4 py-2 text-sm rounded-lg hover:bg-gold-deep transition-colors"
        >
          <Plus className="w-4 h-4" />
          افزودن
        </button>
      </div>

      <div className="lux-card overflow-hidden divide-y divide-border">
        {isLoading ? (
          <div className="p-6 text-center text-sm text-muted-foreground">در حال بارگذاری...</div>
        ) : (
          categories.map((cat) => (
            <div key={cat.id} className="flex items-center gap-4 px-5 py-3.5">
              {editing === cat.id ? (
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className={`${field} flex-1`}
                  autoFocus
                />
              ) : (
                <div className="flex-1">
                  <span className="font-medium">{cat.name}</span>
                  <span className="text-xs text-muted-foreground ms-2" dir="ltr">
                    {cat.slug}
                  </span>
                </div>
              )}
              <span className="text-xs text-muted-foreground">{toFa(cat.product_count)} محصول</span>
              {editing === cat.id ? (
                <>
                  <button onClick={() => saveEdit(cat)} className="p-2 rounded-lg text-emerald-700 hover:bg-emerald-50">
                    <Check className="w-4 h-4" />
                  </button>
                  <button onClick={() => setEditing(null)} className="p-2 rounded-lg text-muted-foreground hover:bg-muted">
                    <X className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setEditing(cat.id);
                      setEditName(cat.name);
                    }}
                    className="p-2 rounded-lg hover:bg-gold-soft/40"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button onClick={() => remove(cat)} className="p-2 rounded-lg text-rose-600 hover:bg-rose-50">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
