import { AlertCircle } from "lucide-react";

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <div role="alert" className="flex items-center justify-between gap-4 rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] px-4 py-3 text-sm text-[var(--status-danger-text)]">
    <span className="flex items-center gap-2"><AlertCircle size={16} />{message}</span>
    {onRetry && <button className="font-semibold underline" onClick={onRetry}>Retry</button>}
  </div>;
}
