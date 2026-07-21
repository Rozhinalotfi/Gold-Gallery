import { useEffect, useState } from "react";
import { handleProductImageError } from "@/lib/products";
import type { HeroImageItem } from "@/lib/products-api";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

const ROTATE_MS = 4000; // time each image rests before the next rises in
const MAX_ITEMS = 6;

/**
 * Home hero showcase — renders the dedicated, isolated {@link HeroImageItem}
 * feed (NOT products). Each asset is shown free-standing (no card, frame,
 * border, background or box) with `object-contain`, so the transparent hero
 * cut-outs blend straight into the page. Every {@link ROTATE_MS}ms the current
 * image drifts up + fades out while the next rises from below + fades in.
 */
function HeroLayer({
  item,
  variant,
  priority,
}: {
  item: HeroImageItem;
  variant: "in" | "out" | "static";
  priority?: boolean;
}) {
  const anim = variant === "in" ? "hero-rise-in" : variant === "out" ? "hero-rise-out" : "";
  return (
    <div className={`absolute inset-0 ${anim}`} aria-hidden={variant === "out" || undefined}>
      <div className="w-full h-full float-slow">
        <img
          src={item.image}
          alt={item.title}
          onError={handleProductImageError}
          loading={priority ? "eager" : "lazy"}
          className="w-full h-full object-contain"
        />
      </div>
    </div>
  );
}

export function HeroShowcase({ items: source }: { items: HeroImageItem[] }) {
  const reduce = usePrefersReducedMotion();
  const items = source.slice(0, MAX_ITEMS);
  const [{ cur, prev, tick }, setState] = useState({ cur: 0, prev: -1, tick: 0 });

  useEffect(() => {
    if (reduce || items.length < 2) return;
    const id = setInterval(() => {
      setState((s) => ({
        cur: (s.cur + 1) % items.length,
        prev: s.cur,
        tick: s.tick + 1,
      }));
    }, ROTATE_MS);
    return () => clearInterval(id);
  }, [reduce, items.length]);

  // Preload the next image so transitions never flicker.
  useEffect(() => {
    if (items.length < 2) return;
    const next = items[(cur + 1) % items.length];
    if (next) {
      const img = new Image();
      img.src = next.image;
    }
  }, [cur, items]);

  // Consistent footprint across viewports: a fixed aspect box, capped width per
  // breakpoint, centered. (Hero cut-outs are auto-cropped on the backend, so
  // every image's subject fills the same visual area.)
  const box =
    "relative mx-auto aspect-[4/5] w-[80%] max-w-[17rem] sm:w-[64%] sm:max-w-sm md:w-full md:max-w-md";

  if (!items.length) {
    return <div className={box} aria-hidden />;
  }

  const current = items[Math.min(cur, items.length - 1)];
  const previous = prev >= 0 && prev < items.length ? items[prev] : null;

  return (
    <div className={box}>
      {!reduce && previous && <HeroLayer key={`out-${tick}`} item={previous} variant="out" />}
      <HeroLayer key={`in-${tick}`} item={current} variant={reduce ? "static" : "in"} priority />
    </div>
  );
}
