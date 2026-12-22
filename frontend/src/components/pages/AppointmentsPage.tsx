"use client";

import { useCallback, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { DataTable, type Column } from "@/src/components/shared/DataTable";
import { FilterBar } from "@/src/components/shared/FilterBar";
import { PageHeader } from "@/src/components/shared/PageHeader";
import { PermissionGate } from "@/src/components/shared/PermissionGate";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { ErrorBanner } from "@/src/components/ui/ErrorBanner";
import { FormField } from "@/src/components/ui/FormField";
import { Input } from "@/src/components/ui/Input";
import { Modal } from "@/src/components/ui/Modal";
import { StatusBadge } from "@/src/components/ui/StatusBadge";
import { Textarea } from "@/src/components/ui/Textarea";
import { api, ApiError } from "@/src/lib/api";
import { formatDateTime } from "@/src/lib/format";
import { useApiList } from "@/src/lib/useApiList";
import type { Appointment } from "@/src/lib/types";

const tabs = ["all", "scheduled", "confirmed", "cancelled", "completed"] as const;
type AppointmentTab = (typeof tabs)[number];

export default function AppointmentsPage() {
  const data = useApiList<Appointment>("/api/v1/appointments", 20);
  const { refresh } = data;
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<AppointmentTab>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const updateStatus = useCallback(async (id: string, status: string) => {
    setSavingId(id);
    setActionError(null);
    try { await api<Appointment>(`/api/v1/appointments/${id}`, { method: "PATCH", body: { status } }); refresh(); }
    catch (cause) { setActionError(cause instanceof ApiError ? cause.message : "Could not update appointment."); }
    finally { setSavingId(null); }
  }, [refresh]);
  const columns = useMemo<Column<Appointment>[]>(() => [
    { key: "customer", header: "Customer", render: (row) => <div><p className="font-medium">{row.customer_name}</p><p className="data-font mt-1 text-xs text-muted">{row.phone_number ?? "No phone"}</p></div> },
    { key: "time", header: "Start time", render: (row) => <span className="data-font text-xs">{formatDateTime(row.starts_at)}</span> },
    { key: "end", header: "End time", render: (row) => <span className="data-font text-xs">{formatDateTime(row.ends_at)}</span> },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
    { key: "actions", header: "Actions", render: (row) => <AppointmentActions row={row} busy={savingId === row.id} onChange={(status) => void updateStatus(row.id, status)} /> },
  ], [savingId, updateStatus]);

  const filtered = useMemo(() => data.rows.filter((row) => (tab === "all" || row.status === tab) && `${row.customer_name} ${row.phone_number ?? ""} ${row.notes ?? ""}`.toLowerCase().includes(query.toLowerCase())), [data.rows, query, tab]);
  return <main className="page-shell">
    <PageHeader title="Appointments" subtitle="Manage bookings created for your workspace." action={<PermissionGate permission="appointments:write"><Button onClick={() => setCreateOpen(true)}><Plus size={16} />New appointment</Button></PermissionGate>} />
    <Card className="overflow-hidden">
      <div className="border-b border-border p-4">
        <div className="mb-4 flex flex-wrap gap-1">{tabs.map((item) => <button key={item} aria-pressed={tab === item} onClick={() => setTab(item)} className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${tab === item ? "bg-[var(--color-primary-soft)] text-brand-primary" : "text-muted hover:bg-canvas"}`}>{item}</button>)}</div>
        <FilterBar onSearch={setQuery} placeholder="Search customers or phone…" />
      </div>
      {(data.error || actionError) && <div className="p-4"><ErrorBanner message={actionError ?? data.error ?? ""} onRetry={data.refresh} /></div>}
      <DataTable columns={columns} rows={filtered} getRowKey={(row) => row.id} loading={data.loading} emptyTitle="No appointments" emptyDescription="Bookings will appear here once they are added." pagination={{ offset: data.offset, limit: data.limit, onChange: data.setOffset, hasNext: data.hasNext }} />
      <div className="border-t border-border px-4 py-3 text-xs text-muted">Status filtering and search apply to this page; the API paginates with limit and offset.</div>
    </Card>
    <CreateAppointment open={createOpen} onClose={() => setCreateOpen(false)} onCreated={data.refresh} onError={setActionError} />
  </main>;
}

function AppointmentActions({ row, busy, onChange }: { row: Appointment; busy: boolean; onChange: (status: string) => void }) {
  return <div className="flex gap-2">
    <PermissionGate permission="appointments:write">
      {row.status === "scheduled" && <button disabled={busy} onClick={() => onChange("confirmed")} className="text-xs font-semibold text-brand-primary disabled:opacity-40">Confirm</button>}
      {row.status !== "cancelled" && row.status !== "completed" && <button disabled={busy} onClick={() => onChange("cancelled")} className="text-xs font-semibold text-[var(--status-danger-text)] disabled:opacity-40">Cancel</button>}
    </PermissionGate>
  </div>;
}

function CreateAppointment({ open, onClose, onCreated, onError }: { open: boolean; onClose: () => void; onCreated: () => void; onError: (message: string | null) => void }) {
  const [customer, setCustomer] = useState("");
  const [phone, setPhone] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    onError(null);
    try {
      await api<Appointment>("/api/v1/appointments", { method: "POST", body: { customer_name: customer, phone_number: phone || null, starts_at: new Date(startsAt).toISOString(), ends_at: new Date(endsAt).toISOString(), notes: notes || null } });
      onCreated();
      onClose();
      setCustomer(""); setPhone(""); setStartsAt(""); setEndsAt(""); setNotes("");
    } catch (cause) { onError(cause instanceof ApiError ? cause.message : "Could not create appointment."); }
    finally { setLoading(false); }
  }
  return <Modal open={open} onClose={onClose} title="Create appointment">
    <form className="space-y-4" onSubmit={(event) => void submit(event)}>
      <FormField label="Customer name" htmlFor="customer"><Input id="customer" required value={customer} onChange={(event) => setCustomer(event.target.value)} /></FormField>
      <FormField label="Phone number" htmlFor="phone"><Input id="phone" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} /></FormField>
      <div className="grid gap-4 sm:grid-cols-2"><FormField label="Starts at" htmlFor="starts"><Input id="starts" type="datetime-local" required value={startsAt} onChange={(event) => setStartsAt(event.target.value)} /></FormField><FormField label="Ends at" htmlFor="ends"><Input id="ends" type="datetime-local" required value={endsAt} onChange={(event) => setEndsAt(event.target.value)} /></FormField></div>
      <FormField label="Notes" htmlFor="notes"><Textarea id="notes" value={notes} onChange={(event) => setNotes(event.target.value)} /></FormField>
      <p className="text-xs text-muted">Times are submitted with timezone offsets. Overlapping bookings are rejected by the API.</p>
      <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={loading}>Create appointment</Button></div>
    </form>
  </Modal>;
}
