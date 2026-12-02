import SearchOffIcon from "@mui/icons-material/SearchOff";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default async function NotFound() {
  const t = await getTranslations("errors");
  return (
    <>
      <SiteHeader />
      <Container component="main" maxWidth="sm" sx={{ py: { xs: 8, md: 12 }, textAlign: "center" }}>
        <Box sx={{ color: "primary.light", "& svg": { fontSize: 64 } }}>
          <SearchOffIcon />
        </Box>
        <Typography variant="h2" component="h1" sx={{ mt: 2 }}>
          {t("notFoundTitle")}
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1, mb: 4 }}>
          {t("notFoundBody")}
        </Typography>
        <Button component={Link} href="/" variant="contained" size="large">
          {t("backHome")}
        </Button>
      </Container>
      <SiteFooter />
    </>
  );
}
