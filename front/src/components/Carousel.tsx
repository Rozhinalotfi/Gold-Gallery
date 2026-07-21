import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAutoCarousel } from "@/hooks/use-auto-carousel";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

type CarouselProps<T> = {
  items: T[];
  getKey: (item: T, index: number) => string | number;
  /** Render one item. `clone` marks the duplicated loop copies (hide from a11y). */
  renderItem: (item: T, index: number, opts: { clone: boolean }) => ReactNode;
  /** ms for one card to travel a slot — the perceived pace (Home uses 4000). */
  interval?: number;
  /** Show prev/next arrow buttons (used on the Home categories row). */
  arrows?: boolean;
  /**
   * Enable the seamless infinite-loop animation, which renders a duplicated
   * "clone" set of the items to fill the wrap-around. Default `true` (Home row).
   * Set `false` for strips that must show each item exactly once (no visual
   * duplication) — the row still scrolls, it just doesn't loop.
   */
  loop?: boolean;
  /** Gap utilities for the track. */
  gapClassName?: string;
  /** Class for each flex item wrapper (e.g. width constraints / `shrink-0`). */
  itemClassName?: string;
  ariaLabel?: string;
};

/**
 * Shared horizontal carousel used by the Home categories row and the product
 * "similar items" strip. The continuous, seamless-loop animation lives in
 * {@link useAutoCarousel}; this component owns the markup that the hook drives:
 * the native scroller, the duplicated loop set, optional arrows and the
 * reduced-motion handling.
 *
 * The duplicated set (which powers the infinite loop) is only rendered when the
 * real items actually overflow the track — so when everything already fits, the
 * items are shown once as a static row and never visually duplicated to "fill".
 */
export function Carousel<T>({
  items,
  getKey,
  renderItem,
  interval = 4000,
  arrows = false,
  loop = true,
  gapClassName = "gap-4 md:gap-6",
  itemClassName = "shrink-0",
  ariaLabel,
}: CarouselProps<T>) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const { pause, resume } = useAutoCarousel(scrollerRef, { interval, enabled: loop });
  const reduceMotion = usePrefersReducedMotion();
  const [overflowing, setOverflowing] = useState(false);

  // Decide whether the loop (and its duplicated set) is needed: only when the
  // real items are wider than the visible track. Recomputed on resize.
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const measure = () => {
      const originals = Array.from(el.children).slice(0, items.length) as HTMLElement[];
      if (!originals.length) return setOverflowing(false);
      const gap = parseFloat(getComputedStyle(el).columnGap || "0") || 0;
      const total =
        originals.reduce((sum, c) => sum + c.offsetWidth, 0) + gap * (originals.length - 1);
      setOverflowing(total - el.clientWidth > 4);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [items.length]);

  const showClones = loop && overflowing && !reduceMotion;

  const scrollByDir = (dir: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    pause(); // don't let the auto-drift fight the button scroll
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
    resume();
  };

  return (
    <div className="relative">
      {arrows && (
        <>
          <button
            type="button"
            onClick={() => scrollByDir(1)}
            aria-label="قبلی"
            className="absolute start-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 flex items-center justify-center rounded-full bg-ivory/90 backdrop-blur border border-border shadow-md text-foreground hover:text-gold transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollByDir(-1)}
            aria-label="بعدی"
            className="absolute end-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 flex items-center justify-center rounded-full bg-ivory/90 backdrop-blur border border-border shadow-md text-foreground hover:text-gold transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </>
      )}

      <div
        ref={scrollerRef}
        aria-label={ariaLabel}
        className={`flex ${gapClassName} overflow-x-auto pb-4 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}
      >
        {items.map((item, i) => (
          <div key={getKey(item, i)} className={itemClassName}>
            {renderItem(item, i, { clone: false })}
          </div>
        ))}
        {showClones &&
          items.map((item, i) => (
            <div key={`clone-${getKey(item, i)}`} className={itemClassName} aria-hidden>
              {renderItem(item, i, { clone: true })}
            </div>
          ))}
      </div>
    </div>
  );
}
