"use client";

import { Button } from "./Button";
import { Modal } from "./Modal";

export function ConfirmDialog({ open, onClose, onConfirm, title, message, loading = false }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; message: string; loading?: boolean }) {
  return <Modal open={open} onClose={onClose} title={title}>
    <p className="text-sm leading-6 text-muted">{message}</p>
    <div className="mt-6 flex justify-end gap-2">
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button variant="danger" loading={loading} onClick={onConfirm}>Confirm</Button>
    </div>
  </Modal>;
}
