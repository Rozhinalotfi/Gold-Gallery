import { useCallback, useEffect, useRef, type RefObject } from "react";

type Options = {
  /** Time (ms) for a card to travel one slot — sets the perceived pace. */
  interval?: number;
  /** Delay before motion resumes after the user stops interacting. */
  resumeDelay?: number;
  /**
   * Drive the continuous drift. Default `true`. Set `false` for non-looping
   * strips (no clone set) so the row stays a plain, static scroller instead of
   * drifting toward — and jumping back from — its end.
   */
  enabled?: boolean;
};

/**
 * Drives a native horizontal scroll container as a slow, *continuous* carousel.
 *
 * Instead of snapping card-by-card, it advances `scrollLeft` a few sub-pixels
 * every animation frame, so the row drifts smoothly and feels alive at all
 * times — no slideshow jumps, no acceleration/deceleration.
 *
 * Seamless infinite loop: the markup duplicates the cards once, so when the
 * scroll passes one full set the position is rewound by exactly that set's
 * width onto an identical frame — invisible to the eye.
 *
 * - Works in LTR and RTL (reads the computed `direction`).
 * - Manual interaction always wins: hovering, pressing, touching, dragging or
 *   focusing pauses the drift, and it resumes from the *current* position
 *   (never resets) shortly after the user lets go.
 * - GPU-cheap (only mutates `scrollLeft`), frame-rate independent, and skipped
 *   entirely under `prefers-reduced-motion`.
 *
 * Returns `{ pause, resume }` so callers can also pause around their own
 * programmatic scrolls (e.g. the arrow buttons).
 */
export function useAutoCarousel<T extends HTMLElement>(
  ref: RefObject<T | null>,
  { interval = 4000, resumeDelay = 1200, enabled = true }: Options = {},
) {
  const pausedRef = useRef(false);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const pause = useCallback(() => {
    pausedRef.current = true;
    clearTimeout(resumeTimerRef.current);
  }, []);

  const resume = useCallback(() => {
    clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      pausedRef.current = false;
    }, resumeDelay);
  }, [resumeDelay]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!enabled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let rtl = false;
    let setWidth = 0; // distance of one full (duplicated) set → the loop length
    let speed = 0; // px per ms

    // Measured from layout, not per-frame, to avoid reflow during the rAF loop.
    const measure = () => {
      const kids = el.children;
      const count = kids.length;
      if (count < 2) {
        setWidth = 0;
        return;
      }
      const first = kids[0] as HTMLElement;
      const second = kids[1] as HTMLElement;
      const loopAnchor = kids[Math.floor(count / 2)] as HTMLElement;
      rtl = getComputedStyle(el).direction === "rtl";
      const step = Math.abs(second.offsetLeft - first.offsetLeft); // one card + gap
      setWidth = Math.abs(loopAnchor.offsetLeft - first.offsetLeft); // one full set
      speed = step > 0 ? step / interval : 0;
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    // Re-measure when items/clones are added or removed (the loop set may be
    // toggled in based on overflow), since that changes the loop length.
    const mo = new MutationObserver(measure);
    mo.observe(el, { childList: true });

    let raf = 0;
    let last = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!last) last = now;
      const dt = Math.min(now - last, 50); // clamp after the tab was hidden
      last = now;
      if (pausedRef.current || document.hidden || setWidth <= 0 || speed <= 0) return;

      el.scrollLeft += rtl ? -speed * dt : speed * dt;

      // Seamless wrap onto the identical duplicated frame.
      const pos = rtl ? -el.scrollLeft : el.scrollLeft;
      if (pos >= setWidth) el.scrollLeft += rtl ? setWidth : -setWidth;
      else if (pos < 0) el.scrollLeft += rtl ? -setWidth : setWidth;
    };
    raf = requestAnimationFrame(frame);

    el.addEventListener("pointerenter", pause);
    el.addEventListener("pointerleave", resume);
    el.addEventListener("pointerdown", pause);
    el.addEventListener("pointerup", resume);
    el.addEventListener("touchstart", pause, { passive: true });
    el.addEventListener("touchend", resume, { passive: true });
    el.addEventListener("focusin", pause);
    el.addEventListener("focusout", resume);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      clearTimeout(resumeTimerRef.current);
      el.removeEventListener("pointerenter", pause);
      el.removeEventListener("pointerleave", resume);
      el.removeEventListener("pointerdown", pause);
      el.removeEventListener("pointerup", resume);
      el.removeEventListener("touchstart", pause);
      el.removeEventListener("touchend", resume);
      el.removeEventListener("focusin", pause);
      el.removeEventListener("focusout", resume);
    };
  }, [ref, interval, enabled, pause, resume]);

  return { pause, resume };
}
