"use client";

import { Info } from "lucide-react";
import { Button } from "@/src/components/ui/Button";
import { Modal } from "@/src/components/ui/Modal";

export default function InviteModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <Modal open={open} onClose={onClose} title="Invite a team member">
    <div className="rounded-lg border border-[var(--status-pending-border)] bg-[var(--status-pending-bg)] p-4 text-sm leading-6 text-[var(--status-pending-text)]">
      <p className="flex items-center gap-2 font-semibold"><Info size={16} />Invitation API not available</p>
      <p className="mt-2">The current FastAPI backend does not expose endpoints to create invitations, list members, or change member roles. No request has been sent.</p>
    </div>
    <div className="mt-5 flex justify-end"><Button variant="secondary" onClick={onClose}>Close</Button></div>
  </Modal>;
}
