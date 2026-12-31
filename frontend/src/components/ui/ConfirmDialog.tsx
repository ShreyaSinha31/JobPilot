"use client";

import { Loader2 } from "lucide-react";
import Modal from "./Modal";

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  title: string;
  description: string;
  confirmLabel?: string;
  isLoading?: boolean;
  danger?: boolean;
}

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Delete",
  isLoading = false,
  danger = true,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <p className="text-sm text-[#526174] leading-6">{description}</p>
      <div className="flex items-center justify-end gap-2.5 mt-6">
        <button
          type="button"
          onClick={onClose}
          disabled={isLoading}
          className="px-3.5 py-2 text-sm font-medium rounded-lg border border-[#DCE3EB] text-[#172B4D] hover:bg-[#F7F8FA] transition disabled:opacity-50 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => void onConfirm()}
          disabled={isLoading}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg text-white transition disabled:opacity-60 cursor-pointer ${
            danger
              ? "bg-red-600 hover:bg-red-700"
              : "bg-[#3F6F68] hover:bg-[#315A54]"
          }`}
        >
          {isLoading && <Loader2 size={14} className="animate-spin" />}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
