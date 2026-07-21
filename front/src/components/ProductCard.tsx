import { Link } from "@tanstack/react-router";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { handleProductImageError, productRequiresSize, type Product } from "@/lib/products";

export function ProductCard({ product }: { product: Product }) {
  const { add, open } = useCart();
  // Rings/bracelets need an explicit size, which the card can't capture — send
  // the user to the detail page to choose one instead of a one-tap add.
  const needsSize = productRequiresSize(product);

  return (
    <div className="group lux-card overflow-hidden">
      <Link
        to="/products/$productId"
        params={{ productId: product.id }}
        className="block img-zoom aspect-[4/3] sm:aspect-[4/5] bg-sand"
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          width={1024}
          height={1280}
          onError={handleProductImageError}
          className="w-full h-full object-cover"
        />
      </Link>

      <div className="p-2 sm:p-6 space-y-2 sm:space-y-4">
        <div className="space-y-1.5">
          <Link
            to="/products/$productId"
            params={{ productId: product.id }}
            className="block text-base text-foreground hover:text-gold transition-colors"
          >
            {product.name}
          </Link>
          <div className="text-[11px] sm:text-xs text-muted-foreground">
            {product.karat} · {product.weight}
          </div>
        </div>

        <div className="text-lg sm:text-sm font-semibold sm:font-medium text-gold text-left sm:text-right">
          {formatPrice(product.price)}
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-2">
          {needsSize ? (
            <Link
              to="/products/$productId"
              params={{ productId: product.id }}
              className={`flex-1 text-xs py-2.5 text-center transition-colors duration-500 ${
                product.stock > 0
                  ? "bg-foreground text-ivory hover:bg-gold-deep"
                  : "bg-foreground/50 text-ivory pointer-events-none"
              }`}
            >
              {product.stock > 0 ? "انتخاب سایز" : "ناموجود"}
            </Link>
          ) : (
            <button
              onClick={() => {
                add(product);
                open();
              }}
              disabled={product.stock <= 0}
              className="flex-1 text-xs py-2.5 bg-foreground text-ivory hover:bg-gold-deep transition-colors duration-500 disabled:opacity-50"
            >
              {product.stock > 0 ? "افزودن به سبد" : "ناموجود"}
            </button>
          )}
          <Link
            to="/products/$productId"
            params={{ productId: product.id }}
            className="flex-1 rounded-md text-xs py-2.5 border border-border text-foreground hover:border-gold hover:text-gold transition-colors duration-500 text-center"
          >
            جزئیات
          </Link>
        </div>
      </div>
    </div>
  );
}
