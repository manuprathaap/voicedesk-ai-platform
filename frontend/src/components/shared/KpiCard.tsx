import type { ReactNode } from "react";
import { Card } from "@/src/components/ui/Card";

export function KpiCard({ label, value, note, icon }: { label: string; value: string | number; note?: string; icon: ReactNode }) {
  return <Card className="p-5">
    <div className="flex items-start justify-between"><p className="text-sm font-medium text-muted">{label}</p><span className="rounded-lg bg-[var(--color-primary-soft)] p-2 text-brand-primary">{icon}</span></div>
    <p className="mt-4 text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
    {note && <p className="mt-1 text-xs text-muted">{note}</p>}
  </Card>;
}
