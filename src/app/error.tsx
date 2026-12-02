"use client";

import ReportProblemIcon from "@mui/icons-material/ReportProblem";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect } from "react";

// Shown when a page throws. Details stay in the server / browser logs.
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("errors");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Container component="main" maxWidth="sm" sx={{ py: { xs: 8, md: 12 }, textAlign: "center" }}>
      <Box sx={{ color: "warning.main", "& svg": { fontSize: 64 } }}>
        <ReportProblemIcon />
      </Box>
      <Typography variant="h2" component="h1" sx={{ mt: 2 }}>
        {t("errorTitle")}
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 1, mb: 4 }}>
        {t("errorBody")}
      </Typography>
      <Stack direction="row" spacing={1.5} sx={{ justifyContent: "center" }}>
        <Button variant="contained" onClick={reset}>
          {t("retry")}
        </Button>
        <Button component={Link} href="/" variant="outlined" color="primary">
          {t("backHome")}
        </Button>
      </Stack>
      {error.digest && (
        <Typography variant="caption" color="text.disabled" sx={{ display: "block", mt: 3 }}>
          {t("reference", { id: error.digest })}
        </Typography>
      )}
    </Container>
  );
}
