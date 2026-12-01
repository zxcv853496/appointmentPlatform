import Alert from "@mui/material/Alert";
import { getTranslations } from "next-intl/server";
import { toNoticeCode } from "@/lib/messages";

/** Shows the ?error= / ?notice= code from the URL as an Alert. */
export async function Notice({ code, ok }: { code?: string; ok?: boolean }) {
  const key = toNoticeCode(code);
  if (!key) return null;
  const t = await getTranslations("notices");
  return (
    <Alert severity={ok ? "success" : "error"} sx={{ mb: 2 }}>
      {t(key)}
    </Alert>
  );
}
