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
    <AppBar position="sticky" sx={{ bgcolor: "background.default", borderBottom: 1, borderColor: "divider" }}>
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
          <LocaleSwitcher />
          {showAuth &&
            (loggedIn ? (
              <Button component={Link} href="/dashboard" variant="contained">
                {t("common.goDashboard")}
              </Button>
            ) : (
              <>
                <Button component={Link} href="/login" sx={{ display: { xs: "none", sm: "inline-flex" } }}>
                  {t("common.login")}
                </Button>
                <Button component={Link} href="/signup" variant="contained">
                  {t("common.signup")}
                </Button>
              </>
            ))}
        </Toolbar>
      </Container>
    </AppBar>
  );
}
