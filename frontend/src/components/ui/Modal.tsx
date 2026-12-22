"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null;
  return <div className="fixed inset-0 z-50 grid place-items-center bg-[var(--color-overlay)] p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-lg rounded-xl border border-border bg-surface shadow-sm">
      <header className="flex items-center justify-between border-b border-border px-5 py-4">
        <h2 className="font-semibold">{title}</h2><button aria-label="Close" onClick={onClose} className="rounded p-1 text-muted hover:bg-canvas"><X size={18} /></button>
      </header>
      <div className="p-5">{children}</div>
    </section>
  </div>;
}
