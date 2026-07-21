import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Upload, Trash2, Eye, EyeOff, Check } from "lucide-react";
import { adminAPI, type AdminHeroImage } from "@/api/admin";
import { toFa } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/_panel/hero")({
  component: HeroManagementPage,
});

const checker =
  "bg-[repeating-conic-gradient(#0000000a_0_25%,#0000_0_50%)] bg-[length:16px_16px]";

function HeroManagementPage() {
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [orderDrafts, setOrderDrafts] = useState<Record<number, string>>({});

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["admin-hero"],
    queryFn: () => adminAPI.listHero().then((r) => r.data),
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin-hero"] });
    // Storefront hero feed (shared QueryClient) updates live — no redeploy.
    qc.invalidateQueries({ queryKey: ["hero-images"] });
  };

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    setFile(f);
    if (f) setPreview(URL.createObjectURL(f));
  };

  const upload = async () => {
    if (!file) return toast.error("یک تصویر انتخاب کنید");
    setBusy(true);
    try {
      await adminAPI.createHero({ image: file, title, order: items.length });
      setFile(null);
      setPreview(null);
      setTitle("");
      refresh();
      toast.success("تصویر هیرو اضافه شد (پس‌زمینه به‌صورت خودکار حذف می‌شود)");
    } catch (err: any) {
      toast.error(err?.response?.data?.image?.[0] || err?.response?.data?.detail || "آپلود ناموفق بود");
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (h: AdminHeroImage) => {
    try {
      await adminAPI.updateHero(h.id, { is_active: !h.is_active });
      refresh();
    } catch {
      toast.error("به‌روزرسانی ناموفق بود");
    }
  };

  const saveOrder = async (h: AdminHeroImage) => {
    const raw = orderDrafts[h.id];
    if (raw === undefined) return;
    try {
      await adminAPI.updateHero(h.id, { order: Number(raw) || 0 });
      setOrderDrafts((d) => {
        const n = { ...d };
        delete n[h.id];
        return n;
      });
      refresh();
      toast.success("ترتیب ذخیره شد");
    } catch {
      toast.error("ذخیره ترتیب ناموفق بود");
    }
  };

  const remove = async (h: AdminHeroImage) => {
    if (!confirm("حذف این تصویر هیرو؟ فایل‌های مشترک با محصولات حذف نمی‌شوند.")) return;
    try {
      await adminAPI.deleteHero(h.id);
      refresh();
      toast.success("حذف شد");
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "حذف ناموفق بود (نیاز به دسترسی مدیر ارشد)");
    }
  };

  const field =
    "bg-transparent border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-gold";

  return (
    <div className="space-y-6">
      <div>
        <div className="font-serif-en text-[11px] text-gold mb-1">HERO SECTION</div>
        <h1 className="text-2xl font-light">مدیریت بخش هیرو</h1>
        <p className="text-sm text-muted-foreground mt-2">
          تصاویر اسلایدر صفحه اصلی. پس‌زمینه به‌صورت خودکار حذف می‌شود (نسخه شفاف) — فقط برای این بخش.
        </p>
      </div>

      {/* Upload */}
      <div className="lux-card p-5 flex flex-wrap items-end gap-4">
        <div>
          <span className="text-xs text-muted-foreground mb-1.5 block">تصویر</span>
          <div className={`w-24 h-24 rounded-lg overflow-hidden border border-border mb-2 ${checker}`}>
            {preview ? (
              <img src={preview} alt="" className="w-full h-full object-contain" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[11px] text-muted-foreground">
                پیش‌نمایش
              </div>
            )}
          </div>
          <label className="inline-flex items-center gap-2 border border-border rounded-lg px-3 py-2 text-sm cursor-pointer hover:border-gold transition-colors">
            <Upload className="w-4 h-4" />
            انتخاب
            <input type="file" accept="image/*" onChange={pick} className="hidden" />
          </label>
        </div>
        <label className="block">
          <span className="text-xs text-muted-foreground mb-1.5 block">عنوان (اختیاری)</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className={`${field} w-48`} />
        </label>
        <button
          onClick={upload}
          disabled={busy || !file}
          className="bg-foreground text-ivory px-5 py-2.5 text-sm rounded-lg hover:bg-gold-deep transition-colors disabled:opacity-50"
        >
          {busy ? "در حال آپلود..." : "افزودن به هیرو"}
        </button>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="text-sm text-muted-foreground">در حال بارگذاری...</div>
      ) : items.length === 0 ? (
        <div className="lux-card p-8 text-center text-sm text-muted-foreground">
          هنوز تصویری برای هیرو اضافه نشده است.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((h) => {
            const draft = orderDrafts[h.id];
            const dirty = draft !== undefined && draft !== String(h.order);
            return (
              <div key={h.id} className={`lux-card overflow-hidden ${!h.is_active ? "opacity-60" : ""}`}>
                <div className={`aspect-[4/3] ${checker} flex items-center justify-center`}>
                  {h.image_url && (
                    <img src={h.image_url} alt={h.title} className="w-full h-full object-contain" />
                  )}
                </div>
                <div className="p-3 space-y-2">
                  <div className="text-sm font-medium line-clamp-1">{h.title || "بدون عنوان"}</div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">ترتیب:</span>
                    <input
                      value={draft ?? String(h.order)}
                      onChange={(e) => setOrderDrafts((d) => ({ ...d, [h.id]: e.target.value }))}
                      type="number"
                      dir="ltr"
                      className={`${field} w-16 py-1`}
                    />
                    <button
                      onClick={() => saveOrder(h)}
                      disabled={!dirty}
                      className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 disabled:opacity-30"
                      title="ذخیره ترتیب"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <div className="flex-1" />
                    <button
                      onClick={() => toggleActive(h)}
                      className="p-1.5 rounded-lg hover:bg-gold-soft/40"
                      title={h.is_active ? "غیرفعال‌سازی" : "فعال‌سازی"}
                    >
                      {h.is_active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => remove(h)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                      title="حذف"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {h.is_active ? "فعال" : "غیرفعال"} · #{toFa(h.id)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
