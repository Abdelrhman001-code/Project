"use client";

import { Dialog } from "radix-ui";
import { AlertTriangle, Loader2, X } from "lucide-react";

interface DeleteAccountDialogProps {
  open: boolean;
  isPending: boolean;
  error: string | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export function DeleteAccountDialog({
  open,
  isPending,
  error,
  onOpenChange,
  onConfirm,
}: DeleteAccountDialogProps) {
  const handleOpenChange = (nextOpen: boolean) => {
    if (isPending) return;
    onOpenChange(nextOpen);
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          onEscapeKeyDown={(event) => {
            if (isPending) event.preventDefault();
          }}
          onPointerDownOutside={(event) => {
            if (isPending) event.preventDefault();
          }}
          className="border-border bg-surface text-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-lg border p-6 focus:outline-none"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="border-danger-border bg-danger-surface text-danger flex size-9 shrink-0 items-center justify-center rounded-md border">
                <AlertTriangle className="size-4" aria-hidden="true" />
              </div>
              <Dialog.Title className="text-base font-semibold leading-6 tracking-tight">
                Delete account
              </Dialog.Title>
            </div>
            <Dialog.Close
              aria-label="Close dialog"
              disabled={isPending}
              className="text-muted-foreground hover:bg-surface-muted hover:text-foreground focus-visible:ring-ring/30 inline-flex size-8 shrink-0 items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-2 disabled:opacity-50"
            >
              <X className="size-4" aria-hidden="true" />
            </Dialog.Close>
          </div>

          <Dialog.Description className="text-muted-foreground mt-3 text-sm leading-5">
            This will permanently delete your account. You will be signed out
            immediately and will need to create a new account to sign in again.
          </Dialog.Description>

          {error ? (
            <div
              role="alert"
              className="border-danger-border bg-danger-surface text-danger mt-4 rounded-md border px-3 py-2 text-xs leading-4"
            >
              {error}
            </div>
          ) : null}

          <div className="mt-5 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleOpenChange(false)}
              className="border-border text-foreground hover:bg-surface-muted focus-visible:ring-ring/30 inline-flex h-9 items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-2 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={onConfirm}
              className="bg-danger hover:bg-danger/90 focus-visible:ring-danger/30 inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium text-white transition-colors outline-none focus-visible:ring-2 disabled:opacity-60"
            >
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Deleting...</span>
                </>
              ) : (
                "Confirm delete"
              )}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
