import { useCallback, useEffect, useState } from "react";

/**
 * Like `useState`, but the value survives client-side navigation and reloads
 * within the same tab (backed by `sessionStorage`).
 *
 * SSR-safe: it renders `initial` on the server and on the first client paint,
 * then hydrates the stored value in an effect — avoiding hydration mismatches.
 */
export function usePersistentState<T>(key: string, initial: T): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(initial);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(key);
      if (raw != null) setValue(JSON.parse(raw) as T);
    } catch {
      /* storage unavailable / malformed — fall back to `initial` */
    }
  }, [key]);

  const set = useCallback(
    (next: T) => {
      setValue(next);
      try {
        sessionStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* ignore quota / privacy-mode errors */
      }
    },
    [key],
  );

  return [value, set];
}
