"use client";

import { Search } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useDebounce } from "@/src/lib/useDebounce";
import { useEffect } from "react";

export function FilterBar({ onSearch, placeholder = "Search this page…", children }: { onSearch: (value: string) => void; placeholder?: string; children?: ReactNode }) {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 300);
  useEffect(() => onSearch(debouncedQuery), [debouncedQuery, onSearch]);
  return <div className="flex flex-wrap items-center gap-3">
    <label className="relative min-w-56 flex-1">
      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
      <input className="field pl-9" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={placeholder} />
    </label>
    {children}
  </div>;
}
