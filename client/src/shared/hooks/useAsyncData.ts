import { useCallback, useEffect, useRef, useState } from "react";

export type AsyncDataState<T> = {
  data: T | undefined;
  loading: boolean;
  error: Error | null;
  retry: () => void;
  setData: (updater: T | ((prev: T | undefined) => T | undefined)) => void;
};

/** Replaces only the matching item by `id`, keeping every sibling reference untouched. */
export function replaceById<T extends { id: string }>(items: readonly T[], updated: T): T[] {
  return items.map((item) => (item.id === updated.id ? updated : item));
}

/** Prepends a newly created item without mutating existing item references. */
export function prependItem<T>(items: readonly T[], created: T): T[] {
  return [created, ...items];
}

/** Removes only the matching item by `id`, preserving all sibling item references. */
export function removeById<T extends { id: string }>(items: readonly T[], id: string): T[] {
  return items.filter((item) => item.id !== id);
}

/**
 * Loads async service data with cancellation handling, derived loading state,
 * targeted in-place updates (`setData`), error reporting, and retry support.
 */
export function useAsyncData<T>(
  loader: () => Promise<T>,
  deps: readonly (string | number | boolean | undefined | null)[] = [],
  options: { keepPrevious?: boolean } = {},
): AsyncDataState<T> {
  const loaderRef = useRef(loader);
  const [attempt, setAttempt] = useState(0);
  const requestToken = `${attempt}:${deps.map((dep) => String(dep ?? "")).join("|")}`;

  const [settled, setSettled] = useState<{
    token: string;
    data: T | undefined;
    error: Error | null;
  }>({
    token: "",
    data: undefined,
    error: null,
  });

  useEffect(() => {
    loaderRef.current = loader;
  });

  useEffect(() => {
    let cancelled = false;

    Promise.resolve()
      .then(() => loaderRef.current())
      .then(
        (result) => {
          if (!cancelled) {
            setSettled({ token: requestToken, data: result, error: null });
          }
        },
        (err: unknown) => {
          if (!cancelled) {
            const normalized =
              err instanceof Error ? err : new Error("Unable to load content right now.");
            setSettled((prev) => ({
              token: requestToken,
              data: options.keepPrevious ? prev.data : undefined,
              error: normalized,
            }));
          }
        },
      );

    return () => {
      cancelled = true;
    };
  }, [requestToken, options.keepPrevious]);

  const retry = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  const setData = useCallback((updater: T | ((prev: T | undefined) => T | undefined)) => {
    setSettled((prev) => {
      const nextData =
        typeof updater === "function"
          ? (updater as (current: T | undefined) => T | undefined)(prev.data)
          : updater;
      return { ...prev, data: nextData, error: null };
    });
  }, []);

  const isCurrent = settled.token === requestToken;
  return {
    data: isCurrent || options.keepPrevious ? settled.data : undefined,
    loading: !isCurrent,
    error: isCurrent ? settled.error : null,
    retry,
    setData,
  };
}
