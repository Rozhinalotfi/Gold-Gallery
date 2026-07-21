import { Link } from "@tanstack/react-router";
import { X, Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "@/lib/cart";
import { useScrollLock } from "@/hooks/use-scroll-lock";
import { formatPrice, toFa } from "@/lib/format";
import { handleProductImageError } from "@/lib/products";

export function CartDrawer() {
  const { isOpen, close, detailed, setQuantity, remove, subtotal, count } = useCart();

  useScrollLock(isOpen);

  return (
    <>
      <div
        onClick={close}
        className={`fixed inset-0 z-[60] bg-foreground/40 backdrop-blur-sm transition-opacity duration-500 ${
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      />

      <aside
        className={`fixed top-0 bottom-0 start-0 z-[70] w-full max-w-md bg-ivory shadow-2xl flex flex-col transition-transform duration-500 ease-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        aria-hidden={!isOpen}
      >
        <div className="flex items-center justify-between px-6 h-20 border-b border-border">
          <div>
            <div className="text-base">سبد خرید</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              {toFa(count)} قطعه انتخاب شده
            </div>
          </div>
          <button onClick={close} className="p-2 hover:text-gold" aria-label="بستن">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {detailed.length === 0 ? (
            <div className="text-center py-20">
              <div className="text-sm text-muted-foreground">سبد خرید شما خالی است.</div>
              <Link
                to="/collections"
                onClick={close}
                className="inline-block mt-6 text-xs border border-foreground px-6 py-3 hover:bg-foreground hover:text-ivory transition-colors"
              >
                مشاهده محصولات
              </Link>
            </div>
          ) : (
            <ul className="space-y-6">
              {detailed.map((item) => (
                <li key={`${item.productId}-${item.size ?? ""}`} className="flex gap-4">
                  <div className="w-20 h-24 bg-sand overflow-hidden shrink-0">
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      onError={handleProductImageError}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm">{item.product.name}</div>
                    {item.size && (
                      <div className="text-xs text-muted-foreground mt-1">
                        سایز: {toFa(item.size)}
                      </div>
                    )}
                    <div className="text-xs text-gold mt-1">{formatPrice(item.product.price)}</div>
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center border border-border">
                        <button
                          onClick={() => setQuantity(item.productId, item.quantity - 1, item.size)}
                          className="w-7 h-7 flex items-center justify-center hover:text-gold"
                          aria-label="کاهش"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-xs">{toFa(item.quantity)}</span>
                        <button
                          onClick={() => setQuantity(item.productId, item.quantity + 1, item.size)}
                          className="w-7 h-7 flex items-center justify-center hover:text-gold"
                          aria-label="افزایش"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        onClick={() => remove(item.productId, item.size)}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="حذف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {detailed.length > 0 && (
          <div className="border-t border-border p-6 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">جمع کل</span>
              <span className="text-gold font-medium">{formatPrice(subtotal)}</span>
            </div>
            <Link
              to="/checkout"
              onClick={close}
              className="block text-center text-sm py-3.5 bg-foreground text-ivory hover:bg-gold-deep transition-colors"
            >
              ادامه خرید و پرداخت
            </Link>
            <button
              onClick={close}
              className="block w-full text-center text-xs py-2 text-muted-foreground hover:text-foreground"
            >
              ادامه خرید
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
