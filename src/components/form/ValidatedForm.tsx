"use client";

import Box, { type BoxProps } from "@mui/material/Box";
import TextField, { type TextFieldProps } from "@mui/material/TextField";
import { useTranslations } from "next-intl";
import { createContext, useContext, useRef, useState } from "react";
import { nativeError, runChecks, type CheckName, type FieldErrors } from "@/lib/validation";
import { ConfirmDialog, type ConfirmCopy } from "./ConfirmDialog";

const ErrorsContext = createContext<Record<string, string>>({});

/** Error text for one field of the surrounding ValidatedForm. */
export function useFieldError(name: string): string | undefined {
  return useContext(ErrorsContext)[name];
}

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const isField = (el: Element): el is Field =>
  el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement;

/**
 * Form that validates before calling its server action:
 * fields are checked on blur and again on submit, errors show under each field,
 * and the first invalid field gets focus.
 */
export function ValidatedForm({
  action,
  checks = [],
  initialErrors = {},
  confirmChange,
  children,
  ...boxProps
}: Omit<BoxProps<"form">, "action" | "onSubmit" | "component"> & {
  action: (formData: FormData) => void | Promise<void>;
  /** Cross-field rules from lib/validation CHECKS. */
  checks?: CheckName[];
  /** Field errors from the server, e.g. { slug: "slug_taken" } as message keys. */
  initialErrors?: FieldErrors;
  /** Ask before submitting when this field differs from its initial value (e.g. the booking URL). */
  confirmChange?: { field: string; initial: string; copy: ConfirmCopy };
}) {
  const t = useTranslations("validation");
  const formRef = useRef<HTMLFormElement>(null);
  const touched = useRef(new Set<string>(Object.keys(initialErrors)));
  const translate = (errors: FieldErrors) =>
    Object.fromEntries(Object.entries(errors).map(([name, e]) => [name, t(e.key, e.values)]));
  const [errors, setErrors] = useState<Record<string, string>>(() => translate(initialErrors));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const confirmed = useRef(false);

  const collect = (form: HTMLFormElement): FieldErrors => {
    const result: FieldErrors = {};
    for (const el of Array.from(form.elements)) {
      if (!isField(el) || !el.name || !el.willValidate) continue;
      const error = nativeError(el);
      if (error && !result[el.name]) result[el.name] = error;
    }
    const cross = runChecks(new FormData(form), checks);
    for (const [name, error] of Object.entries(cross)) result[name] ??= error;
    return result;
  };

  // Re-validate, showing errors only for fields the user has already left.
  const refresh = () => {
    if (!formRef.current) return;
    const all = collect(formRef.current);
    const visible = Object.fromEntries(Object.entries(all).filter(([name]) => touched.current.has(name)));
    setErrors(translate(visible));
  };

  return (
    <ErrorsContext.Provider value={errors}>
      <Box
        {...boxProps}
        component="form"
        ref={formRef}
        noValidate
        action={action}
        onBlur={(e: React.FocusEvent<HTMLFormElement>) => {
          if (isField(e.target) && e.target.name) {
            touched.current.add(e.target.name);
            refresh();
          }
        }}
        onChange={(e: React.FormEvent<HTMLFormElement>) => {
          const target = e.target as Element;
          if (isField(target) && target.name) {
            // Selects and checkboxes don't blur reliably; treat a change as touched.
            if (target instanceof HTMLSelectElement || target.type === "checkbox" || target.type === "hidden") {
              touched.current.add(target.name);
            }
            if (errors[target.name] || touched.current.has(target.name)) refresh();
          }
        }}
        onSubmit={(e: React.FormEvent<HTMLFormElement>) => {
          const all = collect(e.currentTarget);
          const names = Object.keys(all);
          names.forEach((name) => touched.current.add(name));
          setErrors(translate(all));
          if (names.length > 0) {
            e.preventDefault();
            const first = e.currentTarget.querySelector<HTMLElement>(`[name="${CSS.escape(names[0])}"]`);
            // MUI selects keep a visually hidden input; focus its visible button instead.
            const focusTarget =
              first?.getAttribute("aria-hidden") === "true"
                ? first.parentElement?.querySelector<HTMLElement>("[role='combobox']")
                : first;
            focusTarget?.focus();
            return;
          }
          if (confirmChange && !confirmed.current) {
            const value = String(new FormData(e.currentTarget).get(confirmChange.field) ?? "").trim().toLowerCase();
            if (value !== confirmChange.initial) {
              e.preventDefault();
              setConfirmOpen(true);
              return;
            }
          }
          confirmed.current = false;
        }}
      >
        {children}
      </Box>
      {confirmChange && (
        <ConfirmDialog
          open={confirmOpen}
          copy={confirmChange.copy}
          onClose={() => setConfirmOpen(false)}
          onConfirm={() => {
            setConfirmOpen(false);
            confirmed.current = true;
            formRef.current?.requestSubmit();
          }}
        />
      )}
    </ErrorsContext.Provider>
  );
}

/** TextField wired to the surrounding ValidatedForm's errors. */
export function FormTextField({
  name,
  patternMessage,
  helperText,
  slotProps,
  ...props
}: TextFieldProps & { name: string; patternMessage?: string }) {
  const error = useFieldError(name);
  const htmlInput = { ...(slotProps?.htmlInput as object), "data-pattern-message": patternMessage };
  return (
    <TextField
      {...props}
      name={name}
      error={!!error}
      helperText={error ?? helperText}
      slotProps={{ ...slotProps, htmlInput }}
    />
  );
}
