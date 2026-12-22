"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Building2, CircleCheck, CirclePause, ShieldAlert } from "lucide-react";
import { DataTable, type Column } from "@/src/components/shared/DataTable";
import { KpiCard } from "@/src/components/shared/KpiCard";
import { PageHeader } from "@/src/components/shared/PageHeader";
import { Card } from "@/src/components/ui/Card";
import { ErrorBanner } from "@/src/components/ui/ErrorBanner";
import { StatusBadge } from "@/src/components/ui/StatusBadge";
import { useApiList } from "@/src/lib/useApiList";
import type { TenantSummary } from "@/src/lib/types";

export default function AdminDashboardPage() {
  const tenants = useApiList<TenantSummary>("/api/v1/admin/tenants", 100);
  const columns = useMemo<Column<TenantSummary>[]>(() => [
    { key: "name", header: "Tenant", render: (tenant) => <div><p className="font-medium">{tenant.name}</p><p className="data-font mt-1 text-xs text-muted">{tenant.slug}</p></div> },
    { key: "status", header: "Status", render: (tenant) => <StatusBadge status={tenant.status} /> },
    { key: "id", header: "Tenant ID", render: (tenant) => <span className="data-font text-xs">{tenant.id.slice(0, 14)}…</span> },
  ], []);
  const active = tenants.rows.filter((tenant) => tenant.status === "active").length;
  const suspended = tenants.rows.filter((tenant) => tenant.status === "suspended").length;
  return <main className="page-shell">
    <PageHeader title="Platform overview" subtitle="Tenant health and platform access at a glance." action={<Link href="/admin/tenants" className="text-sm font-semibold text-brand-primary">Tenant directory →</Link>} />
    {tenants.error && <div className="mb-5"><ErrorBanner message={tenants.error} onRetry={tenants.refresh} /></div>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard label="Tenants loaded" value={tenants.loading ? "—" : tenants.rows.length} note="Latest 100 from API" icon={<Building2 size={18} />} />
      <KpiCard label="Active" value={tenants.loading ? "—" : active} note="Current page" icon={<CircleCheck size={18} />} />
      <KpiCard label="Suspended" value={tenants.loading ? "—" : suspended} note="Current page" icon={<CirclePause size={18} />} />
      <KpiCard label="Platform events" value="—" note="No aggregate endpoint" icon={<ShieldAlert size={18} />} />
    </div>
    <Card className="mt-6 overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-5 py-4"><div><h2 className="font-semibold">Tenant health</h2><p className="mt-1 text-xs text-muted">Recent workspaces returned by the platform API</p></div><Link href="/admin/tenants" className="text-xs font-semibold text-brand-primary">Manage tenants</Link></div>
      <DataTable columns={columns} rows={tenants.rows.slice(0, 8)} getRowKey={(row) => row.id} loading={tenants.loading} emptyTitle="No tenant records" emptyDescription="Tenant status will appear here after workspaces are created." />
      <p className="border-t border-border px-4 py-3 text-xs text-muted">The API has no global call, member, or usage aggregates; displayed counts reflect the loaded tenant records only.</p>
    </Card>
  </main>;
}
