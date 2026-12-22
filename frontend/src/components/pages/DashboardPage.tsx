"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Bot, CalendarClock, PhoneCall, Users } from "lucide-react";
import { DataTable, type Column } from "@/src/components/shared/DataTable";
import { KpiCard } from "@/src/components/shared/KpiCard";
import { PageHeader } from "@/src/components/shared/PageHeader";
import { Card } from "@/src/components/ui/Card";
import { ErrorBanner } from "@/src/components/ui/ErrorBanner";
import { StatusBadge } from "@/src/components/ui/StatusBadge";
import { useAuth } from "@/src/lib/auth";
import { formatDateTime, formatDuration } from "@/src/lib/format";
import { useApiList } from "@/src/lib/useApiList";
import type { Agent, Appointment, CallRecord } from "@/src/lib/types";

export default function DashboardPage() {
  const { user, tenant } = useAuth();
  const agents = useApiList<Agent>("/api/v1/agents", 100);
  const calls = useApiList<CallRecord>("/api/v1/calls", 5);
  const appointments = useApiList<Appointment>("/api/v1/appointments", 100);
  const recentColumns = useMemo<Column<CallRecord>[]>(() => [
    { key: "caller", header: "Caller", render: (row) => <span className="data-font">{row.phone_number ?? "Unknown"}</span> },
    { key: "time", header: "Time", render: (row) => <span className="text-xs text-muted">{formatDateTime(row.created_at)}</span> },
    { key: "duration", header: "Duration", render: (row) => <span className="data-font text-xs">{formatDuration(row.duration_seconds)}</span> },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
  ], []);
  const upcoming = useMemo(() => appointments.rows.filter((item) => item.starts_at >= new Date().toISOString() && item.status !== "cancelled").slice(0, 5), [appointments.rows]);
  const errors = [agents.error, calls.error, appointments.error].filter(Boolean);

  return <main className="page-shell">
    <PageHeader title="Good to see you" subtitle="Here’s an overview of your VoiceDesk workspace." />
    {user && tenant && <section className="mb-5 grid gap-4 lg:grid-cols-2">
      <Card className="p-5">
        <h2 className="font-semibold">Signed-in account</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><dt className="text-xs text-muted">Name</dt><dd className="mt-1 text-sm font-medium">{user.full_name}</dd></div>
          <div><dt className="text-xs text-muted">Email</dt><dd className="mt-1 break-all text-sm font-medium">{user.email}</dd></div>
          <div><dt className="text-xs text-muted">Role</dt><dd className="mt-1 text-sm font-medium">{user.roles.map((role) => role.replaceAll("_", " ")).join(", ")}</dd></div>
          <div><dt className="text-xs text-muted">Tenant</dt><dd className="mt-1 text-sm font-medium">{tenant.name}</dd></div>
          <div><dt className="text-xs text-muted">Workspace status</dt><dd className="mt-1"><StatusBadge status={tenant.status} /></dd></div>
          <div><dt className="text-xs text-muted">Workspace slug</dt><dd className="data-font mt-1 text-xs">{tenant.slug}</dd></div>
          <div className="sm:col-span-2"><dt className="text-xs text-muted">User ID</dt><dd className="data-font mt-1 break-all text-xs">{user.id}</dd></div>
          <div className="sm:col-span-2"><dt className="text-xs text-muted">Tenant ID</dt><dd className="data-font mt-1 break-all text-xs">{tenant.id}</dd></div>
        </dl>
      </Card>
      <Card className="p-5">
        <h2 className="font-semibold">Your permissions</h2>
        <p className="mt-1 text-xs text-muted">Access granted by your assigned role.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {user.permissions.map((permission) => <span key={permission} className="rounded-full border border-border bg-canvas px-2.5 py-1 text-xs text-muted">{permission}</span>)}
          {user.permissions.length === 0 && <span className="text-sm text-muted">No permissions assigned.</span>}
        </div>
      </Card>
    </section>}
    {errors.length > 0 && <div className="mb-5 space-y-2">{errors.map((error) => <ErrorBanner key={error} message={error ?? ""} />)}</div>}
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard label="Active agents" value={agents.loading ? "—" : agents.rows.filter((item) => item.status === "active").length} note="From latest 100 agents" icon={<Bot size={18} />} />
      <KpiCard label="Recent calls" value={calls.loading ? "—" : calls.rows.length} note="Latest 5 calls loaded" icon={<PhoneCall size={18} />} />
      <KpiCard label="Upcoming appointments" value={appointments.loading ? "—" : upcoming.length} note="From latest 100 bookings" icon={<CalendarClock size={18} />} />
      <KpiCard label="Team members" value="—" note="Member list endpoint unavailable" icon={<Users size={18} />} />
    </section>
    <section className="mt-6 grid items-start gap-5 xl:grid-cols-3">
      <Card className="overflow-hidden xl:col-span-2">
        <div className="flex items-center justify-between border-b border-border px-5 py-4"><div><h2 className="font-semibold">Recent calls</h2><p className="mt-0.5 text-xs text-muted">Latest call activity</p></div><Link href="/calls" className="text-xs font-semibold text-brand-primary hover:underline">View all</Link></div>
        <DataTable columns={recentColumns} rows={calls.rows} getRowKey={(row) => row.id} loading={calls.loading} emptyTitle="No recent calls" emptyDescription="Calls will show up when the voice service starts recording." />
      </Card>
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-4"><div><h2 className="font-semibold">Upcoming appointments</h2><p className="mt-0.5 text-xs text-muted">Next scheduled bookings</p></div><Link href="/appointments" className="text-xs font-semibold text-brand-primary hover:underline">View all</Link></div>
        {appointments.loading ? <div className="space-y-4 p-5"><div className="h-10 animate-pulse rounded bg-[var(--color-skeleton)]" /><div className="h-10 animate-pulse rounded bg-[var(--color-skeleton)]" /></div>
          : upcoming.length ? <ul className="divide-y divide-border">{upcoming.map((item) => <li key={item.id} className="flex items-center justify-between gap-3 px-5 py-4"><div className="min-w-0"><p className="truncate font-medium">{item.customer_name}</p><p className="data-font mt-1 text-[11px] text-muted">{formatDateTime(item.starts_at)}</p></div><StatusBadge status={item.status} /></li>)}</ul>
            : <p className="px-5 py-10 text-center text-sm text-muted">No upcoming appointments in the latest records.</p>}
      </Card>
    </section>
    <p className="mt-4 text-xs text-muted">Metrics are calculated from the latest records returned by paginated APIs. The backend does not currently provide aggregate KPI endpoints.</p>
  </main>;
}
