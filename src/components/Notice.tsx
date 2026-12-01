import { messageFor } from "@/lib/messages";

export function Notice({ code, ok }: { code?: string; ok?: boolean }) {
  const text = messageFor(code);
  if (!text) return null;
  return (
    <p className={ok ? "notice notice-ok" : "notice"} role={ok ? "status" : "alert"}>
      {text}
    </p>
  );
}
