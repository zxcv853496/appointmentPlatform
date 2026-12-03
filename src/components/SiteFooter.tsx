import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import MuiLink from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

// Same deep plum as the dashboard side bar, so the footer reads as its own band.
const FOOTER_BG = "#2a1820";
const MUTED = "rgba(255, 255, 255, 0.7)";

export async function SiteFooter() {
  const t = await getTranslations();
  const linkSx = { color: MUTED, textDecorationColor: "rgba(255, 255, 255, 0.4)", "&:hover": { color: "#fff" } };
  return (
    <>
      {/* Grows to push the footer to the bottom of short pages; parent must be a flex column. */}
      <Box aria-hidden sx={{ flex: "1 0 32px" }} />
      <Box component="footer" sx={{ bgcolor: FOOTER_BG, color: "#fff", py: 4 }}>
        <Container maxWidth="lg">
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}
          >
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <EventAvailableIcon sx={{ color: "#e0799b" }} fontSize="small" />
              <Typography variant="body2" sx={{ color: MUTED }}>
                © {new Date().getFullYear()} {t("brand.name")}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={2.5}>
              <MuiLink component={Link} href="/privacy" variant="body2" sx={linkSx}>
                {t("legal.privacy")}
              </MuiLink>
              <MuiLink component={Link} href="/terms" variant="body2" sx={linkSx}>
                {t("legal.terms")}
              </MuiLink>
            </Stack>
          </Stack>
        </Container>
      </Box>
    </>
  );
}
