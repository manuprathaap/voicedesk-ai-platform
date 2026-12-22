"use client";

import { useCallback, useMemo, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { DataTable, type Column } from "@/src/components/shared/DataTable";
import { FilterBar } from "@/src/components/shared/FilterBar";
import { PageHeader } from "@/src/components/shared/PageHeader";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { ErrorBanner } from "@/src/components/ui/ErrorBanner";
import { StatusBadge } from "@/src/components/ui/StatusBadge";
import { api, ApiError } from "@/src/lib/api";
import { useApiList } from "@/src/lib/useApiList";
import type { TenantSummary } from "@/src/lib/types";

export default function AdminTenantsPage() {
  const data = useApiList<TenantSummary>("/api/v1/admin/tenants", 20);
  const { refresh } = data;
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const rows = useMemo(() => data.rows.filter((tenant) => `${tenant.name} ${tenant.slug} ${tenant.id} ${tenant.status}`.toLowerCase().includes(query.toLowerCase())), [data.rows, query]);
  const toggle = useCallback(async (tenant: TenantSummary) => {
    setBusy(tenant.id); setError(null);
    try { await api<TenantSummary>(`/api/v1/admin/tenants/${tenant.id}/status`, { method: "PATCH", body: { status: tenant.status === "active" ? "suspended" : "active" } }); refresh(); }
    catch (cause) { setError(cause instanceof ApiError ? cause.message : "Could not update tenant status."); }
    finally { setBusy(null); }
  }, [refresh]);
  const columns = useMemo<Column<TenantSummary>[]>(() => [
    { key: "tenant", header: "Tenant", render: (tenant) => <div><p className="font-medium">{tenant.name}</p><p className="data-font mt-1 text-[11px] text-muted">{tenant.slug}</p></div> },
    { key: "id", header: "Tenant ID", render: (tenant) => <span className="data-font text-xs">{tenant.id.slice(0, 12)}…</span> },
    { key: "status", header: "Status", render: (tenant) => <StatusBadge status={tenant.status} /> },
    { key: "action", header: "Access", render: (tenant) => <Button variant={tenant.status === "active" ? "danger" : "secondary"} className="min-h-8 px-3 text-xs" loading={busy === tenant.id} onClick={() => void toggle(tenant)}>{tenant.status === "active" ? "Suspend" : "Activate"}</Button> },
  ], [busy, toggle]);

  return <main className="page-shell">
    <PageHeader title="Tenant directory" subtitle="Review workspace status across the platform." action={<Button variant="secondary" disabled title="Tenant creation endpoint is not available"><ShieldCheck size={15} />Create tenant unavailable</Button>} />
    <Card className="overflow-hidden">
      <div className="border-b border-border p-4"><FilterBar onSearch={setQuery} placeholder="Search tenants on this page…" /></div>
      {(data.error || error) && <div className="p-4"><ErrorBanner message={error ?? data.error ?? ""} onRetry={data.refresh} /></div>}
      <DataTable columns={columns} rows={rows} getRowKey={(tenant) => tenant.id} loading={data.loading} emptyTitle="No tenants found" emptyDescription="No tenant workspaces were returned for this page." pagination={{ offset: data.offset, limit: data.limit, onChange: data.setOffset, hasNext: data.hasNext }} />
      <p className="border-t border-border px-4 py-3 text-xs text-muted">Search applies to this page only. API supports limit/offset and status updates; it does not support server search or tenant creation.</p>
    </Card>
  </main>;
}
