import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import { getLocale, getTranslations } from "next-intl/server";
import { LEGAL } from "@/content/legal";
import type { AppLocale } from "@/i18n/config";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

export async function LegalPage({ doc }: { doc: "privacy" | "terms" }) {
  const locale = (await getLocale()) as AppLocale;
  const t = await getTranslations("legal");
  const content = LEGAL[locale][doc];

  return (
    <>
      <SiteHeader />
      <Container component="main" maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
        <Typography variant="h1" sx={{ fontSize: { xs: "1.8rem", md: "2.2rem" } }}>
          {content.title}
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5, mb: 3 }}>
          {content.updated}
        </Typography>
        <Alert severity="warning" sx={{ mb: 3 }}>
          {t("draftNotice")}
        </Alert>
        <Card>
          <CardContent sx={{ p: { xs: 2.5, md: 4 } }}>
            <Typography sx={{ mb: 3 }}>{content.intro}</Typography>
            {content.sections.map((section, i) => (
              <Box key={section.heading} component="section" sx={{ mb: i === content.sections.length - 1 ? 0 : 3 }}>
                <Typography variant="h4" component="h2" sx={{ mb: 1 }}>
                  {i + 1}. {section.heading}
                </Typography>
                <Box component="ul" sx={{ m: 0, pl: 3, "& li": { mb: 0.75, lineHeight: 1.75 } }}>
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </Box>
              </Box>
            ))}
          </CardContent>
        </Card>
      </Container>
      <SiteFooter />
    </>
  );
}
