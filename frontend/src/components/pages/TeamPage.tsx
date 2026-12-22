"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Plus, Users } from "lucide-react";
import { PageHeader } from "@/src/components/shared/PageHeader";
import { PermissionGate } from "@/src/components/shared/PermissionGate";
import { DataTable } from "@/src/components/shared/DataTable";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";

const InviteModal = dynamic(() => import("./InviteModal"));

export default function TeamPage() {
  const [inviteOpen, setInviteOpen] = useState(false);
  return <main className="page-shell">
    <PageHeader title="Team" subtitle="Manage workspace access and invitations." action={<PermissionGate permission="users:manage"><Button onClick={() => setInviteOpen(true)}><Plus size={16} />Invite member</Button></PermissionGate>} />
    <div className="mb-5 rounded-lg border border-[var(--status-pending-border)] bg-[var(--status-pending-bg)] px-4 py-3 text-sm text-[var(--status-pending-text)]">Team administration is not wired yet: the backend has no member or invitation list/create endpoints.</div>
    <section className="grid gap-5 xl:grid-cols-2">
      <Card className="overflow-hidden"><div className="flex items-center gap-2 border-b border-border px-5 py-4"><Users size={17} className="text-muted" /><h2 className="font-semibold">Workspace members</h2></div><DataTable<{ id: string }> columns={[]} rows={[]} getRowKey={(row) => row.id} emptyTitle="Member list unavailable" emptyDescription="No team-member endpoint is available in the current API. Role changes are disabled to avoid sending unsupported requests." /></Card>
      <Card className="overflow-hidden"><div className="border-b border-border px-5 py-4"><h2 className="font-semibold">Pending invitations</h2></div><DataTable<{ id: string }> columns={[]} rows={[]} getRowKey={(row) => row.id} emptyTitle="Invitation list unavailable" emptyDescription="The backend does not expose invitation list or acceptance routes." /></Card>
    </section>
    <InviteModal open={inviteOpen} onClose={() => setInviteOpen(false)} />
  </main>;
}
