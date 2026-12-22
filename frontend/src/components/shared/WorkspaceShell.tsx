"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AppSidebar } from "./AppSidebar";
import { TopBar } from "./TopBar";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { useAuth } from "@/src/lib/auth";

export function WorkspaceShell({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { user, loading, hasRole } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else if (admin && !hasRole("super_admin")) router.replace("/dashboard");
  }, [admin, hasRole, loading, pathname, router, user]);

  if (loading || !user || (admin && !hasRole("super_admin"))) {
    return <main className="page-shell space-y-4"><Skeleton className="h-10 w-48" /><Skeleton className="h-64 w-full" /></main>;
  }
  return <div className="flex min-h-screen">
    <AppSidebar adminMode={admin} />
    <div className="min-w-0 flex-1"><TopBar adminMode={admin} />{children}</div>
  </div>;
}
