import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Check } from "lucide-react";
import { adminAPI, type AdminSizeRow } from "@/api/admin";
import { toFa } from "@/lib/format";
import { toast } from "sonner";

/**
 * Per-size stock editor for rings/bracelets. Add sizes (incl. "فری‌سایز"),
 * edit each quantity inline, and remove sizes — all reflected immediately in
 * the storefront via the shared backend inventory.
 */
export function SizeManager({ productId }: { productId: number | string }) {
  const qc = useQueryClient();
  const [newSize, setNewSize] = useState("");
  const [newQty, setNewQty] = useState("1");
  const [drafts, setDrafts] = useState<Record<number, string>>({});

  const { data: sizes = [], isLoading } = useQuery({
    queryKey: ["admin-sizes", productId],
    queryFn: () => adminAPI.listSizes(productId).then((r) => r.data),
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin-sizes", productId] });
    qc.invalidateQueries({ queryKey: ["admin-products"] });
    // Storefront keys (shared QueryClient) so stock/sizes update live there too.
    qc.invalidateQueries({ queryKey: ["products"] });
  };

  const add = async () => {
    const size = newSize.trim();
    if (!size) return toast.error("نام سایز را وارد کنید");
    try {
      await adminAPI.addSize(productId, size, Number(newQty) || 0);
      setNewSize("");
      setNewQty("1");
      refresh();
      toast.success("سایز اضافه شد");
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || err?.response?.data?.[0] || "افزودن ناموفق بود");
    }
  };

  const saveQty = async (row: AdminSizeRow) => {
    const raw = drafts[row.id];
    if (raw === undefined) return;
    const qty = Number(raw);
    if (Number.isNaN(qty) || qty < 0) return toast.error("مقدار نامعتبر");
    try {
      await adminAPI.updateSize(productId, row.id, { stock_quantity: qty });
      setDrafts((d) => {
        const next = { ...d };
        delete next[row.id];
        return next;
      });
      refresh();
      toast.success("موجودی به‌روزرسانی شد");
    } catch {
      toast.error("به‌روزرسانی ناموفق بود");
    }
  };

  const remove = async (row: AdminSizeRow) => {
    if (!confirm(`حذف سایز «${row.size}»؟`)) return;
    try {
      await adminAPI.deleteSize(productId, row.id);
      refresh();
      toast.success("سایز حذف شد");
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "حذف ناموفق بود (نیاز به دسترسی مدیر ارشد)");
    }
  };

  const field =
    "bg-transparent border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-gold";

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        موجودی را برای هر سایز مدیریت کنید. «فری‌سایز» را هم می‌توانید مانند یک سایز معمولی اضافه کنید.
      </p>

      {/* Add row */}
      <div className="flex flex-wrap items-end gap-3 lux-card p-4">
        <label className="block">
          <span className="text-xs text-muted-foreground mb-1.5 block">سایز</span>
          <input
            value={newSize}
            onChange={(e) => setNewSize(e.target.value)}
            placeholder="مثلاً 54 یا فری‌سایز"
            className={`${field} w-40`}
          />
        </label>
        <label className="block">
          <span className="text-xs text-muted-foreground mb-1.5 block">موجودی</span>
          <input
            value={newQty}
            onChange={(e) => setNewQty(e.target.value)}
            type="number"
            min="0"
            dir="ltr"
            className={`${field} w-28`}
          />
        </label>
        <button
          onClick={add}
          className="flex items-center gap-2 bg-foreground text-ivory px-4 py-2 text-sm rounded-lg hover:bg-gold-deep transition-colors"
        >
          <Plus className="w-4 h-4" />
          افزودن
        </button>
      </div>

      {/* Existing rows */}
      {isLoading ? (
        <div className="text-sm text-muted-foreground">در حال بارگذاری...</div>
      ) : sizes.length === 0 ? (
        <div className="lux-card p-6 text-center text-sm text-muted-foreground">
          هنوز سایزی ثبت نشده است.
        </div>
      ) : (
        <div className="lux-card overflow-hidden divide-y divide-border">
          {sizes.map((row) => {
            const draft = drafts[row.id];
            const dirty = draft !== undefined && draft !== String(row.stock_quantity);
            return (
              <div key={row.id} className="flex items-center gap-4 px-5 py-3">
                <div className="flex-1 font-medium">{row.size}</div>
                <input
                  value={draft ?? String(row.stock_quantity)}
                  onChange={(e) => setDrafts((d) => ({ ...d, [row.id]: e.target.value }))}
                  type="number"
                  min="0"
                  dir="ltr"
                  className={`${field} w-24`}
                />
                <button
                  onClick={() => saveQty(row)}
                  disabled={!dirty}
                  className="p-2 rounded-lg text-emerald-700 hover:bg-emerald-50 disabled:opacity-30"
                  title="ذخیره"
                >
                  <Check className="w-4 h-4" />
                </button>
                <button
                  onClick={() => remove(row)}
                  className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"
                  title="حذف"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
          <div className="px-5 py-3 text-xs text-muted-foreground bg-sand/40">
            مجموع موجودی: {toFa(sizes.reduce((s, r) => s + r.stock_quantity, 0))}
          </div>
        </div>
      )}
    </div>
  );
}
