import { Inbox } from "lucide-react";

export function EmptyState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return <div className="flex min-h-44 flex-col items-center justify-center px-6 py-10 text-center">
    <span className="mb-3 rounded-full bg-canvas p-3 text-muted"><Inbox size={20} /></span>
    <h3 className="font-semibold text-ink">{title}</h3>
    <p className="mt-1 max-w-md text-sm text-muted">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>;
}
