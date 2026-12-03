import AccessTimeIcon from "@mui/icons-material/AccessTime";
import CheckIcon from "@mui/icons-material/Check";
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
import { PhoneMockup } from "@/components/home/PhoneMockup";
import { JsonLd } from "@/components/JsonLd";
import { WaitlistForm } from "@/components/home/WaitlistForm";
import { Notice } from "@/components/Notice";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { siteUrl } from "@/lib/site-url";
import { PLAN_LIMIT, PLAN_PRICE, PLANS } from "@/lib/types";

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

const FAQ = ["q1", "q2", "q3", "q4", "q5"] as const;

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
        offers: PLANS.map((plan) => {
          const limit = PLAN_LIMIT[plan];
          return {
            "@type": "Offer",
            name: t(`pricing.${plan}`),
            price: PLAN_PRICE[plan],
            priceCurrency: "TWD",
            description: limit === null ? t("pricing.unlimitedQuota") : t("pricing.quota", { count: limit }),
          };
        }),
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
  const c = await getTranslations("common");

  const structuredData = await homeStructuredData();

  return (
    <>
      <JsonLd data={structuredData} />
      <SiteHeader showAuth />
      <main>
        {/* Hero */}
        <Box data-hero sx={{ background: "linear-gradient(180deg, #fbf7f5 0%, #f8e9ef 100%)", py: { xs: 6, md: 10 } }}>
          <Container maxWidth="lg">
            <Grid container spacing={6} sx={{ alignItems: "center" }}>
              <Grid size={{ xs: 12, md: 7 }}>
                <Chip label={t("hero.eyebrow")} color="primary" variant="outlined" sx={{ mb: 2, bgcolor: "#fff" }} />
                <Typography variant="h1" sx={{ whiteSpace: "pre-line", fontSize: { xs: "2rem", md: "3rem" } }}>
                  {t("hero.title")}
                </Typography>
                <Typography color="text.secondary" sx={{ mt: 2.5, fontSize: "1.1rem", maxWidth: 560 }}>
                  {t("hero.subtitle")}
                </Typography>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 4 }}>
                  <Button component={Link} href="/signup" variant="contained" size="large">
                    {t("hero.ctaPrimary")}
                  </Button>
                  <Button component="a" href="#waitlist" variant="outlined" size="large" sx={{ bgcolor: "#fff" }}>
                    {t("hero.ctaSecondary")}
                  </Button>
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                  {t("hero.note")}
                </Typography>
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

        {/* Pricing */}
        <Section id="pricing" title={t("pricing.title")} subtitle={t("pricing.subtitle")} tinted>
          <Grid container spacing={2.5}>
            {PLANS.map((plan) => {
              const popular = plan === "standard";
              const limit = PLAN_LIMIT[plan];
              const perks = [
                t("pricing.allFeatures"),
                limit === null ? t("pricing.unlimitedQuota") : t("pricing.quota", { count: limit }),
                plan === "free" ? t("pricing.branding") : t("pricing.noBranding"),
                ...(plan === "unlimited" ? [t("pricing.csv")] : []),
              ];
              return (
                <Grid key={plan} size={{ xs: 12, sm: 6, md: 3 }}>
                  <Card
                    sx={{
                      height: "100%",
                      position: "relative",
                      borderColor: popular ? "primary.main" : undefined,
                      borderWidth: popular ? 2 : 1,
                    }}
                  >
                    <CardContent sx={{ p: 3 }}>
                      {popular && (
                        <Chip
                          label={t("pricing.popular")}
                          color="primary"
                          size="small"
                          sx={{ position: "absolute", top: 16, right: 16 }}
                        />
                      )}
                      <Typography variant="h4">{t(`pricing.${plan}`)}</Typography>
                      <Typography sx={{ mt: 1.5, mb: 2 }}>
                        <Box component="span" sx={{ fontSize: "2rem", fontWeight: 800 }}>
                          {c("price", { amount: PLAN_PRICE[plan] })}
                        </Box>{" "}
                        <Box component="span" sx={{ color: "text.secondary" }}>
                          {t("pricing.perMonth")}
                        </Box>
                      </Typography>
                      <Stack spacing={1}>
                        {perks.map((perk) => (
                          <Stack key={perk} direction="row" spacing={1} sx={{ alignItems: "flex-start" }}>
                            <CheckIcon color="primary" fontSize="small" sx={{ mt: 0.3 }} />
                            <Typography variant="body2">{perk}</Typography>
                          </Stack>
                        ))}
                      </Stack>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", mt: 3 }}>
            {t("pricing.note")}
          </Typography>

          {/* Early bird */}
          <Card sx={{ mt: 5, bgcolor: "primary.main", color: "primary.contrastText", border: 0 }}>
            <CardContent sx={{ p: { xs: 3, md: 4 } }}>
              <Stack
                direction={{ xs: "column", md: "row" }}
                spacing={3}
                sx={{ alignItems: { md: "center" }, justifyContent: "space-between" }}
              >
                <Box>
                  <Chip
                    label={t("earlyBird.badge")}
                    size="small"
                    sx={{ bgcolor: "#fff", color: "primary.main", mb: 1.5, fontWeight: 700 }}
                  />
                  <Typography variant="h3">{t("earlyBird.title")}</Typography>
                  <Typography sx={{ mt: 1, opacity: 0.9, maxWidth: 640 }}>{t("earlyBird.body")}</Typography>
                </Box>
                <Button
                  component="a"
                  href="#waitlist"
                  size="large"
                  sx={{ bgcolor: "#fff", color: "primary.main", flexShrink: 0, "&:hover": { bgcolor: "#fdf1f5" } }}
                >
                  {t("earlyBird.cta")}
                </Button>
              </Stack>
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
