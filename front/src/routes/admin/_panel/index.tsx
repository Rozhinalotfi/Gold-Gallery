import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Package, ShoppingCart, Tags, AlertTriangle, TrendingUp } from "lucide-react";
import { adminAPI } from "@/api/admin";
import { formatPrice, toFa } from "@/lib/format";
import { statusMeta } from "@/lib/admin-ui";

export const Route = createFileRoute("/admin/_panel/")({
  component: DashboardPage,
});

function StatCard({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: typeof Package;
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="lux-card p-5 flex items-center gap-4">
      <div
        className={`w-11 h-11 rounded-xl flex items-center justify-center ${
          accent ? "bg-rose-100 text-rose-700" : "bg-gold-soft/40 text-gold-deep"
        }`}
      >
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-xl font-medium mt-0.5">{value}</div>
      </div>
    </div>
  );
}

function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: () => adminAPI.dashboard().then((r) => r.data),
  });

  return (
    <div className="space-y-8">
      <div>
        <div className="font-serif-en text-[11px] text-gold mb-1">DASHBOARD</div>
        <h1 className="text-2xl font-light">داشبورد مدیریت</h1>
      </div>

      {isLoading || !data ? (
        <div className="text-sm text-muted-foreground">در حال بارگذاری...</div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Package} label="محصولات فعال" value={toFa(data.active_products)} />
            <StatCard icon={Tags} label="دسته‌بندی‌ها" value={toFa(data.categories)} />
            <StatCard icon={ShoppingCart} label="سفارش‌ها" value={toFa(data.orders)} />
            <StatCard
              icon={AlertTriangle}
              label="موجودی کم"
              value={toFa(data.low_stock)}
              accent={data.low_stock > 0}
            />
          </div>

          <div className="lux-card p-6 flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-gold-soft/40 text-gold-deep flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground">درآمد (سفارش‌های پرداخت‌شده)</div>
              <div className="text-2xl font-medium text-gold mt-0.5">{formatPrice(data.revenue)}</div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-light">آخرین سفارش‌ها</h2>
              <Link to="/admin/orders" className="text-sm text-gold hover:text-gold-deep">
                مشاهده همه
              </Link>
            </div>
            {data.recent_orders.length === 0 ? (
              <div className="lux-card p-8 text-center text-sm text-muted-foreground">
                هنوز سفارشی ثبت نشده است.
              </div>
            ) : (
              <div className="lux-card overflow-hidden divide-y divide-border">
                {data.recent_orders.map((o) => {
                  const meta = statusMeta(o.status);
                  return (
                    <Link
                      key={o.id}
                      to="/admin/orders/$id"
                      params={{ id: String(o.id) }}
                      className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-gold-soft/15 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-sm text-muted-foreground">#{toFa(o.id)}</span>
                        <span className="text-sm truncate">{o.customer.name || o.customer.phone}</span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-sm">{formatPrice(o.total_price)}</span>
                        <span className={`text-[11px] px-2 py-1 rounded-full ${meta.className}`}>
                          {meta.label}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
