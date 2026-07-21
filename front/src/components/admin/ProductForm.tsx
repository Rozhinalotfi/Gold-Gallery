import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Upload } from "lucide-react";
import { adminAPI, type AdminProduct, type ProductWritePayload } from "@/api/admin";
import { handleProductImageError } from "@/lib/products";

export interface ProductFormValues extends Omit<ProductWritePayload, "image"> {}

/**
 * Shared create/edit form for products. Emits a payload plus the optional
 * product image; the caller wires it to createProduct/updateProduct. (Hero
 * images are managed separately in the dedicated Hero Section page.)
 */
export function ProductForm({
  initial,
  submitting,
  submitLabel,
  onSubmit,
}: {
  initial?: AdminProduct;
  submitting: boolean;
  submitLabel: string;
  onSubmit: (values: ProductFormValues, image: File | null) => void;
}) {
  const { data: categories = [] } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: () => adminAPI.listCategories().then((r) => r.data),
  });

  const [name, setName] = useState(initial?.name ?? "");
  const [categoryId, setCategoryId] = useState<number | "">(initial?.category?.id ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [weight, setWeight] = useState(initial?.weight ?? "");
  const [unit, setUnit] = useState(initial?.unit ?? "gram");
  const [wage, setWage] = useState(initial?.wage_percent ?? "");
  const [profit, setProfit] = useState(initial?.profit_margin ?? "");
  const [stock, setStock] = useState(String(initial?.stock ?? 0));
  const [isActive, setIsActive] = useState(initial?.is_active ?? true);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(initial?.image_url ?? null);

  // Whether the selected category uses per-size inventory comes straight from
  // the backend flag — no category slugs hardcoded in the frontend.
  const sized = categories.find((c) => c.id === categoryId)?.requires_size ?? false;

  const pickImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setImage(file);
    if (file) setPreview(URL.createObjectURL(file));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !categoryId || !weight) return;
    onSubmit(
      {
        name: name.trim(),
        category_id: Number(categoryId),
        description,
        weight,
        unit,
        wage_percent: wage || null,
        profit_margin: profit || null,
        // Sized products track stock per size, so the flat field stays 0.
        stock: sized ? 0 : Number(stock) || 0,
        is_active: isActive,
      },
      image,
    );
  };

  const field =
    "w-full bg-transparent border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-gold transition-colors";
  const labelCls = "text-xs text-muted-foreground mb-1.5 block";

  return (
    <form onSubmit={submit} className="grid md:grid-cols-[1fr_240px] gap-6">
      <div className="space-y-4 order-2 md:order-1">
        <label className="block">
          <span className={labelCls}>نام محصول *</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className={field} required />
        </label>

        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block">
            <span className={labelCls}>دسته‌بندی *</span>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : "")}
              className={field}
              required
            >
              <option value="">انتخاب کنید</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={labelCls}>واحد وزن</span>
            <select value={unit} onChange={(e) => setUnit(e.target.value)} className={field}>
              <option value="gram">گرم</option>
              <option value="mithqal">مثقال</option>
            </select>
          </label>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <label className="block">
            <span className={labelCls}>وزن *</span>
            <input
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              type="number"
              step="0.001"
              dir="ltr"
              className={field}
              required
            />
          </label>
          <label className="block">
            <span className={labelCls}>اجرت (%)</span>
            <input value={wage} onChange={(e) => setWage(e.target.value)} type="number" step="0.01" dir="ltr" className={field} />
          </label>
          <label className="block">
            <span className={labelCls}>سود (%)</span>
            <input value={profit} onChange={(e) => setProfit(e.target.value)} type="number" step="0.01" dir="ltr" className={field} />
          </label>
        </div>

        <label className="block">
          <span className={labelCls}>توضیحات</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            className={field}
          />
        </label>

        {sized ? (
          <div className="text-xs text-muted-foreground bg-gold-soft/20 border border-gold/30 rounded-lg px-4 py-3">
            موجودی این دسته بر اساس <b>سایز</b> مدیریت می‌شود. پس از ذخیره، از تب «موجودی سایزها» سایزها را اضافه کنید.
          </div>
        ) : (
          <label className="block max-w-[160px]">
            <span className={labelCls}>موجودی</span>
            <input value={stock} onChange={(e) => setStock(e.target.value)} type="number" min="0" dir="ltr" className={field} />
          </label>
        )}

        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="accent-gold-deep w-4 h-4" />
          محصول فعال باشد
        </label>

        <div className="pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="bg-foreground text-ivory px-6 py-3 text-sm rounded-lg hover:bg-gold-deep transition-colors disabled:opacity-50"
          >
            {submitting ? "در حال ذخیره..." : submitLabel}
          </button>
        </div>
      </div>

      {/* Image */}
      <div className="order-1 md:order-2">
        <span className={labelCls}>تصویر محصول</span>
        <div className="aspect-square rounded-xl bg-sand overflow-hidden border border-border mb-3">
          {preview ? (
            <img src={preview} alt="" onError={handleProductImageError} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
              بدون تصویر
            </div>
          )}
        </div>
        <label className="flex items-center justify-center gap-2 border border-border rounded-lg px-4 py-2.5 text-sm cursor-pointer hover:border-gold transition-colors">
          <Upload className="w-4 h-4" />
          انتخاب تصویر
          <input type="file" accept="image/*" onChange={pickImage} className="hidden" />
        </label>
        <p className="text-[11px] text-muted-foreground mt-2">
          همان‌طور که آپلود می‌شود استفاده می‌شود (بدون تغییر) — برای کارت‌ها و لیست محصولات.
        </p>
      </div>
    </form>
  );
}
