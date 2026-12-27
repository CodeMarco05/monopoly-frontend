"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";

/** GET `path` on mount and on `reload()`. Pass `null` to skip. */
export function useApi<T>(path: string | null) {
  const [result, setResult] = useState<{
    path: string;
    data?: T;
    error?: ApiError;
  }>();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!path) return;
    let stale = false;
    api<T>(path).then(
      (data) => !stale && setResult({ path, data }),
      (error: ApiError) => !stale && setResult({ path, error }),
    );
    return () => {
      stale = true;
    };
  }, [path, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  const current = result?.path === path ? result : undefined;
  return { data: current?.data, error: current?.error, reload };
}
