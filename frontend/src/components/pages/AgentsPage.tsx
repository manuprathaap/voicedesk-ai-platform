"use client";

import dynamic from "next/dynamic";
import { memo, useCallback, useMemo, useState } from "react";
import { Bot, Pencil, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/src/components/shared/PageHeader";
import { FilterBar } from "@/src/components/shared/FilterBar";
import { PermissionGate } from "@/src/components/shared/PermissionGate";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { ConfirmDialog } from "@/src/components/ui/ConfirmDialog";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { ErrorBanner } from "@/src/components/ui/ErrorBanner";
import { LanguageChip } from "@/src/components/ui/LanguageChip";
import { StatusBadge } from "@/src/components/ui/StatusBadge";
import { api, ApiError } from "@/src/lib/api";
import { useApiList } from "@/src/lib/useApiList";
import type { Agent } from "@/src/lib/types";

const AgentDrawer = dynamic(() => import("./AgentDrawer"));

const AgentCard = memo(function AgentCard({ agent, onEdit, onDelete }: { agent: Agent; onEdit: (agent: Agent) => void; onDelete: (agent: Agent) => void }) {
  return <Card className="flex min-h-56 flex-col p-5">
    <div className="flex items-start justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--color-primary-soft)] text-brand-primary"><Bot size={19} /></span><StatusBadge status={agent.status} /></div>
    <h2 className="mt-4 font-semibold">{agent.name}</h2>
    <p className="mt-1 truncate text-sm text-muted">Voice · {agent.voice}</p>
    <p className="mt-3 line-clamp-2 min-h-10 text-sm leading-5 text-muted">{agent.system_prompt || "No system prompt has been added."}</p>
    <div className="mt-auto flex items-center justify-between pt-5">
      <div className="flex gap-1.5"><LanguageChip language="EN" /><LanguageChip language="HI" /><LanguageChip language="ML" /></div>
      <div className="flex gap-1"><PermissionGate permission="agents:write"><button aria-label={`Edit ${agent.name}`} onClick={() => onEdit(agent)} className="rounded-md p-2 text-muted hover:bg-canvas hover:text-ink"><Pencil size={15} /></button></PermissionGate><PermissionGate permission="agents:write"><button aria-label={`Delete ${agent.name}`} onClick={() => onDelete(agent)} className="rounded-md p-2 text-muted hover:bg-[var(--status-danger-surface)] hover:text-[var(--status-danger-text)]"><Trash2 size={15} /></button></PermissionGate></div>
    </div>
  </Card>;
});

export default function AgentsPage() {
  const data = useApiList<Agent>("/api/v1/agents", 100);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Agent | null>(null);
  const [deleting, setDeleting] = useState<Agent | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const filtered = useMemo(() => data.rows.filter((agent) => `${agent.name} ${agent.voice} ${agent.status}`.toLowerCase().includes(search.toLowerCase())), [data.rows, search]);
  const openEdit = useCallback((agent: Agent) => { setEditing(agent); setDrawerOpen(true); }, []);
  const openDelete = useCallback((agent: Agent) => setDeleting(agent), []);
  const closeDrawer = () => { setDrawerOpen(false); setEditing(null); };
  async function removeAgent() {
    if (!deleting) return;
    setBusy(true);
    try { await api<void>(`/api/v1/agents/${deleting.id}`, { method: "DELETE" }); setDeleting(null); data.refresh(); }
    catch (cause) { setActionError(cause instanceof ApiError ? cause.message : "Could not delete agent."); }
    finally { setBusy(false); }
  }

  return <main className="page-shell">
    <PageHeader title="AI Agents" subtitle="Manage name, voice, prompt, and status. Language chips are visual tags; they are not stored by the current API." action={<PermissionGate permission="agents:write"><Button onClick={() => { setEditing(null); setDrawerOpen(true); }}><Plus size={16} />Create agent</Button></PermissionGate>} />
    <div className="mb-5"><FilterBar onSearch={setSearch} placeholder="Search agents…" /></div>
    {(data.error || actionError) && <div className="mb-4"><ErrorBanner message={actionError ?? data.error ?? ""} onRetry={data.refresh} /></div>}
    {data.loading ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <div key={index} className="h-56 animate-pulse rounded-xl border border-border bg-[var(--color-skeleton)]" />)}</div>
      : filtered.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filtered.map((agent) => <AgentCard key={agent.id} agent={agent} onEdit={openEdit} onDelete={openDelete} />)}</div>
        : <Card><EmptyState title={search ? "No matching agents" : "No agents created"} description={search ? "Try another search." : "Create an agent to start configuring your receptionist."} /></Card>}
    {drawerOpen && <AgentDrawer key={editing?.id ?? "new-agent"} open agent={editing} onClose={closeDrawer} onSaved={data.refresh} />}
    <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={() => void removeAgent()} loading={busy} title="Delete agent" message={`Delete “${deleting?.name ?? ""}”? This action cannot be undone.`} />
  </main>;
}
