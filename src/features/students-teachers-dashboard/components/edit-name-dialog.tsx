"use client";

import { useState, type FormEvent } from "react";
import { Dialog } from "radix-ui";
import { AlertCircle, Loader2, X } from "lucide-react";
import { editNameSchema } from "../schema";

interface EditNameDialogProps {
  open: boolean;
  formKey: string;
  title: string;
  initialName: string;
  isSaving: boolean;
  saveError: string | null;
  onOpenChange: (open: boolean) => void;
  onSave: (trimmedName: string) => Promise<void>;
}

interface EditNameFormProps {
  initialName: string;
  isSaving: boolean;
  saveError: string | null;
  onCancel: () => void;
  onSave: (trimmedName: string) => Promise<void>;
}

function EditNameForm({
  initialName,
  isSaving,
  saveError,
  onCancel,
  onSave,
}: EditNameFormProps) {
  const [name, setName] = useState(initialName);
  const [validationError, setValidationError] = useState<string | null>(null);

  const inlineError = validationError ?? saveError;
  const errorId = inlineError ? "edit-name-error" : undefined;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSaving) {
      return;
    }

    const parsed = editNameSchema.safeParse({ name });
    if (!parsed.success) {
      setValidationError(
        parsed.error.issues[0]?.message ?? "Name cannot be empty.",
      );
      return;
    }

    setValidationError(null);
    await onSave(parsed.data.name);
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4" noValidate>
      <div>
        <label
          htmlFor="edit-name-input"
          className="text-foreground block text-sm font-medium"
        >
          Name
        </label>
        <input
          id="edit-name-input"
          type="text"
          value={name}
          disabled={isSaving}
          autoFocus
          aria-invalid={Boolean(inlineError)}
          aria-describedby={errorId}
          onChange={(event) => {
            setName(event.target.value);
            if (validationError) {
              setValidationError(null);
            }
          }}
          className="border-border bg-surface text-foreground placeholder:text-subtle-foreground focus-visible:border-border-strong focus-visible:ring-ring/30 mt-1.5 block h-9 w-full rounded-md border px-3 text-sm transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>

      {inlineError && (
        <div
          id="edit-name-error"
          role="alert"
          className="border-danger-border bg-danger-surface text-danger mt-3 flex items-start gap-2 rounded-md border p-3 text-sm leading-5"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{inlineError}</p>
        </div>
      )}

      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          disabled={isSaving}
          onClick={onCancel}
          className="border-border bg-surface text-foreground hover:bg-surface-muted focus-visible:ring-ring/30 inline-flex h-9 items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSaving}
          className="bg-primary text-primary-foreground hover:bg-primary-hover focus-visible:ring-ring/30 inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving && (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          )}
          <span>{isSaving ? "Saving…" : "Save"}</span>
        </button>
      </div>
    </form>
  );
}

export function EditNameDialog({
  open,
  formKey,
  title,
  initialName,
  isSaving,
  saveError,
  onOpenChange,
  onSave,
}: EditNameDialogProps) {
  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && isSaving) {
      return;
    }
    onOpenChange(nextOpen);
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          onEscapeKeyDown={(event) => {
            if (isSaving) {
              event.preventDefault();
            }
          }}
          onPointerDownOutside={(event) => {
            if (isSaving) {
              event.preventDefault();
            }
          }}
          onInteractOutside={(event) => {
            if (isSaving) {
              event.preventDefault();
            }
          }}
          className="border-border bg-surface text-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg border p-6 focus:outline-none"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-base leading-6 font-semibold tracking-tight">
                {title}
              </Dialog.Title>
              <Dialog.Description className="text-muted-foreground mt-1 text-sm leading-5">
                Update the name for this record. Other fields are unchanged.
              </Dialog.Description>
            </div>
            <Dialog.Close
              aria-label="Close dialog"
              disabled={isSaving}
              className="text-muted-foreground hover:bg-surface-muted hover:text-foreground focus-visible:ring-ring/30 inline-flex size-8 shrink-0 items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <X className="size-4" aria-hidden="true" />
            </Dialog.Close>
          </div>

          <EditNameForm
            key={formKey}
            initialName={initialName}
            isSaving={isSaving}
            saveError={saveError}
            onCancel={() => handleOpenChange(false)}
            onSave={onSave}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
