import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { adminAPI } from "@/api/admin";
import { formatPrice, toFa } from "@/lib/format";
import { ORDER_STATUSES, statusMeta } from "@/lib/admin-ui";

export const Route = createFileRoute("/admin/_panel/orders/")({
  component: OrdersPage,
});

function OrdersPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["admin-orders", { search, status }],
    queryFn: () =>
      adminAPI
        .listOrders({ search: search || undefined, status: status || undefined })
        .then((r) => r.data),
  });

  return (
    <div className="space-y-6">
      <div>
        <div className="font-serif-en text-[11px] text-gold mb-1">ORDERS</div>
        <h1 className="text-2xl font-light">سفارش‌ها</h1>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 -translate-y-1/2 start-3 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو بر اساس نام، تلفن یا شماره سفارش..."
            className="w-full bg-transparent border border-border rounded-lg ps-9 pe-4 py-2.5 text-sm focus:outline-none focus:border-gold"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="border border-border rounded-lg px-4 py-2.5 text-sm bg-transparent focus:outline-none focus:border-gold"
        >
          <option value="">همه وضعیت‌ها</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <div className="lux-card overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">در حال بارگذاری...</div>
        ) : orders.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">سفارشی یافت نشد.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-sand/50 text-muted-foreground text-xs">
                <tr>
                  <th className="text-start font-medium px-4 py-3">شماره</th>
                  <th className="text-start font-medium px-4 py-3">مشتری</th>
                  <th className="text-start font-medium px-4 py-3 hidden sm:table-cell">اقلام</th>
                  <th className="text-start font-medium px-4 py-3">مبلغ</th>
                  <th className="text-start font-medium px-4 py-3">وضعیت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((o) => {
                  const meta = statusMeta(o.status);
                  return (
                    <tr key={o.id} className="hover:bg-gold-soft/10 transition-colors cursor-pointer">
                      <td className="px-4 py-3">
                        <Link to="/admin/orders/$id" params={{ id: String(o.id) }} className="block text-gold-deep">
                          #{toFa(o.id)}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <Link to="/admin/orders/$id" params={{ id: String(o.id) }} className="block">
                          <div>{o.customer.name || "—"}</div>
                          <div className="text-xs text-muted-foreground" dir="ltr">
                            {o.customer.phone}
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground">
                        {toFa(o.item_count)}
                      </td>
                      <td className="px-4 py-3">{formatPrice(o.total_price)}</td>
                      <td className="px-4 py-3">
                        <span className={`text-[11px] px-2 py-1 rounded-full ${meta.className}`}>
                          {meta.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
