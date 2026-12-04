"use client";

import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import DownloadIcon from "@mui/icons-material/Download";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import ShareIcon from "@mui/icons-material/Share";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useTranslations } from "next-intl";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { SectionTitle } from "@/components/PageTitle";
import { useToast } from "@/components/toast/ToastProvider";

export const SHARED_KEY = "yuehao:shared-link";
export const SHARED_EVENT = "yuehao:shared-link";

/** Remembers (in this browser only) that the link was copied or downloaded, for the checklist. */
export function markShared() {
  try {
    localStorage.setItem(SHARED_KEY, "1");
  } catch {
    // Private mode etc.: the checklist just keeps showing the step.
  }
  window.dispatchEvent(new Event(SHARED_EVENT));
}

export function ShareLinkCard({ url }: { url: string }) {
  const t = useTranslations("overview.share");
  const common = useTranslations("common");
  const toast = useToast();
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    QRCode.toDataURL(url, { margin: 1, width: 480, color: { dark: "#2b2321", light: "#ffffff" } })
      .then(setQr)
      .catch(() => setQr(null));
  }, [url]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
      toast.success(common("copied"));
      markShared();
    } catch {
      // Clipboard blocked: the URL is visible to copy by hand.
      toast.error(common("copyFailed"));
    }
  };

  return (
    <Card sx={{ height: "100%" }}>
      <CardContent sx={{ p: { xs: 2, md: 3 } }}>
        <SectionTitle icon={<ShareIcon />} subtitle={t("subtitle")}>
          {t("title")}
        </SectionTitle>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2.5} sx={{ alignItems: { sm: "center" } }}>
          <Box
            sx={{
              width: 132,
              height: 132,
              flexShrink: 0,
              p: 1,
              borderRadius: 2,
              border: 1,
              borderColor: "divider",
              bgcolor: "#fff",
              alignSelf: { xs: "center", sm: "auto" },
            }}
          >
            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt={t("qrAlt")} width={114} height={114} style={{ display: "block" }} />
            ) : (
              <Skeleton variant="rectangular" width={114} height={114} />
            )}
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box
              sx={{
                px: 1.5,
                py: 1,
                borderRadius: 2,
                border: 1,
                borderColor: "divider",
                bgcolor: "background.default",
                fontWeight: 700,
                wordBreak: "break-all",
              }}
            >
              {url}
            </Box>
            <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap", mt: 1.5 }}>
              <Button variant="contained" size="small" startIcon={<ContentCopyIcon />} onClick={copy}>
                {copied ? t("copied") : t("copy")}
              </Button>
              <Button
                variant="outlined"
                color="primary"
                size="small"
                startIcon={<DownloadIcon />}
                component="a"
                href={qr ?? undefined}
                download="yuehao-qr.png"
                disabled={!qr}
                onClick={markShared}
              >
                {t("download")}
              </Button>
              <Button size="small" startIcon={<OpenInNewIcon />} component="a" href={url} target="_blank">
                {t("open")}
              </Button>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
              {t("hint")}
            </Typography>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}
