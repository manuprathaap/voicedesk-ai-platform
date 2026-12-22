"use client";

import { useState } from "react";
import Link from "next/link";
import { LogOut, Menu, ShieldCheck } from "lucide-react";
import { useAuth } from "@/src/lib/auth";

const workspaceLinks = [
  ["/dashboard", "Overview"],
  ["/agents", "AI Agents"],
  ["/calls", "Call activity"],
  ["/appointments", "Appointments"],
  ["/team", "Team"],
  ["/settings", "Settings"],
];
const adminLinks = [["/admin", "Overview"], ["/admin/tenants", "Tenants"], ["/admin/audit-logs", "Audit logs"]];

export function TopBar({ adminMode = false }: { adminMode?: boolean }) {
  const { user, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const links = adminMode ? adminLinks : workspaceLinks;
  return <header className="relative flex h-[72px] items-center justify-between border-b border-border bg-surface px-5 lg:px-8">
    <div className="flex items-center gap-3">
      <button aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)} className="rounded-md p-2 text-muted hover:bg-canvas lg:hidden"><Menu size={19} /></button>
      {adminMode && <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--color-primary-soft)] px-2.5 py-1 text-[10px] font-bold tracking-wider text-brand-primary"><ShieldCheck size={13} />ADMIN MODE</span>}
      {!adminMode && <p className="text-sm text-muted">Workspace</p>}
    </div>
    <div className="flex items-center gap-4">
      <div className="hidden text-right sm:block"><p className="text-sm font-medium">{user?.full_name ?? "Account"}</p><p className="text-xs text-muted">{user?.roles[0]?.replaceAll("_", " ") ?? ""}</p></div>
      <button aria-label="Sign out" title="Sign out" onClick={() => void signOut()} className="rounded-lg border border-border p-2 text-muted hover:bg-canvas"><LogOut size={16} /></button>
    </div>
    {menuOpen && <nav className="absolute left-3 right-3 top-[64px] z-40 rounded-xl border border-border bg-surface p-2 shadow-sm lg:hidden">{links.map(([href, label]) => <Link key={href} href={href} onClick={() => setMenuOpen(false)} className="block rounded-lg px-3 py-2.5 text-sm text-muted hover:bg-canvas hover:text-ink">{label}</Link>)}</nav>}
  </header>;
}
