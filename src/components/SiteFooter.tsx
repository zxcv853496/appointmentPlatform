import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import MuiLink from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

export async function SiteFooter() {
  const t = await getTranslations();
  return (
    <Box component="footer" sx={{ borderTop: 1, borderColor: "divider", py: 3, mt: 4 }}>
      <Container maxWidth="lg">
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}
        >
          <Typography variant="body2" color="text.secondary">
            © {new Date().getFullYear()} {t("brand.name")}
          </Typography>
          <Stack direction="row" spacing={2.5}>
            <MuiLink component={Link} href="/privacy" variant="body2" color="text.secondary">
              {t("legal.privacy")}
            </MuiLink>
            <MuiLink component={Link} href="/terms" variant="body2" color="text.secondary">
              {t("legal.terms")}
            </MuiLink>
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
