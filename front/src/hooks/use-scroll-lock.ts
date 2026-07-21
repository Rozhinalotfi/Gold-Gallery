import { useEffect } from "react";

/**
 * Centralized, reference-counted body scroll lock.
 *
 * Multiple overlays (cart drawer, mobile menu, modals) can request a lock at the
 * same time. A plain `document.body.style.overflow = "hidden"/""` per component
 * makes them clobber each other — one closing unlocks the page while another is
 * still open, or a stale state leaves the page permanently locked. Routing the
 * lock through a shared counter fixes both: the page is locked while *any* layer
 * is open and only restored once the *last* one releases.
 */
let lockCount = 0;
let previousOverflow = "";

function lock() {
  if (lockCount === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  lockCount += 1;
}

function unlock() {
  if (lockCount === 0) return;
  lockCount -= 1;
  if (lockCount === 0) {
    // Restore whatever was there before the first lock (usually "" → auto).
    document.body.style.overflow = previousOverflow;
  }
}

/**
 * Lock body scroll while `active` is true. The lock is always released on
 * unmount or when `active` flips to false, so scroll can never get stuck —
 * even across route changes (the cleanup runs when the component unmounts).
 */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    lock();
    return unlock;
  }, [active]);
}
