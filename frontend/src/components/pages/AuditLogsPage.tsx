"use client";

import { useMemo, useState } from "react";
import { DataTable, type Column } from "@/src/components/shared/DataTable";
import { FilterBar } from "@/src/components/shared/FilterBar";
import { PageHeader } from "@/src/components/shared/PageHeader";
import { Card } from "@/src/components/ui/Card";
import { ErrorBanner } from "@/src/components/ui/ErrorBanner";
import { formatDateTime } from "@/src/lib/format";
import { useApiList } from "@/src/lib/useApiList";
import type { AuditLog } from "@/src/lib/types";

export default function AuditLogsPage() {
  const data = useApiList<AuditLog>("/api/v1/admin/audit-logs", 20);
  const [query, setQuery] = useState("");
  const rows = useMemo(() => data.rows.filter((row) => `${row.action} ${row.resource} ${row.actor_id ?? ""} ${row.tenant_id ?? ""} ${JSON.stringify(row.details_json ?? {})}`.toLowerCase().includes(query.toLowerCase())), [data.rows, query]);
  const columns = useMemo<Column<AuditLog>[]>(() => [
    { key: "time", header: "Timestamp", render: (row) => <span className="data-font whitespace-nowrap text-xs">{formatDateTime(row.created_at)}</span> },
    { key: "action", header: "Action", render: (row) => <span className="data-font text-xs">{row.action}</span> },
    { key: "resource", header: "Resource", render: (row) => <span className="data-font text-xs">{row.resource}</span> },
    { key: "tenant", header: "Tenant", render: (row) => <span className="data-font text-xs">{row.tenant_id?.slice(0, 12) ?? "Platform"}</span> },
    { key: "actor", header: "Actor", render: (row) => <span className="data-font text-xs">{row.actor_id?.slice(0, 12) ?? "System"}</span> },
    { key: "details", header: "Details", render: (row) => <span className="data-font block max-w-xs truncate text-xs">{JSON.stringify(row.details_json ?? {})}</span> },
  ], []);
  return <main className="page-shell">
    <PageHeader title="Audit logs" subtitle="Review administrative and tenant events." />
    <Card className="overflow-hidden">
      <div className="border-b border-border p-4"><FilterBar onSearch={setQuery} placeholder="Search action, resource, tenant or actor…" /></div>
      {data.error && <div className="p-4"><ErrorBanner message={data.error} onRetry={data.refresh} /></div>}
      <DataTable columns={columns} rows={rows} getRowKey={(row) => row.id} loading={data.loading} emptyTitle="No audit events" emptyDescription="Audit events will appear as administrative changes occur." pagination={{ offset: data.offset, limit: data.limit, onChange: data.setOffset, hasNext: data.hasNext }} />
      <p className="border-t border-border px-4 py-3 text-xs text-muted">Search applies to the current page; the API supports limit/offset only, without server-side filters.</p>
    </Card>
  </main>;
}
