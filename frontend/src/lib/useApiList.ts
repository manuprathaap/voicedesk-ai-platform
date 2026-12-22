"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError, listQuery } from "@/src/lib/api";

export function useApiList<T>(path: string, limit = 20) {
  const [offset, setOffset] = useState(0);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ key: string; rows: T[]; error: string | null }>({ key: "", rows: [], error: null });
  const requestKey = `${path}?limit=${limit}&offset=${offset}&revision=${revision}`;

  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    api<T[]>(`${path}${listQuery(limit, offset)}`, { signal: controller.signal })
      .then((rows) => setResult({ key: requestKey, rows, error: null }))
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        const message = cause instanceof ApiError
          ? cause.message
          : "Unable to load records. Check your connection and try again.";
        setResult({ key: requestKey, rows: [], error: message });
      });
    return () => controller.abort();
  }, [limit, offset, path, requestKey]);

  const current = result.key === requestKey;
  const rows = current ? result.rows : [];
  return {
    rows,
    loading: !current,
    error: current ? result.error : null,
    offset,
    setOffset,
    limit,
    hasNext: rows.length === limit,
    refresh,
  };
}
