import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronUp } from "lucide-react";
import { adminAPI } from "@/api/admin";
import { toFa } from "@/lib/format";
import { handleProductImageError } from "@/lib/products";
import { SizeManager } from "@/components/admin/SizeManager";

export const Route = createFileRoute("/admin/_panel/inventory")({
  component: InventoryPage,
});

function InventoryPage() {
  const [open, setOpen] = useState<number | null>(null);

  // Only products that manage stock per size (rings/bracelets).
  const { data: products = [], isLoading } = useQuery({
    queryKey: ["admin-products", "sized"],
    queryFn: () => adminAPI.listProducts().then((r) => r.data.filter((p) => p.requires_size)),
  });

  return (
    <div className="space-y-6">
      <div>
        <div className="font-serif-en text-[11px] text-gold mb-1">INVENTORY</div>
        <h1 className="text-2xl font-light">موجودی سایزها</h1>
        <p className="text-sm text-muted-foreground mt-2">
          مدیریت موجودی هر سایز برای انگشتر و دستبند. تغییرات بلافاصله در فروشگاه اعمال می‌شود.
        </p>
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground">در حال بارگذاری...</div>
      ) : products.length === 0 ? (
        <div className="lux-card p-8 text-center text-sm text-muted-foreground">
          محصول سایزداری یافت نشد.
        </div>
      ) : (
        <div className="space-y-3">
          {products.map((p) => {
            const isOpen = open === p.id;
            return (
              <div key={p.id} className="lux-card overflow-hidden">
                <button
                  onClick={() => setOpen(isOpen ? null : p.id)}
                  className="w-full flex items-center gap-4 px-5 py-4 text-start hover:bg-gold-soft/10 transition-colors"
                >
                  <div className="w-11 h-11 rounded-lg bg-sand overflow-hidden shrink-0">
                    {p.image_url && (
                      <img src={p.image_url} alt="" onError={handleProductImageError} className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium line-clamp-1">{p.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {p.category ? p.category.name : ""}
                    </div>
                  </div>
                  <div className="text-sm shrink-0">
                    <span className={p.total_stock <= 2 ? "text-rose-600" : "text-muted-foreground"}>
                      موجودی: {toFa(p.total_stock)}
                    </span>
                  </div>
                  {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {isOpen && (
                  <div className="border-t border-border p-5">
                    <SizeManager productId={p.id} />
                    <Link
                      to="/admin/products/$id"
                      params={{ id: String(p.id) }}
                      search={{ tab: "details" }}
                      className="inline-block mt-4 text-sm text-gold hover:text-gold-deep"
                    >
                      ویرایش جزئیات محصول ←
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
