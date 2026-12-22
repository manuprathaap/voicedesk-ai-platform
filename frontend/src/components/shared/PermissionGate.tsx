"use client";

import type { ReactNode } from "react";
import { useAuth } from "@/src/lib/auth";

export function PermissionGate({ permission, children, mode = "hide" }: { permission: string; children: ReactNode; mode?: "hide" | "disable" }) {
  const { hasPermission } = useAuth();
  if (hasPermission(permission)) return <>{children}</>;
  if (mode === "hide") return null;
  return <fieldset disabled aria-disabled="true" title="You do not have permission" className="contents opacity-50">{children}</fieldset>;
}
