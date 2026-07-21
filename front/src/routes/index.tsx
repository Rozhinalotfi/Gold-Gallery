import { createFileRoute, Link } from "@tanstack/react-router";
import craftsmanship from "@/assets/craftsmanship.jpg";
import { PRODUCT_IMAGE_PLACEHOLDER, handleProductImageError, type Product } from "@/lib/products";
import { featuredProducts, useCategories, useHeroImages, useProducts } from "@/lib/products-api";
import { ProductCard } from "@/components/ProductCard";
import { HeroShowcase } from "@/components/HeroShowcase";
import { Reveal } from "@/components/Reveal";
import { Carousel } from "@/components/Carousel";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { ShieldCheck, Sparkles, Truck, Lock, ArrowDown } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "گالری طلا | gold gallery" },
      {
        name: "description",
        content:
          "گالری طلا — انگشتر، گردنبند، دستبند و گوشواره با عیار ۱۸. طراحی مدرن، حس کلاسیک.",
      },
      { property: "og:title", content: "گالری طلا" },
      { property: "og:description", content: "طلا، روایت جاودانگی زیبایی." },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Home,
});

/** Carousel tile data, derived dynamically from the backend categories +
 *  a representative product image for each. */
interface CategoryTile {
  slug: string;
  label: string;
  en: string;
  image: string;
}

/** A single category tile. `clone` cards are the duplicated set that powers the
 *  seamless infinite loop — hidden from assistive tech and the tab order. */
function CategoryCard({ c, clone = false }: { c: CategoryTile; clone?: boolean }) {
  return (
    <Link
      to="/collections/$category"
      params={{ category: c.slug }}
      aria-hidden={clone || undefined}
      tabIndex={clone ? -1 : undefined}
      className="group block relative w-56 sm:w-64 md:w-72 aspect-[4/5] img-zoom lux-card overflow-hidden shrink-0"
    >
      <img
        src={c.image}
        alt={c.label}
        loading="lazy"
        width={1024}
        height={1280}
        onError={handleProductImageError}
        className="w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-foreground/55 via-transparent to-transparent" />
      <div className="absolute bottom-5 right-5 left-5 flex items-end justify-between">
        <div className="text-ivory">
          <div className="font-serif-en text-[10px] text-gold-soft mb-1.5">{c.en}</div>
          <div className="text-xl font-light">{c.label}</div>
        </div>
        <div className="text-ivory text-xs opacity-0 group-hover:opacity-100 transition-opacity duration-500">
          مشاهده ←
        </div>
      </div>
    </Link>
  );
}

/** Build carousel tiles from dynamic categories, using the first available
 *  product image per category as the artwork (placeholder if none). */
function buildCategoryTiles(
  categories: { slug: string; name: string }[],
  products: Product[],
): CategoryTile[] {
  return categories.map((c) => {
    const sample = products.find((p) => p.category === c.slug);
    return {
      slug: c.slug,
      label: c.name,
      en: c.slug.replace(/-/g, " ").toUpperCase(),
      image: sample?.image ?? PRODUCT_IMAGE_PLACEHOLDER,
    };
  });
}

const trustBadges = [
  { icon: ShieldCheck, label: "طلای اصل" },
  { icon: Sparkles, label: "ضمانت کیفیت" },
  { icon: Lock, label: "پرداخت امن" },
  { icon: Truck, label: "ارسال مطمئن" },
];

