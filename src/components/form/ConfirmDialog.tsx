"use client";

import Button, { type ButtonProps } from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";

/** What the confirmation says. Plain strings so server components can pass it. */
export type ConfirmCopy = {
  title: string;
  body: string;
  /** Label of the button that goes ahead. */
  confirmLabel: string;
  /** Red confirm button for things that can't be undone. Default true. */
  danger?: boolean;
};

/** "Are you sure?" dialog. The keep button is the safe default. */
export function ConfirmDialog({
  open,
  copy,
  busy = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  copy: ConfirmCopy;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("confirm");
  const danger = copy.danger ?? true;
  return (
    <Dialog open={open} onClose={() => !busy && onClose()} maxWidth="xs" fullWidth>
      <DialogTitle>{copy.title}</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ whiteSpace: "pre-line" }}>{copy.body}</DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button color="inherit" disabled={busy} onClick={onClose} autoFocus>
          {t("keep")}
        </Button>
        <Button
          color={danger ? "error" : "primary"}
          variant="contained"
          disabled={busy}
          startIcon={busy ? <CircularProgress size={16} color="inherit" /> : undefined}
          onClick={onConfirm}
        >
          {copy.confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/**
 * Submit button for a server-action form that asks first.
 * Place it inside the <form>; the form is submitted only after confirming.
 */
export function ConfirmSubmitButton({
  confirm,
  children,
  disabled,
  ...props
}: Omit<ButtonProps, "type" | "onClick"> & { confirm: ConfirmCopy }) {
  const { pending } = useFormStatus();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);

  return (
    <>
      <Button
        {...props}
        ref={ref}
        type="button"
        disabled={disabled || pending}
        aria-busy={pending}
        startIcon={pending ? <CircularProgress size={18} color="inherit" /> : props.startIcon}
        onClick={() => setOpen(true)}
      >
        {children}
      </Button>
      <ConfirmDialog
        open={open}
        copy={confirm}
        onClose={() => setOpen(false)}
        onConfirm={() => {
          setOpen(false);
          ref.current?.form?.requestSubmit();
        }}
      />
    </>
  );
}
