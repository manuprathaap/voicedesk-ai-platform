"use client";

import { useAuth } from "@/src/lib/auth";
import { PageHeader } from "@/src/components/shared/PageHeader";
import { Card } from "@/src/components/ui/Card";
import { StatusBadge } from "@/src/components/ui/StatusBadge";

export default function SettingsPage() {
  const { user, tenant } = useAuth();
  return <main className="page-shell">
    <PageHeader title="Workspace settings" subtitle="Your tenant and account details." />
    <div className="grid max-w-3xl gap-5">
      <Card className="p-6"><h2 className="font-semibold">Workspace</h2><dl className="mt-5 grid gap-4 sm:grid-cols-2">
        <Detail label="Workspace name" value={tenant?.name ?? "Loading…"} /><Detail label="Workspace slug" value={tenant?.slug ?? "—"} /><div><dt className="text-xs text-muted">Status</dt><dd className="mt-2">{tenant?.status ? <StatusBadge status={tenant.status} /> : "—"}</dd></div><Detail label="Tenant ID" value={tenant?.id ?? "—"} mono />
      </dl><p className="mt-5 border-t border-border pt-4 text-xs leading-5 text-muted">The current API does not expose workspace settings update endpoints. These values are read-only.</p></Card>
      <Card className="p-6"><h2 className="font-semibold">Your account</h2><dl className="mt-5 grid gap-4 sm:grid-cols-2"><Detail label="Name" value={user?.full_name ?? "—"} /><Detail label="Email" value={user?.email ?? "—"} /><Detail label="Role(s)" value={user?.roles.map((role) => role.replaceAll("_", " ")).join(", ") ?? "—"} /></dl></Card>
    </div>
  </main>;
}

function Detail({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return <div className="min-w-0"><dt className="text-xs text-muted">{label}</dt><dd className={`mt-1 truncate text-sm font-medium ${mono ? "data-font text-xs" : ""}`}>{value}</dd></div>;
}
