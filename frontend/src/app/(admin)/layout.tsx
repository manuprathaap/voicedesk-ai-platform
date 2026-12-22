import type { ReactNode } from "react";
import { WorkspaceShell } from "@/src/components/shared/WorkspaceShell";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <WorkspaceShell admin>{children}</WorkspaceShell>;
}
