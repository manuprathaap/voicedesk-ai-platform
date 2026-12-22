"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AudioLines, CalendarDays, LayoutDashboard, PhoneCall, Settings, Shield, Users, Bot, Building2, ClipboardList } from "lucide-react";
import { useAuth } from "@/src/lib/auth";

const workspaceLinks = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/agents", label: "AI Agents", icon: Bot },
  { href: "/calls", label: "Call activity", icon: PhoneCall },
  { href: "/appointments", label: "Appointments", icon: CalendarDays },
  { href: "/team", label: "Team", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings },
];
const adminLinks = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/tenants", label: "Tenants", icon: Building2 },
  { href: "/admin/audit-logs", label: "Audit logs", icon: ClipboardList },
];

export function AppSidebar({ adminMode = false }: { adminMode?: boolean }) {
  const pathname = usePathname();
  const { tenant } = useAuth();
  const links = adminMode ? adminLinks : workspaceLinks;
  return <aside className="hidden w-64 shrink-0 border-r border-border bg-surface lg:flex lg:flex-col">
    <div className="flex h-[72px] items-center gap-3 border-b border-border px-6">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-primary text-white"><AudioLines size={19} /></span>
      <div><p className="font-semibold tracking-tight">VoiceDesk</p><p className="text-[11px] text-muted">{adminMode ? "Platform console" : tenant?.name ?? "Workspace"}</p></div>
    </div>
    <nav className="flex-1 space-y-1 px-3 py-5">
      {links.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || (href !== "/admin" && href !== "/dashboard" && pathname.startsWith(`${href}/`));
        return <Link key={href} href={href} aria-current={active ? "page" : undefined} className="nav-link"><Icon size={17} />{label}</Link>;
      })}
      {!adminMode && <div className="mt-7 border-t border-border pt-5">
        <Link href="/admin" aria-current={pathname.startsWith("/admin") ? "page" : undefined} className="nav-link"><Shield size={17} />Admin console</Link>
      </div>}
    </nav>
    <div className="border-t border-border p-4"><div className="rounded-lg bg-canvas p-3"><p className="text-[11px] text-muted">WORKSPACE</p><p className="mt-1 truncate text-sm font-medium">{tenant?.name ?? "Loading…"}</p></div></div>
  </aside>;
}
