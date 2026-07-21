import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import {
  getInStockSizes,
  handleProductImageError,
  productRequiresSize,
  SIZE_REQUIRED_MESSAGE,
  type Product,
} from "@/lib/products";
import {
  productDetailQueryOptions,
  useCategoryLabels,
  useProduct,
  useProducts,
} from "@/lib/products-api";
import { formatPrice, toFa } from "@/lib/format";
import { useCart } from "@/lib/cart";
import { Reveal } from "@/components/Reveal";
import { Carousel } from "@/components/Carousel";

export const Route = createFileRoute("/products/$productId")({
  loader: async ({ context, params }) => {
    if (!Number.isFinite(Number(params.productId))) throw notFound();
    const product = await context.queryClient.ensureQueryData(
      productDetailQueryOptions(params.productId),
    );
    if (!product) throw notFound();
  },
  head: ({ params }) => ({
    meta: [{ title: `محصول | گالری طلا` }, { property: "og:type", content: "product" }],
    links: [{ rel: "canonical", href: `/products/${params.productId}` }],
  }),
  component: ProductPage,
  notFoundComponent: () => (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="text-2xl font-light mb-4">محصول یافت نشد</div>
        <Link to="/collections" className="text-gold">
          بازگشت بهمحصولات
        </Link>
      </div>
    </div>
  ),
  errorComponent: ({ error, reset }) => (
    <div className="min-h-screen flex items-center justify-center text-center">
      <div>
        <div className="text-sm text-muted-foreground mb-4">{error.message}</div>
        <button onClick={reset} className="text-gold">
          تلاش دوباره
        </button>
      </div>
    </div>
  ),
});

/** Compact suggestion card for the "similar products" carousel. Reuses the
 *  existing card visual language (lux-card + img-zoom) at a smaller, fixed size
 *  that stays compact on phones and never stretches on large screens. */
function SimilarProductCard({ product, clone = false }: { product: Product; clone?: boolean }) {
  return (
    <Link
      to="/products/$productId"
      params={{ productId: product.id }}
      tabIndex={clone ? -1 : undefined}
      className="group lux-card overflow-hidden block w-[170px] sm:w-[190px] lg:w-[210px]"
    >
      <div className="img-zoom aspect-[4/5] bg-sand overflow-hidden">
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          onError={handleProductImageError}
          className="w-full h-full object-cover"
        />
      </div>
      <div className="p-3 space-y-1">
        <div className="text-sm text-foreground group-hover:text-gold transition-colors line-clamp-1">
          {product.name}
        </div>
        <div className="text-sm font-medium text-gold">{formatPrice(product.price)}</div>
      </div>
    </Link>
  );
}

