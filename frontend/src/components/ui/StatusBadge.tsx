const statusClass: Record<string, string> = {
  active: "bg-[var(--status-positive-bg)] text-[var(--status-positive-text)]",
  completed: "bg-[var(--status-positive-bg)] text-[var(--status-positive-text)]",
  confirmed: "bg-[var(--status-positive-bg)] text-[var(--status-positive-text)]",
  scheduled: "bg-[var(--status-pending-bg)] text-[var(--status-pending-text)]",
  pending: "bg-[var(--status-pending-bg)] text-[var(--status-pending-text)]",
  in_progress: "bg-[var(--status-pending-bg)] text-[var(--status-pending-text)]",
  queued: "bg-[var(--status-pending-bg)] text-[var(--status-pending-text)]",
  paused: "bg-[var(--status-neutral-bg)] text-[var(--status-neutral-text)]",
  draft: "bg-[var(--status-neutral-bg)] text-[var(--status-neutral-text)]",
  archived: "bg-[var(--status-neutral-bg)] text-[var(--status-neutral-text)]",
  failed: "bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]",
  cancelled: "bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]",
  suspended: "bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]",
};

export function StatusBadge({ status }: { status: string }) {
  const key = status.toLowerCase().replaceAll(" ", "_");
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${statusClass[key] ?? "bg-[var(--status-neutral-bg)] text-[var(--status-neutral-text)]"}`}>
    <span className="h-1.5 w-1.5 rounded-full bg-current" />{status.replaceAll("_", " ")}
  </span>;
}
