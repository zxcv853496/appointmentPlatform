"use client";

import Alert from "@mui/material/Alert";
import Snackbar from "@mui/material/Snackbar";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useState } from "react";

type Severity = "success" | "error";
type Toast = { key: number; severity: Severity; message: string };
type Show = (severity: Severity, message: string) => void;

const ToastContext = createContext<Show>(() => {});

/** One toast for the whole site: green for success, red for failure. A new toast replaces the current one. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const pathname = usePathname();
  const show = useCallback<Show>((severity, message) => setToast({ key: Date.now(), severity, message }), []);
  const close = () => setToast(null);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <Snackbar
        key={toast?.key}
        open={!!toast}
        autoHideDuration={toast?.severity === "error" ? 6000 : 3500}
        onClose={(_, reason) => reason !== "clickaway" && close()}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        // Above the dashboard's bottom navigation on phones.
        sx={{ bottom: { xs: pathname.startsWith("/dashboard") ? 88 : 16, md: 24 } }}
      >
        <Alert severity={toast?.severity ?? "success"} variant="filled" onClose={close} sx={{ width: "100%" }}>
          {toast?.message}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  );
}

/** toast.success("已儲存") / toast.error("發生錯誤") */
export function useToast() {
  const show = useContext(ToastContext);
  return useMemo(
    () => ({
      success: (message: string) => show("success", message),
      error: (message: string) => show("error", message),
    }),
    [show],
  );
}
