"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { toNoticeCode } from "@/lib/messages";
import { useToast } from "./ToastProvider";

/**
 * Turns the ?error= / ?notice= code that server actions redirect with into a toast,
 * then drops it from the URL so a reload doesn't show it again.
 */
export function UrlToast() {
  const params = useSearchParams();
  const t = useTranslations("notices");
  const toast = useToast();
  const error = params.get("error");
  const notice = params.get("notice");

  useEffect(() => {
    const code = toNoticeCode(error ?? notice);
    if (!code) return;
    if (error) toast.error(t(code));
    else toast.success(t(code));

    const url = new URL(window.location.href);
    url.searchParams.delete("error");
    url.searchParams.delete("notice");
    // Only the address bar changes; the page is not fetched again.
    window.history.replaceState(null, "", url);
  }, [error, notice, t, toast]);

  return null;
}
