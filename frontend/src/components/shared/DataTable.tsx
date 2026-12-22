"use client";

import { useMemo, memo, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { Skeleton } from "@/src/components/ui/Skeleton";

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
}

const TableRow = memo(function TableRow({ cells }: { cells: ReactNode[] }) {
  return <tr>{cells.map((cell, index) => <td key={index}>{cell}</td>)}</tr>;
});

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  loading = false,
  emptyTitle = "Nothing here yet",
  emptyDescription = "Records will appear here when available.",
  pagination,
}: {
  columns: Column<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  pagination?: { offset: number; limit: number; onChange: (offset: number) => void; hasNext: boolean };
}) {
  const body = useMemo(() => rows.map((row) => ({
    key: getRowKey(row),
    cells: columns.map((column) => column.render(row)),
  })), [columns, getRowKey, rows]);

  return <div>
    <div className="table-wrap">
      {loading ? <div className="space-y-3 p-4">{Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-10 w-full" />)}</div>
        : rows.length === 0 ? <EmptyState title={emptyTitle} description={emptyDescription} />
          : <table className="data-table"><thead><tr>{columns.map((column) => <th className={column.className} key={column.key}>{column.header}</th>)}</tr></thead>
            <tbody>{body.map((row) => <TableRow key={row.key} cells={row.cells} />)}</tbody></table>}
    </div>
    {pagination && <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted">
      <span>Showing {rows.length ? pagination.offset + 1 : 0}–{pagination.offset + rows.length}</span>
      <div className="flex gap-2">
        <button className="rounded border border-border p-1.5 disabled:opacity-40" aria-label="Previous page" disabled={pagination.offset === 0 || loading} onClick={() => pagination.onChange(Math.max(0, pagination.offset - pagination.limit))}><ChevronLeft size={16} /></button>
        <button className="rounded border border-border p-1.5 disabled:opacity-40" aria-label="Next page" disabled={!pagination.hasNext || loading} onClick={() => pagination.onChange(pagination.offset + pagination.limit)}><ChevronRight size={16} /></button>
      </div>
    </div>}
  </div>;
}
