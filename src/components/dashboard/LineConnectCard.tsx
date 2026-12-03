"use client";

import LinkIcon from "@mui/icons-material/Link";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import RefreshIcon from "@mui/icons-material/Refresh";
import SendIcon from "@mui/icons-material/Send";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import {
  createLineCode,
  linkLineFromLogin,
  sendLineTest,
  unlinkLine,
} from "@/app/dashboard/settings/line-actions";
import { CopyButton } from "@/components/CopyButton";
import { ConfirmDialog } from "@/components/form/ConfirmDialog";
import { SectionTitle } from "@/components/PageTitle";
import { formatTime } from "@/lib/time";

const LINE_GREEN = "#06C755";

function StepNumber({ n }: { n: number }) {
  return (
    <Box
      sx={{
        width: 26,
        height: 26,
        flexShrink: 0,
        borderRadius: "50%",
        display: "grid",
        placeItems: "center",
        fontWeight: 700,
        fontSize: "0.85rem",
        bgcolor: "#e8f8ef",
        color: "#05a648",
        border: 1,
        borderColor: "#bfe9d0",
      }}
    >
      {n}
    </Box>
  );
}

export function LineConnectCard({
  configured,
  linked,
  autoLinked = false,
  hasLineLogin = false,
  addFriendUrl,
}: {
  configured: boolean;
  linked: boolean;
  /** Linked from the provider's LINE sign-in rather than a link code. */
  autoLinked?: boolean;
  /** The provider signs in with LINE, so they can link with one button instead of a code. */
  hasLineLogin?: boolean;
  addFriendUrl: string | null;
}) {
  const t = useTranslations("settings.line");
  const router = useRouter();
  const [code, setCode] = useState<{ code: string; expiresAt: string } | null>(
    null,
  );
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [busy, startBusy] = useTransition();
  const [confirmUnlink, setConfirmUnlink] = useState(false);
  const [useCode, setUseCode] = useState(false);

  const run = (fn: () => Promise<void>) => startBusy(fn);

  return (
    <Card>
      <CardContent sx={{ p: { xs: 2, md: 3 } }}>
        <SectionTitle
          icon={<NotificationsActiveIcon />}
          subtitle={t("subtitle")}
        >
          {t("title")}
        </SectionTitle>

        {!configured ? (
          <Alert severity="info">{t("notConfigured")}</Alert>
        ) : linked ? (
          <Stack spacing={2}>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <CheckCircleIcon sx={{ color: LINE_GREEN }} />
              <Typography sx={{ fontWeight: 700 }}>{t("linked")}</Typography>
            </Stack>
            <Typography variant="body2" color="text.secondary">
              {autoLinked ? t("autoLinkedHelp") : t("linkedHelp")}
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              <Button
                variant="outlined"
                color="success"
                startIcon={
                  busy ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <SendIcon />
                  )
                }
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const r = await sendLineTest();
                    setToast({
                      ok: r.ok,
                      text: r.ok ? t("testSent") : t("testFailed"),
                    });
                  })
                }
              >
                {t("sendTest")}
              </Button>
              <Button
                color="error"
                disabled={busy}
                onClick={() => setConfirmUnlink(true)}
              >
                {t("unlink")}
              </Button>
              <ConfirmDialog
                open={confirmUnlink}
                busy={busy}
                copy={{
                  title: t("unlinkConfirm.title"),
                  body: t("unlinkConfirm.body"),
                  confirmLabel: t("unlink"),
                }}
                onClose={() => setConfirmUnlink(false)}
                onConfirm={() =>
                  run(async () => {
                    await unlinkLine();
                    setConfirmUnlink(false);
                    setCode(null);
                    router.refresh();
                  })
                }
              />
            </Stack>
          </Stack>
        ) : (
          <Stack spacing={2.5}>
            {hasLineLogin && !useCode && (
              <Typography variant="body2" color="text.secondary">
                {t("loginIntro")}
              </Typography>
            )}
            <Stack
              direction="row"
              spacing={1.5}
              sx={{ alignItems: "flex-start" }}
            >
              <StepNumber n={1} />
              <Box sx={{ flex: 1 }}>
                <Typography sx={{ fontWeight: 700 }}>{t("step1")}</Typography>
                {addFriendUrl && (
                  <Button
                    component="a"
                    href={addFriendUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="contained"
                    sx={{
                      mt: 1,
                      bgcolor: LINE_GREEN,
                      "&:hover": { bgcolor: "#05b34c" },
                    }}
                  >
                    {t("addFriend")}
                  </Button>
                )}
              </Box>
            </Stack>

            {hasLineLogin && !useCode ? (
              <Stack
                direction="row"
                spacing={1.5}
                sx={{ alignItems: "flex-start" }}
              >
                <StepNumber n={2} />
                <Box sx={{ flex: 1 }}>
                  <Typography sx={{ fontWeight: 700 }}>
                    {t("loginStep2")}
                  </Typography>
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1}
                    sx={{ mt: 1, alignItems: { sm: "center" } }}
                  >
                    <Button
                      variant="contained"
                      color="primary"
                      disabled={busy}
                      startIcon={
                        busy ? (
                          <CircularProgress size={16} color="inherit" />
                        ) : (
                          <LinkIcon />
                        )
                      }
                      onClick={() =>
                        run(async () => {
                          const r = await linkLineFromLogin();
                          if (r === "linked") {
                            setToast({ ok: true, text: t("linkDone") });
                            router.refresh();
                          } else if (r === "not_friend")
                            setToast({ ok: false, text: t("linkNotFriend") });
                          else if (r === "taken")
                            setToast({ ok: false, text: t("linkTaken") });
                          else setToast({ ok: false, text: t("linkFailed") });
                        })
                      }
                    >
                      {t("linkNow")}
                    </Button>
                    <Button
                      size="small"
                      disabled={busy}
                      onClick={() => setUseCode(true)}
                    >
                      {t("useCode")}
                    </Button>
                  </Stack>
                </Box>
              </Stack>
            ) : (
              <>
                <Stack
                  direction="row"
                  spacing={1.5}
                  sx={{ alignItems: "flex-start" }}
                >
                  <StepNumber n={2} />
                  <Box sx={{ flex: 1 }}>
                    <Typography sx={{ fontWeight: 700 }}>
                      {t("step2")}
                    </Typography>
                    {code ? (
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ alignItems: "center", mt: 1 }}
                      >
                        <Chip
                          label={`${code.code.slice(0, 4)}-${code.code.slice(4)}`}
                          sx={{
                            fontSize: "1.2rem",
                            fontWeight: 800,
                            letterSpacing: "0.12em",
                            height: 40,
                            px: 1,
                          }}
                        />
                        <CopyButton value={code.code} />
                        <Typography variant="caption" color="text.secondary">
                          {t("expires", { time: formatTime(code.expiresAt) })}
                        </Typography>
                      </Stack>
                    ) : (
                      <Button
                        variant="outlined"
                        color="primary"
                        disabled={busy}
                        sx={{ mt: 1 }}
                        startIcon={
                          busy ? (
                            <CircularProgress size={16} color="inherit" />
                          ) : undefined
                        }
                        onClick={() =>
                          run(async () => {
                            const r = await createLineCode();
                            if (r.ok)
                              setCode({ code: r.code, expiresAt: r.expiresAt });
                            else setToast({ ok: false, text: t("codeFailed") });
                          })
                        }
                      >
                        {t("createCode")}
                      </Button>
                    )}
                  </Box>
                </Stack>

                <Stack
                  direction="row"
                  spacing={1.5}
                  sx={{ alignItems: "flex-start" }}
                >
                  <StepNumber n={3} />
                  <Box sx={{ flex: 1 }}>
                    <Typography sx={{ fontWeight: 700 }}>
                      {t("step3")}
                    </Typography>
                    <Button
                      startIcon={<RefreshIcon />}
                      sx={{ mt: 0.5 }}
                      onClick={() => router.refresh()}
                    >
                      {t("checkAgain")}
                    </Button>
                  </Box>
                </Stack>
              </>
            )}
          </Stack>
        )}
      </CardContent>

      <Snackbar
        open={!!toast}
        autoHideDuration={3000}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        sx={{ bottom: { xs: 88, md: 24 } }}
      >
        <Alert
          severity={toast?.ok ? "success" : "error"}
          variant="filled"
          onClose={() => setToast(null)}
        >
          {toast?.text}
        </Alert>
      </Snackbar>
    </Card>
  );
}
