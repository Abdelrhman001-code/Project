"use client";

import { usePathname, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Popover } from "radix-ui";
import { Loader2, LogOut, Settings, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { APP_ROUTES } from "@/config/app";
import { deleteAccount, signOut } from "../api";
import { DeleteAccountDialog } from "./delete-account-dialog";

interface AccountSettingsMenuProps {
  onActionComplete?: () => void;
}

export function AccountSettingsMenu({
  onActionComplete,
}: AccountSettingsMenuProps) {
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const [popoverState, setPopoverState] = useState<{
    open: boolean;
    pathname: string;
  }>({ open: false, pathname });
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const actionInFlightRef = useRef(false);

  const isPopoverOpen = popoverState.open && popoverState.pathname === pathname;
  const isBusy = isSigningOut || isDeleting;

  const setPopoverOpen = (nextOpen: boolean) => {
    setPopoverState({ open: nextOpen, pathname });
  };

  const handleSignOut = async () => {
    if (actionInFlightRef.current) return;
    actionInFlightRef.current = true;
    setIsSigningOut(true);

    try {
      const result = await signOut();
      if (!result.ok) {
        toast.error(result.error.message);
        return;
      }

      setPopoverOpen(false);
      onActionComplete?.();
      router.replace(APP_ROUTES.login);
      router.refresh();
    } finally {
      actionInFlightRef.current = false;
      setIsSigningOut(false);
    }
  };

  const handleOpenDeleteDialog = () => {
    setPopoverOpen(false);
    setDeleteError(null);
    setDeleteDialogOpen(true);
  };

  const handleDeleteDialogChange = (nextOpen: boolean) => {
    if (isDeleting) return;
    setDeleteDialogOpen(nextOpen);
    if (!nextOpen) {
      setDeleteError(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (actionInFlightRef.current) return;
    actionInFlightRef.current = true;
    setDeleteError(null);
    setIsDeleting(true);

    try {
      const result = await deleteAccount();
      if (!result.ok) {
        setDeleteError(result.error.message);
        return;
      }

      setDeleteDialogOpen(false);
      setPopoverOpen(false);
      onActionComplete?.();
      toast.success(
        "Your account has been permanently deleted. Create a new account to sign in again.",
      );
      router.replace(APP_ROUTES.login);
      router.refresh();
    } finally {
      actionInFlightRef.current = false;
      setIsDeleting(false);
    }
  };

  return (
    <>
      <Popover.Root open={isPopoverOpen} onOpenChange={setPopoverOpen}>
        <Popover.Trigger asChild>
          <button
            type="button"
            aria-label="Account settings"
            className="text-muted-foreground hover:bg-surface-muted hover:text-foreground focus-visible:ring-ring/30 inline-flex h-9 w-full items-center gap-2.5 rounded-md px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2"
          >
            <Settings className="size-4 shrink-0" aria-hidden="true" />
            <span>Settings</span>
          </button>
        </Popover.Trigger>

        <Popover.Portal>
          <Popover.Content
            side="top"
            align="start"
            sideOffset={8}
            className="border-border bg-surface text-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 z-50 w-52 rounded-md border p-1 shadow-md outline-none"
          >
            <button
              type="button"
              disabled={isBusy}
              onClick={handleSignOut}
              className="text-foreground hover:bg-surface-muted focus-visible:ring-ring/30 flex h-9 w-full items-center gap-2.5 rounded-sm px-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 disabled:opacity-50"
            >
              {isSigningOut ? (
                <Loader2
                  className="size-4 shrink-0 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <LogOut className="size-4 shrink-0" aria-hidden="true" />
              )}
              <span>{isSigningOut ? "Signing out..." : "Sign out"}</span>
            </button>

            <div className="bg-border my-1 h-px" role="separator" />

            <button
              type="button"
              disabled={isBusy}
              onClick={handleOpenDeleteDialog}
              className="text-danger hover:bg-danger-surface focus-visible:ring-danger/30 flex h-9 w-full items-center gap-2.5 rounded-sm px-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 disabled:opacity-50"
            >
              <Trash2 className="size-4 shrink-0" aria-hidden="true" />
              <span>Delete account</span>
            </button>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      <DeleteAccountDialog
        open={deleteDialogOpen}
        isPending={isDeleting}
        error={deleteError}
        onOpenChange={handleDeleteDialogChange}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
