"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { Eye } from "lucide-react";
import { DataTable, type Column } from "@/src/components/shared/DataTable";
import { FilterBar } from "@/src/components/shared/FilterBar";
import { PageHeader } from "@/src/components/shared/PageHeader";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { ErrorBanner } from "@/src/components/ui/ErrorBanner";
import { StatusBadge } from "@/src/components/ui/StatusBadge";
import { formatDateTime, formatDuration } from "@/src/lib/format";
import { useApiList } from "@/src/lib/useApiList";
import type { CallRecord } from "@/src/lib/types";

const CallDetailDrawer = dynamic(() => import("./CallDetailDrawer"));

export default function CallsPage() {
  const data = useApiList<CallRecord>("/api/v1/calls", 20);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const rows = useMemo(() => data.rows.filter((call) => `${call.phone_number ?? ""} ${call.id} ${call.external_call_id ?? ""} ${call.status} ${call.summary ?? ""}`.toLowerCase().includes(query.toLowerCase())), [data.rows, query]);
  const columns = useMemo<Column<CallRecord>[]>(() => [
    { key: "call", header: "Call", render: (call) => <div><p className="data-font text-xs">{call.external_call_id ?? call.id.slice(0, 12)}</p><p className="mt-1 text-xs text-muted">{formatDateTime(call.created_at)}</p></div> },
    { key: "phone", header: "Caller", render: (call) => <span className="data-font">{call.phone_number ?? "Unknown"}</span> },
    { key: "status", header: "Status", render: (call) => <StatusBadge status={call.status} /> },
    { key: "duration", header: "Duration", render: (call) => <span className="data-font">{formatDuration(call.duration_seconds)}</span> },
    { key: "summary", header: "Summary", render: (call) => <span className="block max-w-xs truncate text-muted">{call.summary || "—"}</span> },
    { key: "details", header: "", render: (call) => <Button variant="ghost" className="min-h-8 px-2" onClick={() => setSelectedId(call.id)}><Eye size={15} />Details</Button> },
  ], []);

  return <main className="page-shell">
    <PageHeader title="Call activity" subtitle="Review recent calls handled by your AI receptionist." />
    <Card className="overflow-hidden">
      <div className="border-b border-border p-4"><FilterBar onSearch={setQuery} placeholder="Search caller, call ID or summary…" /></div>
      {data.error && <div className="p-4"><ErrorBanner message={data.error} onRetry={data.refresh} /></div>}
      <DataTable columns={columns} rows={rows} getRowKey={(call) => call.id} loading={data.loading} emptyTitle="No calls yet" emptyDescription="Calls will appear here after the voice service records them." pagination={{ offset: data.offset, limit: data.limit, onChange: data.setOffset, hasNext: data.hasNext }} />
      <div className="border-t border-border px-4 py-3 text-xs text-muted">Search applies to this page. API supports pagination only; transcript content is not available in the call response.</div>
    </Card>
    <CallDetailDrawer callId={selectedId} open={Boolean(selectedId)} onClose={() => setSelectedId(null)} />
  </main>;
}
