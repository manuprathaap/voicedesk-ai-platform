"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";

export function SlideOverDrawer({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null;
  return <div className="fixed inset-0 z-50 bg-[var(--color-overlay)]" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <aside role="dialog" aria-modal="true" aria-label={title} className="ml-auto flex h-full w-full max-w-xl flex-col border-l border-border bg-surface shadow-sm">
      <header className="flex items-center justify-between border-b border-border px-6 py-5"><h2 className="text-lg font-semibold">{title}</h2><button aria-label="Close" onClick={onClose} className="rounded p-1 text-muted hover:bg-canvas"><X size={19} /></button></header>
      <div className="flex-1 overflow-y-auto p-6">{children}</div>
    </aside>
  </div>;
}
