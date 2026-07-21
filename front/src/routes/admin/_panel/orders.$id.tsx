import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { adminAPI } from "@/api/admin";
import { formatPrice, toFa } from "@/lib/format";
import { ORDER_STATUSES, statusMeta } from "@/lib/admin-ui";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/_panel/orders/$id")({
  component: OrderDetailPage,
});

function OrderDetailPage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();

  const { data: order, isLoading } = useQuery({
    queryKey: ["admin-order", id],
    queryFn: () => adminAPI.getOrder(id).then((r) => r.data),
  });

  const changeStatus = async (status: string) => {
    try {
      await adminAPI.updateOrderStatus(id, status);
      qc.invalidateQueries({ queryKey: ["admin-order", id] });
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success("وضعیت سفارش به‌روزرسانی شد");
    } catch {
      toast.error("به‌روزرسانی وضعیت ناموفق بود");
    }
  };

  if (isLoading || !order) {
    return <div className="text-sm text-muted-foreground">در حال بارگذاری...</div>;
  }

  const meta = statusMeta(order.status);

  return (
    <div className="space-y-6">
      <Link to="/admin/orders" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-gold">
        <ArrowRight className="w-4 h-4" />
        بازگشت به سفارش‌ها
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-light">سفارش #{toFa(order.id)}</h1>
        <span className={`text-xs px-3 py-1.5 rounded-full ${meta.className}`}>{meta.label}</span>
      </div>

      <div className="grid lg:grid-cols-[1fr_300px] gap-6">
        {/* Items */}
        <div className="lux-card overflow-hidden">
          <div className="px-5 py-3 border-b border-border text-sm font-medium">اقلام سفارش</div>
          <div className="divide-y divide-border">
            {order.items.map((it) => (
              <div key={it.id} className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm">
                <div className="min-w-0">
                  <div className="truncate">{it.product_name}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {it.size && <span className="me-2">سایز: {it.size}</span>}
                    {toFa(it.quantity)} × {formatPrice(it.price_at_buy)}
                  </div>
                </div>
                <div className="shrink-0 font-medium">{formatPrice(it.subtotal)}</div>
              </div>
            ))}
            <div className="flex items-center justify-between px-5 py-3.5 bg-sand/40 text-sm">
              <span>مبلغ کل</span>
              <span className="text-gold font-medium">{formatPrice(order.total_price)}</span>
            </div>
          </div>
        </div>

        {/* Sidebar: status + customer */}
        <div className="space-y-4">
          <div className="lux-card p-5">
            <div className="text-xs text-muted-foreground mb-2">تغییر وضعیت</div>
            <select
              value={order.status}
              onChange={(e) => changeStatus(e.target.value)}
              className="w-full border border-border rounded-lg px-3 py-2.5 text-sm bg-transparent focus:outline-none focus:border-gold"
            >
              {ORDER_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="lux-card p-5 text-sm space-y-2">
            <div className="text-xs text-muted-foreground mb-1">مشتری</div>
            <div>{order.customer.name || "—"}</div>
            <div className="text-muted-foreground" dir="ltr">
              {order.customer.phone}
            </div>
            <div className="border-t border-border my-2" />
            <div className="text-xs text-muted-foreground mb-1">آدرس</div>
            <div className="text-muted-foreground leading-relaxed">
              {order.address.province}، {order.address.city}
              <br />
              {order.address.detail}
              <br />
              کد پستی: {toFa(order.address.postal_code)}
            </div>
            {order.note && (
              <>
                <div className="border-t border-border my-2" />
                <div className="text-xs text-muted-foreground mb-1">یادداشت</div>
                <div className="text-muted-foreground">{order.note}</div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
