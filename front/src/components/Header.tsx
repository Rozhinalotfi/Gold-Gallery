import { Link } from "@tanstack/react-router";
import { ShoppingBag, Menu, X, ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { toFa } from "@/lib/format";
import { useCategories } from "@/lib/products-api";
import { useScrollLock } from "@/hooks/use-scroll-lock";
import { Logo } from "@/components/Logo";

const nav = [
  { to: "/", label: "خانه" },
  { to: "/collections", label: "محصولات" },
  { to: "/about", label: "داستان برند" },
];

export function Header() {
  const { count, open } = useCart();
  const { user } = useAuth();
  // Category submenu is fetched dynamically — new admin categories appear here
  // automatically with no code change.
  const { data: categories = [] } = useCategories();
  const categoryNav = categories.map((c) => ({ category: c.slug, label: c.name }));
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useScrollLock(mobileOpen);

  const accountTo = user ? "/account" : "/auth";
  const closeMobile = () => {
    setMobileOpen(false);
    setProductsOpen(false);
  };

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 transform-gpu border-b transition-colors duration-500 ${
          scrolled
            ? "bg-ivory/90 backdrop-blur-md border-border/60"
            : "bg-transparent border-transparent"
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 md:px-10 h-20 flex flex-row-reverse items-center justify-between">
          <Link to="/" className="flex items-center" aria-label="گالری طلا">
            <Logo className="h-16 w-auto" />
          </Link>

          <nav className="hidden md:flex items-center gap-10">
            {nav.map((item) =>
              item.to === "/collections" ? (
                // "محصولات" with a hover/focus dropdown of categories.
                <div key={item.to} className="relative group">
                  <Link
                    to={item.to}
                    className="text-sm text-foreground/80 hover:text-gold transition-colors duration-300 inline-flex items-center gap-1"
                    activeProps={{ className: "text-gold" }}
                  >
                    {item.label}
                    <ChevronDown className="w-3.5 h-3.5 transition-transform duration-300 group-hover:rotate-180" />
                  </Link>
                  <div className="absolute top-full right-0 pt-4 opacity-0 invisible translate-y-1 transition-all duration-300 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 focus-within:opacity-100 focus-within:visible focus-within:translate-y-0">
                    <div className="min-w-48 bg-ivory border border-border rounded-md shadow-soft py-2">
                      <Link
                        to="/collections"
                        activeOptions={{ exact: true }}
                        activeProps={{ className: "text-gold" }}
                        className="block px-5 py-2.5 text-sm text-foreground/80 hover:text-gold hover:bg-sand/40 transition-colors"
                      >
                        همه محصولات
                      </Link>
                      {categoryNav.map((c) => (
                        <Link
                          key={c.category}
                          to="/collections/$category"
                          params={{ category: c.category }}
                          activeProps={{ className: "text-gold" }}
                          className="block px-5 py-2.5 text-sm text-foreground/80 hover:text-gold hover:bg-sand/40 transition-colors"
                        >
                          {c.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <Link
                  key={item.to}
                  to={item.to}
                  className="text-sm text-foreground/80 hover:text-gold transition-colors duration-300"
                  activeProps={{ className: "text-gold" }}
                  activeOptions={{ exact: item.to === "/" }}
                >
                  {item.label}
                </Link>
              ),
            )}
          </nav>

          <div className="flex items-center gap-2">
            <button
              className="md:hidden p-2"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="منو"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <button
              onClick={open}
              className="relative p-2 hover:text-gold transition-colors"
              aria-label="سبد خرید"
            >
              <ShoppingBag className="w-5 h-5" />
              {count > 0 && (
                <span className="absolute -top-0.5 -left-0.5 bg-gold-gradient text-primary-foreground text-[10px] rounded-full w-4 h-4 flex items-center justify-center">
                  {toFa(count)}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile backdrop */}
      <div
        className={`md:hidden fixed inset-0 z-[55] bg-foreground/50 backdrop-blur-sm transition-opacity duration-300 ${
          mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={closeMobile}
        aria-hidden="true"
      />

      {/* Mobile slide-in menu (from the right) */}
      <aside
        className={`md:hidden fixed top-0 right-0 z-[60] h-full w-72 max-w-[80vw] bg-ivory text-foreground border-l border-border shadow-2xl transition-transform duration-300 ease-out ${
          mobileOpen ? "translate-x-0" : "translate-x-full"
        }`}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between px-6 h-20 border-b border-border">
          <span className="text-xs font-serif-en text-gold">MENU</span>
          <button onClick={closeMobile} className="p-2" aria-label="بستن منو">
            <X className="w-5 h-5" />
          </button>
        </div>
        <nav className="flex flex-col px-6 py-6 gap-1 overflow-y-auto max-h-[calc(100%-5rem)]">
          <Link to="/" onClick={closeMobile} className="text-foreground hover:text-gold py-2">
            خانه
          </Link>

          {/* محصولات → expandable category submenu */}
          <div>
            <button
              type="button"
              onClick={() => setProductsOpen((v) => !v)}
              aria-expanded={productsOpen}
              className="w-full flex items-center justify-between text-foreground hover:text-gold py-2"
            >
              <span>محصولات</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-300 ${productsOpen ? "rotate-180" : ""}`}
              />
            </button>
            <div
              className={`overflow-hidden transition-[max-height,opacity] duration-300 ${
                productsOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
              }`}
            >
              <div className="flex flex-col border-r border-border pr-4 my-1">
                <Link
                  to="/collections"
                  activeOptions={{ exact: true }}
                  activeProps={{ className: "text-gold" }}
                  onClick={closeMobile}
                  className="py-2 text-sm text-foreground/75 hover:text-gold"
                >
                  همه محصولات
                </Link>
                {categoryNav.map((c) => (
                  <Link
                    key={c.category}
                    to="/collections/$category"
                    params={{ category: c.category }}
                    activeProps={{ className: "text-gold" }}
                    onClick={closeMobile}
                    className="py-2 text-sm text-foreground/75 hover:text-gold"
                  >
                    {c.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <Link to="/about" onClick={closeMobile} className="text-foreground hover:text-gold py-2">
            داستان برند
          </Link>
          <Link
            to={accountTo}
            onClick={closeMobile}
            className="text-foreground hover:text-gold py-2 border-t border-border pt-4 mt-2"
          >
            {user ? "حساب من" : "ورود / ثبت‌نام"}
          </Link>
          <Link
            to="/policies"
            onClick={closeMobile}
            className="text-foreground hover:text-gold py-2"
          >
            قوانین و مقررات
          </Link>
        </nav>
      </aside>
    </>
  );
}
