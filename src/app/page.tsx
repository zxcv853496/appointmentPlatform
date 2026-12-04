import AccessTimeIcon from "@mui/icons-material/AccessTime";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import EventBusyIcon from "@mui/icons-material/EventBusy";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ForumIcon from "@mui/icons-material/Forum";
import MarkEmailReadIcon from "@mui/icons-material/MarkEmailRead";
import PaymentsIcon from "@mui/icons-material/Payments";
import PersonOffIcon from "@mui/icons-material/PersonOff";
import SavingsIcon from "@mui/icons-material/Savings";
import TimerOffIcon from "@mui/icons-material/TimerOff";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { HeroBubbles } from "@/components/home/HeroBubbles";
import { PhoneMockup } from "@/components/home/PhoneMockup";
import { Typewriter } from "@/components/home/Typewriter";
import { JsonLd } from "@/components/JsonLd";
import { WaitlistForm } from "@/components/home/WaitlistForm";
import { Notice } from "@/components/Notice";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { siteUrl } from "@/lib/site-url";

const PAINS = [
  { key: "noShow", Icon: EventBusyIcon },
  { key: "dm", Icon: ForumIcon },
  { key: "deposit", Icon: PaymentsIcon },
] as const;

const STEPS = ["s1", "s2", "s3"] as const;

const FEATURES = [
  { key: "slots", Icon: AccessTimeIcon },
  { key: "noDouble", Icon: EventAvailableIcon },
  { key: "autoCancel", Icon: TimerOffIcon },
  { key: "noSignup", Icon: PersonOffIcon },
  { key: "email", Icon: MarkEmailReadIcon },
  { key: "noFee", Icon: SavingsIcon },
] as const;

const FAQ = ["q1", "q2", "q3", "q4"] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("home");
  const b = await getTranslations("brand");
  const title = `${b("name")}｜${b("tagline").replace(/[。.]$/, "")}`;
  const description = t("hero.subtitle");
  return {
    description,
    alternates: { canonical: "/" },
    // openGraph / twitter replace the layout's objects, so they carry every field.
    openGraph: { siteName: b("name"), title, description, url: "/", type: "website", locale: "zh_TW" },
    twitter: { card: "summary", title, description },
  };
}

/** schema.org data built only from the copy shown on this page. */
async function homeStructuredData() {
  const t = await getTranslations("home");
  const b = await getTranslations("brand");
  const locale = await getLocale();
  const site = siteUrl();
  const name = b("name");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${site}/#website`,
        url: `${site}/`,
        name,
        description: b("tagline"),
        inLanguage: locale,
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${site}/#app`,
        name,
        url: `${site}/`,
        description: t("hero.subtitle"),
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        inLanguage: locale,
        featureList: FEATURES.map(({ key }) => `${t(`features.${key}.title`)}：${t(`features.${key}.body`)}`),
        // No `offers`: plan prices stay unpublished during the beta (SPEC 2).
      },
      {
        "@type": "HowTo",
        name: t("steps.title"),
        step: STEPS.map((key, i) => ({
          "@type": "HowToStep",
          position: i + 1,
          name: t(`steps.${key}.title`),
          text: t(`steps.${key}.body`),
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQ.map((key) => ({
          "@type": "Question",
          name: t(`faq.${key}.q`),
          acceptedAnswer: { "@type": "Answer", text: t(`faq.${key}.a`) },
        })),
      },
    ],
  };
}

