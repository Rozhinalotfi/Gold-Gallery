import { createFileRoute, Link } from "@tanstack/react-router";
import { byCategory, useCategories, useCategoryLabels, useProducts } from "@/lib/products-api";
import { ProductBrowser } from "@/components/ProductBrowser";

export const Route = createFileRoute("/collections/$category")({
  head: ({ params }) => ({
    meta: [
      { title: `کالکشن | گالری طلا` },
      { name: "description", content: `کالکشن طلای دست‌ساز با عیار ۱۸.` },
      { property: "og:title", content: `کالکشن | گالری طلا` },
    ],
    links: [{ rel: "canonical", href: `/collections/${params.category}` }],
  }),
  component: CategoryPage,
  errorComponent: ({ error, reset }) => (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="text-sm text-muted-foreground mb-4">{error.message}</div>
        <button onClick={reset} className="text-gold">
          تلاش دوباره
        </button>
      </div>
    </div>
  ),
});

function CategoryPage() {
  const { category } = Route.useParams();
  const { data: products = [], isLoading, isError } = useProducts();
  const { data: categories = [], isLoading: catsLoading } = useCategories();
  const labelOf = useCategoryLabels();

  const list = byCategory(products, category);
  // A category is "unknown" only once categories have actually loaded.
  const known = categories.some((c) => c.slug === category);
  const label = labelOf(category);

  if (!catsLoading && !known) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl font-light mb-4">کالکشن یافت نشد</div>
          <Link to="/collections" className="text-gold">
            بازگشت به محصولات
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-32 pb-24 px-6 md:px-10 max-w-7xl mx-auto">
      <div className="text-center mb-14">
        <Link
          to="/collections"
          className="font-serif-en text-[11px] text-gold mb-3 inline-block hover:underline"
        >
          ← COLLECTIONS
        </Link>
        <h1 className="text-4xl md:text-5xl font-light">{label}</h1>
      </div>

      <ProductBrowser products={list} isLoading={isLoading} isError={isError} />
    </div>
  );
}
