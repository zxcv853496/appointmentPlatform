import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { LocaleSwitcher } from "./LocaleSwitcher";

/** Header for the landing, auth and public booking pages. */
export async function SiteHeader({ showAuth = false }: { showAuth?: boolean }) {
  const t = await getTranslations();
  let loggedIn = false;
  if (showAuth) {
    const { data } = await (await createClient()).auth.getClaims();
    loggedIn = !!data?.claims;
  }
  return (
    <AppBar
      position="sticky"
      sx={{
        // White bar with a rose accent line and soft shadow, so it stands apart from the cream page.
        bgcolor: "#fff",
        borderTop: "3px solid",
        borderTopColor: "primary.main",
        borderBottom: 1,
        borderBottomColor: "divider",
        boxShadow: "0 2px 12px rgba(61, 34, 48, 0.06)",
      }}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: 1.5 }}>
          <Box
            component={Link}
            href="/"
            sx={{ display: "flex", alignItems: "center", gap: 1, color: "text.primary", textDecoration: "none" }}
          >
            <EventAvailableIcon color="primary" />
            <Typography sx={{ fontWeight: 800 }}>{t("brand.name")}</Typography>
          </Box>
          <Box sx={{ flex: 1 }} />
          <LocaleSwitcher compact />
          {showAuth &&
            (loggedIn ? (
              <Button component={Link} href="/dashboard" variant="contained" sx={{ whiteSpace: "nowrap" }}>
                {t("common.goDashboard")}
              </Button>
            ) : (
              <>
                <Button component={Link} href="/login" sx={{ minWidth: 0, whiteSpace: "nowrap" }}>
                  {t("common.login")}
                </Button>
                <Button component={Link} href="/signup" variant="contained" sx={{ whiteSpace: "nowrap" }}>
                  {t("common.signup")}
                </Button>
              </>
            ))}
        </Toolbar>
      </Container>
    </AppBar>
  );
}
