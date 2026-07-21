import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Package,
  Tags,
  Boxes,
  ShoppingCart,
  Images,
  LogOut,
  Menu,
  X,
  Store,
} from "lucide-react";
import { adminAPI, adminTokens } from "@/api/admin";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/admin/_panel")({
  ssr: false,
  beforeLoad: () => {
    // Client-side gate: no admin token → bounce to the admin login. The API
    // independently enforces auth on every request, so this is purely UX.
    if (typeof window !== "undefined" && !adminTokens.access) {
      throw redirect({ to: "/admin/login" });
    }
  },
  component: AdminLayout,
});

type NavItem = {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
};

const NAV: NavItem[] = [
  { to: "/admin", label: "داشبورد", icon: LayoutDashboard, exact: true },
  { to: "/admin/products", label: "محصولات", icon: Package },
  { to: "/admin/categories", label: "دسته‌بندی‌ها", icon: Tags },
  { to: "/admin/inventory", label: "موجودی سایزها", icon: Boxes },
  { to: "/admin/hero", label: "بخش هیرو", icon: Images },
  { to: "/admin/orders", label: "سفارش‌ها", icon: ShoppingCart },
];

function AdminLayout() {
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Validate the stored token and get the admin's identity for the topbar.
  const { data: me } = useQuery({
    queryKey: ["admin-me"],
    queryFn: () => adminAPI.me().then((r) => r.data),
    retry: false,
  });

  const logout = () => {
    adminTokens.clear();
    navigate({ to: "/admin/login", replace: true });
  };

  const NavList = ({ onNavigate }: { onNavigate?: () => void }) => (
    <nav className="flex flex-col gap-1">
      {NAV.map(({ to, label, icon: Icon, exact }) => (
        <Link
          key={to}
          to={to as "/admin"}
          activeOptions={{ exact: exact ?? false }}
          activeProps={{ className: "active" }}
          onClick={onNavigate}
          className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm text-foreground/80 hover:bg-gold-soft/30 transition-colors [&.active]:bg-gold-soft/50 [&.active]:text-gold-deep [&.active]:font-medium"
        >
          <Icon className="w-[18px] h-[18px]" />
          {label}
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background flex" dir="rtl">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-l border-border bg-ivory/60 p-5 sticky top-0 h-screen">
        <div className="flex items-center gap-2 px-2 pb-6 mb-2 border-b border-border">
          <Logo className="h-9 w-auto" />
          <div className="font-serif-en text-[10px] text-gold">ADMIN</div>
        </div>
        <NavList />
        <div className="mt-auto pt-4 border-t border-border space-y-1">
          <a
            href="/"
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm text-muted-foreground hover:text-gold transition-colors"
          >
            <Store className="w-[18px] h-[18px]" />
            مشاهده فروشگاه
          </a>
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm text-rose-700 hover:bg-rose-50 transition-colors"
          >
            <LogOut className="w-[18px] h-[18px]" />
            خروج
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-foreground/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 bg-ivory p-5 flex flex-col">
            <div className="flex items-center justify-between pb-6 mb-2 border-b border-border">
              <Logo className="h-9 w-auto" />
              <button onClick={() => setMobileOpen(false)} aria-label="بستن">
                <X className="w-5 h-5" />
              </button>
            </div>
            <NavList onNavigate={() => setMobileOpen(false)} />
            <button
              onClick={logout}
              className="mt-auto flex items-center gap-3 px-4 py-3 rounded-lg text-sm text-rose-700 hover:bg-rose-50"
            >
              <LogOut className="w-[18px] h-[18px]" />
              خروج
            </button>
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-border bg-ivory/40 px-5 py-3 sticky top-0 z-30 backdrop-blur">
          <button
            className="lg:hidden p-2 -ms-2"
            onClick={() => setMobileOpen(true)}
            aria-label="منو"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex-1" />
          {me && (
            <div className="text-sm text-end">
              <div className="font-medium">
                {me.first_name} {me.last_name}
              </div>
              <div className="text-[11px] text-gold">
                {me.role === "superadmin" ? "مدیر ارشد" : "مدیر"}
              </div>
            </div>
          )}
        </header>

        <main className="flex-1 p-5 md:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
