import { createFileRoute } from "@tanstack/react-router";
import { useProducts } from "@/lib/products-api";
import { ProductBrowser } from "@/components/ProductBrowser";

export const Route = createFileRoute("/collections/")({
  head: () => ({
    meta: [
      { title: "محصولات | گالری طلا" },
      {
        name: "description",
        content: "تماممحصولاتی طلای ما — انگشتر، گردنبند، دستبند، گوشواره.",
      },
      { property: "og:title", content: "محصولات | گالری طلا" },
      { property: "og:description", content: "تماممحصولاتی طلای دست‌ساز." },
    ],
    links: [{ rel: "canonical", href: "/collections" }],
  }),
  component: CollectionsIndexPage,
});

function CollectionsIndexPage() {
  const { data: products = [], isLoading, isError } = useProducts();

  return (
    <div className="pt-32 pb-24 px-6 md:px-10 max-w-7xl mx-auto">
      <div className="text-center mb-14">
        <div className="font-serif-en text-[11px] text-gold mb-3">COLLECTIONS</div>
        <h1 className="text-4xl md:text-5xl font-light">محصولات</h1>
        <p className="mt-4 text-sm text-muted-foreground max-w-xl mx-auto">
          مجموعه‌ای کامل از قطعات طلای دست‌ساز. برای فیلتر بر اساس دسته‌بندی از منو استفاده
          کنید.
        </p>
      </div>

      <ProductBrowser products={products} isLoading={isLoading} isError={isError} />
    </div>
  );
}
