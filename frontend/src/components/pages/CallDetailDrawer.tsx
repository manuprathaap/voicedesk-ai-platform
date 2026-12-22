"use client";

import { useEffect, useState } from "react";
import { Phone, Clock3, Hash, Bot } from "lucide-react";
import { SlideOverDrawer } from "@/src/components/ui/SlideOverDrawer";
import { StatusBadge } from "@/src/components/ui/StatusBadge";
import { ErrorBanner } from "@/src/components/ui/ErrorBanner";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { api, ApiError } from "@/src/lib/api";
import { formatDateTime, formatDuration } from "@/src/lib/format";
import type { CallRecord } from "@/src/lib/types";

export default function CallDetailDrawer({ callId, open, onClose }: { callId: string | null; open: boolean; onClose: () => void }) {
  const [result, setResult] = useState<{ id: string; call: CallRecord | null; error: string | null }>({ id: "", call: null, error: null });
  useEffect(() => {
    if (!open || !callId) return;
    const controller = new AbortController();
    api<CallRecord>(`/api/v1/calls/${callId}`, { signal: controller.signal })
      .then((call) => setResult({ id: callId, call, error: null }))
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setResult({ id: callId, call: null, error: cause instanceof ApiError ? cause.message : "Could not load call details." });
      });
    return () => controller.abort();
  }, [callId, open]);
  const loading = Boolean(open && callId && result.id !== callId);
  const call = result.id === callId ? result.call : null;
  const error = result.id === callId ? result.error : null;

  return <SlideOverDrawer open={open} onClose={onClose} title="Call details">
    {loading && <div className="space-y-3"><Skeleton className="h-24 w-full" /><Skeleton className="h-40 w-full" /></div>}
    {error && <ErrorBanner message={error} />}
    {call && !loading && <div className="space-y-6">
      <div className="flex items-start justify-between"><div><p className="data-font text-xs text-muted">{call.external_call_id ?? call.id}</p><p className="mt-1 text-lg font-semibold">{call.phone_number ?? "Unknown caller"}</p></div><StatusBadge status={call.status} /></div>
      <div className="grid grid-cols-2 gap-3">
        <Info icon={<Clock3 size={15} />} label="Duration" value={formatDuration(call.duration_seconds)} />
        <Info icon={<Phone size={15} />} label="Started" value={formatDateTime(call.created_at)} />
        <Info icon={<Bot size={15} />} label="Agent ID" value={call.agent_id ?? "Not assigned"} />
        <Info icon={<Hash size={15} />} label="Call ID" value={call.id.slice(0, 12)} />
      </div>
      <section><h3 className="mb-2 text-sm font-semibold">Summary</h3><div className="rounded-lg border border-border bg-canvas p-4 text-sm leading-6 text-muted">{call.summary || "No call summary was provided."}</div></section>
      <section><h3 className="mb-2 text-sm font-semibold">Transcript</h3><div className="rounded-lg border border-dashed border-border p-5 text-center text-sm text-muted">Transcript data is not included in the current call API response.</div></section>
    </div>}
  </SlideOverDrawer>;
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="rounded-lg border border-border p-3"><p className="flex items-center gap-1.5 text-xs text-muted">{icon}{label}</p><p className="mt-2 truncate text-sm font-medium">{value}</p></div>;
}