function Section({
  id,
  title,
  subtitle,
  tinted,
  children,
}: {
  id?: string;
  title: string;
  subtitle?: string;
  tinted?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Box component="section" id={id} sx={{ py: { xs: 7, md: 10 }, bgcolor: tinted ? "#f6eeea" : undefined }}>
      <Container maxWidth="lg">
        <Typography variant="h2" sx={{ textAlign: "center", mb: subtitle ? 1.5 : 5 }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography color="text.secondary" sx={{ textAlign: "center", mb: 5 }}>
            {subtitle}
          </Typography>
        )}
        {children}
      </Container>
    </Box>
  );
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const { error, notice } = await searchParams;
  const t = await getTranslations("home");

  const structuredData = await homeStructuredData();

  return (
    <>
      <JsonLd data={structuredData} />
      {/* Beta announcement, above the header so it is the first thing seen */}
      <Box
        role="note"
        sx={{
          bgcolor: "primary.main",
          color: "primary.contrastText",
          textAlign: "center",
          px: 2,
          py: 1.25,
          fontWeight: 700,
          fontSize: { xs: "0.9rem", sm: "1rem" },
          lineHeight: 1.5,
        }}
      >
        {t("banner")}
      </Box>
      <SiteHeader showAuth />
      <main>
        {/* Hero */}
        <Box
          data-hero
          sx={{
            position: "relative",
            overflow: "hidden",
            background: "linear-gradient(180deg, #fbf7f5 0%, #f8e9ef 100%)",
            py: { xs: 6, md: 10 },
          }}
        >
          <HeroBubbles />
          <Container maxWidth="lg" sx={{ position: "relative", zIndex: 1 }}>
            <Grid container spacing={6} sx={{ alignItems: "center" }}>
              <Grid size={{ xs: 12, md: 7 }}>
                <Chip label={t("hero.eyebrow")} color="primary" variant="outlined" sx={{ mb: 2, bgcolor: "#fff" }} />
                <Typography variant="h1" sx={{ whiteSpace: "pre-line", fontSize: { xs: "2rem", md: "3rem" } }}>
                  {t("hero.title")}
                </Typography>
                <Typography color="text.secondary" sx={{ mt: 2.5, fontSize: "1.1rem", maxWidth: 560 }}>
                  <Typewriter text={t("hero.subtitle")} />
                </Typography>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 4 }}>
                  <Button component={Link} href="/signup" variant="contained" size="large">
                    {t("hero.ctaPrimary")}
                  </Button>
                  <Button component="a" href="#waitlist" variant="outlined" size="large" sx={{ bgcolor: "#fff" }}>
                    {t("hero.ctaSecondary")}
                  </Button>
                </Stack>
              </Grid>
              <Grid size={{ xs: 12, md: 5 }}>
                <PhoneMockup />
              </Grid>
            </Grid>
          </Container>
        </Box>

        {/* Pain points */}
        <Section title={t("pains.title")}>
          <Grid container spacing={3}>
            {PAINS.map(({ key, Icon }) => (
              <Grid key={key} size={{ xs: 12, md: 4 }}>
                <Card sx={{ height: "100%" }}>
                  <CardContent sx={{ p: 3 }}>
                    <Icon color="primary" sx={{ fontSize: 36, mb: 1.5 }} />
                    <Typography variant="h4" sx={{ mb: 1 }}>
                      {t(`pains.${key}.title`)}
                    </Typography>
                    <Typography color="text.secondary">{t(`pains.${key}.body`)}</Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Section>

        {/* Steps */}
        <Section title={t("steps.title")} tinted>
          <Grid container spacing={3}>
            {STEPS.map((key, i) => (
              <Grid key={key} size={{ xs: 12, md: 4 }}>
                <Stack spacing={1.5} sx={{ alignItems: { xs: "flex-start", md: "center" }, textAlign: { md: "center" } }}>
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: "50%",
                      bgcolor: "primary.main",
                      color: "primary.contrastText",
                      display: "grid",
                      placeItems: "center",
                      fontWeight: 800,
                      fontSize: "1.2rem",
                    }}
                  >
                    {i + 1}
                  </Box>
                  <Typography variant="h4">{t(`steps.${key}.title`)}</Typography>
                  <Typography color="text.secondary">{t(`steps.${key}.body`)}</Typography>
                </Stack>
              </Grid>
            ))}
          </Grid>
        </Section>

        {/* Features */}
        <Section title={t("features.title")}>
          <Grid container spacing={3}>
            {FEATURES.map(({ key, Icon }) => (
              <Grid key={key} size={{ xs: 12, sm: 6, md: 4 }}>
                <Stack direction="row" spacing={2}>
                  <Box
                    sx={{
                      flexShrink: 0,
                      width: 44,
                      height: 44,
                      borderRadius: 2,
                      bgcolor: "#fdf1f5",
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    <Icon color="primary" />
                  </Box>
                  <Box>
                    <Typography variant="h5" sx={{ mb: 0.5 }}>
                      {t(`features.${key}.title`)}
                    </Typography>
                    <Typography color="text.secondary" variant="body2">
                      {t(`features.${key}.body`)}
                    </Typography>
                  </Box>
                </Stack>
              </Grid>
            ))}
          </Grid>
        </Section>

        {/* Pricing: prices stay unpublished during the beta */}
        <Section id="pricing" title={t("pricing.title")} tinted>
          <Card sx={{ maxWidth: 640, mx: "auto", textAlign: "center" }}>
            <CardContent sx={{ p: { xs: 3, md: 4 } }}>
              <Typography color="text.secondary" sx={{ fontSize: "1.05rem" }}>
                {t("pricing.body")}
              </Typography>
              <Button component="a" href="#waitlist" variant="contained" size="large" sx={{ mt: 3 }}>
                {t("pricing.cta")}
              </Button>
            </CardContent>
          </Card>
        </Section>

        {/* FAQ */}
        <Section title={t("faq.title")}>
          <Box sx={{ maxWidth: 760, mx: "auto" }}>
            {FAQ.map((key) => (
              <Accordion key={key} disableGutters variant="outlined" sx={{ "&:not(:last-of-type)": { borderBottom: 0 } }}>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography sx={{ fontWeight: 600 }}>{t(`faq.${key}.q`)}</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Typography color="text.secondary">{t(`faq.${key}.a`)}</Typography>
                </AccordionDetails>
              </Accordion>
            ))}
          </Box>
        </Section>

        {/* Waitlist */}
        <Section id="waitlist" title={t("waitlist.title")} subtitle={t("waitlist.subtitle")} tinted>
          <Card sx={{ maxWidth: 520, mx: "auto" }}>
            <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
              <Notice code={error} />
              <Notice code={notice} ok />
              <WaitlistForm />
            </CardContent>
          </Card>
        </Section>

        {/* Final CTA */}
        <Box component="section" sx={{ py: { xs: 7, md: 10 }, textAlign: "center" }}>
          <Container maxWidth="sm">
            <Typography variant="h2">{t("cta.title")}</Typography>
            <Typography color="text.secondary" sx={{ mt: 1.5, mb: 4 }}>
              {t("cta.body")}
            </Typography>
            <Button component={Link} href="/signup" variant="contained" size="large">
              {t("cta.button")}
            </Button>
          </Container>
        </Box>
      </main>
      <SiteFooter />
    </>
  );
}