function ProductPage() {
  const { productId } = Route.useParams();
  const { data: product, isLoading, isError } = useProduct(productId);
  const { data: allProducts = [] } = useProducts();
  const labelOf = useCategoryLabels();
  const navigate = useNavigate();
  const { add, open } = useCart();
  const [activeImage, setActiveImage] = useState(0);
  const [size, setSize] = useState<string | undefined>();
  const [sizeError, setSizeError] = useState(false);
  const [qty, setQty] = useState(1);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
        در حال بارگذاری محصول...
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="min-h-screen flex items-center justify-center text-center">
        <div>
          <div className="text-sm text-muted-foreground mb-4">
            محصول یافت نشد یا سرور در دسترس نیست.
          </div>
          <Link to="/collections" className="text-gold">
            بازگشت بهمحصولات
          </Link>
        </div>
      </div>
    );
  }

  // Size selection is driven by the product's per-size inventory. Only in-stock
  // sizes are offered, and there is no auto-selection — the user must actively
  // pick one (Free Size included) for sized products.
  const requiresSize = productRequiresSize(product);
  const availableSizes = getInStockSizes(product);
  const selectedSize = size;
  // Suggestions: exclude the current product, prioritise the same category,
  // then top up with other products — capped at 4, never padded/duplicated.
  const others = allProducts.filter((p) => p.id !== product.id);
  const sameCategory = others.filter((p) => p.category === product.category);
  const rest = others.filter((p) => p.category !== product.category);
  // Dedupe by id (defensive — guards against a repeated entry in the source
  // list) before capping at 4, so every suggestion is rendered exactly once.
  const seen = new Set<string>();
  const similar = [...sameCategory, ...rest]
    .filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)))
    .slice(0, 4);

  const handleAdd = () => {
    if (requiresSize && !selectedSize) {
      setSizeError(true);
      return;
    }
    if (!add(product, { size: selectedSize, quantity: qty })) {
      setSizeError(true);
      return;
    }
    open();
  };

  const handleBuyNow = () => {
    if (requiresSize && !selectedSize) {
      setSizeError(true);
      return;
    }
    if (!add(product, { size: selectedSize, quantity: qty })) {
      setSizeError(true);
      return;
    }
    navigate({ to: "/checkout" });
  };

  return (
    <div className="pt-32 pb-24">
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        <nav className="text-xs text-muted-foreground mb-8 flex gap-2">
          <Link to="/" className="hover:text-gold">
            خانه
          </Link>
          <span>/</span>
          <Link to="/collections" className="hover:text-gold">
            محصولات
          </Link>
          <span>/</span>
          <Link
            to="/collections/$category"
            params={{ category: product.category }}
            className="hover:text-gold"
          >
            {labelOf(product.category)}
          </Link>
          <span>/</span>
          <span className="text-foreground">{product.name}</span>
        </nav>

        <div className="grid md:grid-cols-2 gap-12 lg:gap-20">
          <div className="space-y-4">
            <div className="aspect-square bg-sand img-zoom overflow-hidden">
              <img
                src={product.gallery[activeImage]}
                alt={product.name}
                width={1024}
                height={1024}
                onError={handleProductImageError}
                className="w-full h-full object-cover"
              />
            </div>
            {product.gallery.length > 1 && (
              <div className="flex gap-3">
                {product.gallery.map((g, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(i)}
                    className={`w-20 h-20 bg-sand overflow-hidden border transition-colors ${
                      activeImage === i ? "border-gold" : "border-transparent hover:border-border"
                    }`}
                  >
                    <img
                      src={g}
                      alt=""
                      onError={handleProductImageError}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-8">
            <div>
              <div className="font-serif-en text-[11px] text-gold mb-3">
                {labelOf(product.category)}
              </div>
              <h1 className="text-3xl md:text-4xl font-light">{product.name}</h1>
              <div className="hairline w-16 mt-5" />
              <div className="text-xl text-gold mt-6">{formatPrice(product.price)}</div>
            </div>

            <p className="text-sm text-muted-foreground leading-loose">{product.description}</p>

            <div className="border-y border-border py-6 grid grid-cols-3 gap-4 text-sm">
              <div>
                <div className="text-xs text-muted-foreground mb-1.5">عیار طلا</div>
                <div>{product.karat}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-1.5">وزن</div>
                <div>{product.weight}</div>
              </div>
              {product.stone && (
                <div>
                  <div className="text-xs text-muted-foreground mb-1.5">نگین</div>
                  <div>{product.stone}</div>
                </div>
              )}
            </div>

            {availableSizes.length > 0 && (
              <div>
                <div className="text-sm mb-3">
                  انتخاب سایز <span className="text-gold">*</span>
                </div>
                <div className="flex gap-2 flex-wrap">
                  {availableSizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={selectedSize === s}
                      onClick={() => {
                        setSize(s);
                        setSizeError(false);
                      }}
                      className={`min-w-12 h-11 px-4 text-sm border transition-colors ${
                        selectedSize === s
                          ? "border-gold text-gold bg-gold-soft/20"
                          : "border-border hover:border-foreground"
                      }`}
                    >
                      {toFa(s)}
                    </button>
                  ))}
                </div>
                {sizeError && (
                  <div role="alert" className="text-xs text-red-600 mt-3">
                    {SIZE_REQUIRED_MESSAGE}
                  </div>
                )}
              </div>
            )}

            <div>
              <div className="text-sm mb-3">تعداد</div>
              <div className="inline-flex items-center border border-border">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-11 h-11 flex items-center justify-center hover:text-gold"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-12 text-center">{toFa(qty)}</span>
                <button
                  onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                  className="w-11 h-11 flex items-center justify-center hover:text-gold"
                  disabled={qty >= product.stock}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {product.stock > 0 && (
                <div className="text-xs text-muted-foreground mt-2">
                  موجودی: {toFa(product.stock)}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              <button
                onClick={handleAdd}
                disabled={product.stock <= 0}
                className="flex-1 bg-foreground text-ivory py-4 text-sm hover:bg-gold-deep transition-colors duration-500 disabled:opacity-50"
              >
                {product.stock > 0 ? "افزودن به سبد خرید" : "ناموجود"}
              </button>
              <button
                onClick={handleBuyNow}
                disabled={product.stock <= 0}
                className="flex-1 border border-foreground py-4 text-sm hover:bg-gold-deep hover:text-ivory hover:border-gold-deep transition-colors duration-500 disabled:opacity-50"
              >
                خرید مستقیم
              </button>
            </div>
          </div>
        </div>

        {similar.length > 0 && (
          <div className="mt-32">
            <div className="mb-10 flex items-end justify-between">
              <div>
                <div className="font-serif-en text-[11px] text-gold mb-3">RELATED</div>
                <h2 className="text-2xl md:text-3xl font-light">محصولات مشابه</h2>
              </div>
            </div>
            <Carousel
              items={similar}
              getKey={(p) => p.id}
              loop={false}
              ariaLabel="محصولات مشابه"
              renderItem={(p, i, { clone }) =>
                clone ? (
                  <SimilarProductCard product={p} clone />
                ) : (
                  <Reveal delay={i * 60}>
                    <SimilarProductCard product={p} />
                  </Reveal>
                )
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}
