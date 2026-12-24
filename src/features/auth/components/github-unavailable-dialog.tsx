"use client";

import { Dialog } from "radix-ui";
import { Clock, X } from "lucide-react";

interface GithubUnavailableDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GithubUnavailableDialog({
  open,
  onOpenChange,
}: GithubUnavailableDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="border-border bg-surface text-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-lg border p-6 focus:outline-none">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="border-border bg-surface-muted text-foreground flex size-9 shrink-0 items-center justify-center rounded-md border">
                <Clock className="size-4" aria-hidden="true" />
              </div>
              <Dialog.Title className="text-base font-semibold leading-6 tracking-tight">
                GitHub sign-in unavailable
              </Dialog.Title>
            </div>
            <Dialog.Close
              aria-label="Close dialog"
              className="text-muted-foreground hover:bg-surface-muted hover:text-foreground focus-visible:ring-ring/30 inline-flex size-8 shrink-0 items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-2"
            >
              <X className="size-4" aria-hidden="true" />
            </Dialog.Close>
          </div>

          <Dialog.Description className="text-muted-foreground mt-3 text-sm leading-5">
            GitHub sign-in is not available yet. Please continue with your email
            address or use Google sign-in instead. Your form details have been
            kept safe.
          </Dialog.Description>

          <div className="mt-5 flex justify-end">
            <Dialog.Close asChild>
              <button
                type="button"
                className="bg-primary text-primary-foreground hover:bg-primary-hover focus-visible:ring-ring/30 inline-flex h-9 items-center justify-center rounded-md px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-2"
              >
                Got it
              </button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