function Home() {
  const { data: products = [], isLoading, isError } = useProducts();
  const { data: categories = [] } = useCategories();
  const featuredList = featuredProducts(products);
  const categoryTiles = buildCategoryTiles(categories, products);
  // Hero images come from the dedicated, isolated HeroImage feed (admin-managed).
  const { data: heroImages = [] } = useHeroImages();

  const reduceMotion = usePrefersReducedMotion();
  const scrollToLatest = () => {
    document
      .getElementById("latest")
      ?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  return (
    <div>
      {/* 1. HERO */}
      <section className="relative min-h-screen bg-gradient-to-b from-ivory to-sand flex items-center pt-20 overflow-hidden">
        <div
          aria-hidden
          className="absolute -top-40 -left-40 w-[700px] h-[700px] rounded-full opacity-40 blur-3xl"
          style={{ background: "radial-gradient(closest-side, oklch(0.88 0.1 85), transparent)" }}
        />
        <div
          aria-hidden
          className="absolute bottom-0 -right-40 w-[600px] h-[600px] rounded-full opacity-30 blur-3xl"
          style={{ background: "radial-gradient(closest-side, oklch(0.82 0.12 75), transparent)" }}
        />

        <div className="relative max-w-7xl mx-auto px-6 md:px-10 grid md:grid-cols-2 gap-10 md:gap-12 items-center w-full py-20">
          <div className="space-y-8 order-3 md:order-1">
            <div className="font-serif-en text-[11px] text-gold">
              GOLD GALLERY · EST. 1404
            </div>
            <h1 className="text-4xl md:text-6xl leading-[1.25] font-light text-foreground">
              طلا،
              <br />
              <span className="text-gold-gradient">روایت جاودانگی</span>
              <br />
              زیبایی
            </h1>
            <p className="text-base text-muted-foreground leading-loose max-w-md">
              کالکشنی محدود از قطعات طلای دست‌ساز با طراحی مدرن و حسی کلاسیک — برای لحظه‌هایی که
              می‌خواهی برای همیشه به یاد بمانند.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/collections"
                className="rounded-md bg-foreground text-ivory px-8 py-4 text-sm hover:bg-gold-deep transition-colors duration-500"
              >
                مشاهده کالکشن
              </Link>
              <Link
                to="/about"
                className="rounded-md border border-foreground/30 px-8 py-4 text-sm hover:border-gold hover:text-gold transition-colors duration-500"
              >
                داستان برند
              </Link>
            </div>
          </div>

          {/* Free-standing, auto-transitioning product showcase — dynamic,
              container-less, transparent-image friendly. */}
          <div className="relative order-1 md:order-2">
            <HeroShowcase items={heroImages} />
          </div>

          {/* Mobile-ONLY CTA: rendered between the hero image (above) and the
              brand text (below). `md:hidden` removes it entirely on tablet/
              desktop — display:none, so no empty space is reserved. It is a
              static grid item and never participates in the image animation. */}
          <button
            type="button"
            onClick={scrollToLatest}
            className="md:hidden order-2 justify-self-center inline-flex items-center gap-2 rounded-full bg-foreground text-ivory px-8 py-3.5 text-sm tracking-wide hover:bg-gold-deep active:scale-[0.97] transition-all duration-300"
          >
            کشف جدیدترین کالکشن ما
            <ArrowDown className="w-4 h-4" />
          </button>
        </div>

        {/* Desktop scroll hint (hidden on mobile, where the CTA lives instead). */}
        <div className="hidden md:block absolute bottom-8 left-1/2 -translate-x-1/2 text-[10px] tracking-[0.4em] text-muted-foreground font-serif-en">
          SCROLL
        </div>
      </section>

      {/* 2. COLLECTIONS */}
      <section className="py-28 md:py-40 px-6 md:px-10 max-w-7xl mx-auto">
        <Reveal className="mb-16 text-center">
          <div className="font-serif-en text-[11px] text-gold mb-3">01 — COLLECTIONS</div>
          <h2 className="text-3xl md:text-5xl font-light">محصولات</h2>
          <div className="hairline w-24 mx-auto mt-6" />
        </Reveal>

        {/* Continuous, seamless-loop carousel with prev/next arrows. */}
        <Carousel
          items={categoryTiles}
          getKey={(c) => c.slug}
          arrows
          ariaLabel="دسته‌بندی محصولات"
          renderItem={(c, i, { clone }) =>
            clone ? (
              <CategoryCard c={c} clone />
            ) : (
              <Reveal delay={i * 60}>
                <CategoryCard c={c} />
              </Reveal>
            )
          }
        />
      </section>

      {/* 3. FEATURED PRODUCTS — the mobile CTA's smooth-scroll destination. */}
      <section id="latest" className="scroll-mt-20 py-28 md:py-40 px-6 md:px-10 bg-sand/40">
        <div className="max-w-7xl mx-auto">
          <Reveal className="mb-16 flex items-end justify-between flex-wrap gap-4">
            <div>
              <div className="font-serif-en text-[11px] text-gold mb-3">02 — SELECTED</div>
              <h2 className="text-3xl md:text-5xl font-light">محصولات ویژه</h2>
            </div>
            <Link
              to="/collections"
              className="text-sm text-foreground/70 hover:text-gold transition-colors"
            >
              تمام محصولات ←
            </Link>
          </Reveal>

          {isLoading && (
            <div className="text-center text-sm text-muted-foreground py-12">
              در حال بارگذاری محصولات...
            </div>
          )}
          {isError && (
            <div className="text-center text-sm text-muted-foreground py-12">
              اتصال به سرور برقرار نشد. لطفاً بک‌اند را اجرا کنید.
            </div>
          )}
          {!isLoading && !isError && (
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 md:gap-8">
              {featuredList.map((p, i) => (
                <Reveal key={p.id} delay={i * 90}>
                  <ProductCard product={p} />
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 7. CRAFTSMANSHIP */}
      <section className="py-28 md:py-40 px-6 md:px-10 max-w-7xl mx-auto">
        <div className="grid md:grid-cols-2 gap-12 md:gap-20 items-center">
          <Reveal>
            <div className="aspect-[4/5] img-zoom overflow-hidden">
              <img
                src={craftsmanship}
                alt="ساخت طلا با دست در گالری طلا"
                loading="lazy"
                width={1600}
                height={1100}
                className="w-full h-full object-cover"
              />
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="space-y-7">
              <div className="font-serif-en text-[11px] text-gold">03 — CRAFTSMANSHIP</div>
              <h2 className="text-3xl md:text-5xl font-light leading-[1.3]">
                هنر دستی،
                <br /> در سکوت کارگاه
              </h2>
              <p className="text-base text-muted-foreground leading-loose">
                هر قطعه‌ای که در گالری طلا به دست شما می‌رسد، روزها در کارگاه استادکاران ما شکل
                گرفته است. از انتخاب طلای ۱۸ عیار تا تراش هر نگین، هر مرحله با وسواس و آرامش انجام
                می‌شود — چون طلا، عجله را نمی‌پذیرد.
              </p>
              <p className="text-base text-muted-foreground leading-loose">
                ما هیچ قطعه‌ای را در ابعاد گسترده تولید نمی‌کنیم؛محصولاتی ما همیشه محدودند تا هر
                اثر، احساس منحصر بودن خود را حفظ کند.
              </p>
              <Link
                to="/about"
                className="inline-block border-b border-gold pb-1 text-sm text-gold hover:text-foreground transition-colors"
              >
                داستان کامل برند →
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 8. TRUST BADGES */}
      <section className="py-24 md:py-32 px-6 md:px-10 bg-foreground text-ivory">
        <div className="max-w-7xl mx-auto">
          <Reveal className="mb-12 text-center">
            <div className="font-serif-en text-[11px] text-gold mb-3">04 — PROMISE</div>
            <h2 className="text-3xl md:text-5xl font-light">اعتماد شما</h2>
          </Reveal>

          <Reveal>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {trustBadges.map((b) => (
                <div key={b.label} className="flex flex-col items-center text-center gap-3 py-6">
                  <b.icon className="w-7 h-7 text-gold" strokeWidth={1.2} />
                  <span className="text-sm text-ivory/80">{b.label}</span>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* 9. FINAL CTA */}
      <section className="py-28 md:py-40 px-6 md:px-10 text-center">
        <Reveal>
          <div className="font-serif-en text-[11px] text-gold mb-6">05 — FOR FOREVER</div>
          <h2 className="text-4xl md:text-6xl font-light max-w-3xl mx-auto leading-[1.3]">
            قطعه‌ای برای همیشه
            <br /> <span className="text-gold-gradient">انتخاب کن</span>
          </h2>
          <div className="hairline w-32 mx-auto mt-8 mb-10" />
          <Link
            to="/collections"
            className="inline-block rounded-full bg-foreground text-ivory px-10 py-4 text-sm hover:bg-gold-deep transition-colors duration-500"
          >
            مشاهده محصولات
          </Link>
        </Reveal>
      </section>
    </div>
  );
}
