import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Search, ChevronDown } from "lucide-react";
import type { Product } from "@/lib/products";
import { ProductCard } from "@/components/ProductCard";
import { Reveal } from "@/components/Reveal";
import { usePersistentState } from "@/hooks/use-persistent-state";

type SortKey = "newest" | "available" | "price-asc" | "price-desc";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "newest", label: "جدیدترین" },
  { value: "available", label: "موجود" },
  { value: "price-asc", label: "ارزان‌ترین" },
  { value: "price-desc", label: "گران‌ترین" },
];

// Higher id == more recently added (auto-increment pk), matching the API's
// default `-created_at` ordering without needing an extra timestamp field.
const byNewest = (a: Product, b: Product) => Number(b.id) - Number(a.id);

/**
 * Search + sort toolbar over a grid of products. Used by both the all-products
 * page and the per-category page so the behaviour stays identical.
 *
 * The chosen sort is remembered across navigation (per tab); the search term is
 * intentionally fresh on each visit.
 */
export function ProductBrowser({
  products,
  isLoading,
  isError,
}: {
  products: Product[];
  isLoading: boolean;
  isError: boolean;
}) {
  const [sort, setSort] = usePersistentState<SortKey>("collections:sort", "newest");
  const [search, setSearch] = useState("");

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    const result = q ? products.filter((p) => p.name.toLowerCase().includes(q)) : products.slice();

    switch (sort) {
      case "price-asc":
        result.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        result.sort((a, b) => b.price - a.price);
        break;
      case "available":
        // In-stock first, newest within each group.
        result.sort((a, b) => (b.stock > 0 ? 1 : 0) - (a.stock > 0 ? 1 : 0) || byNewest(a, b));
        break;
      case "newest":
      default:
        result.sort(byNewest);
        break;
    }
    return result;
  }, [products, search, sort]);

  return (
    <>
      {/* Search + sort toolbar.
          Mobile: search on its own full-width row, sort below it — compact and
          left-aligned (RTL → `self-end`). Tablet/desktop: single row, unchanged. */}
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-12 max-w-3xl mx-auto">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 right-4 text-muted-foreground pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجوی محصول..."
            aria-label="جستجوی محصول"
            className="w-full rounded-md border border-border bg-ivory pr-11 pl-4 py-3 text-sm focus:outline-none focus:border-gold transition-colors"
          />
        </div>
        <div className="relative w-36 self-end sm:w-56 sm:self-auto">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            aria-label="مرتب‌سازی"
            className="w-full cursor-pointer appearance-none rounded-md border border-border bg-ivory pr-4 pl-9 py-2.5 sm:py-3 text-sm focus:outline-none focus:border-gold transition-colors"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 absolute top-1/2 -translate-y-1/2 left-3 text-muted-foreground pointer-events-none" />
        </div>
      </div>

      {isLoading && (
        <div className="text-center text-sm text-muted-foreground py-20">
          در حال بارگذاری محصولات...
        </div>
      )}
      {isError && (
        <div className="text-center text-sm text-muted-foreground py-20">
          اتصال به سرور برقرار نشد. لطفاً بک‌اند را اجرا کنید.
        </div>
      )}

      {!isLoading && !isError && (
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 md:gap-8">
          {list.map((p, i) => (
            <Reveal key={p.id} delay={i * 50}>
              <ProductCard product={p} />
            </Reveal>
          ))}
        </div>
      )}

      {!isLoading && !isError && list.length === 0 && (
        <div className="text-center py-20 text-muted-foreground">
          محصولی یافت نشد.
          <div className="mt-4">
            <Link to="/collections" className="text-gold hover:underline">
              مشاهده همه محصولات
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
