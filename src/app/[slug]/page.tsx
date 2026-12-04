import AccessTimeIcon from "@mui/icons-material/AccessTime";
import EventBusyIcon from "@mui/icons-material/EventBusy";
import HowToRegIcon from "@mui/icons-material/HowToReg";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import MuiLink from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { ProviderMediaControl } from "@/components/media/ProviderMediaControl";
import { JsonLd } from "@/components/JsonLd";
import { mediaUrl } from "@/lib/media";
import { siteUrl } from "@/lib/site-url";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { computeSlotGrid, type BusinessHours, type Range } from "@/lib/slots";
import { after } from "next/server";
import { expireUnpaidForProvider, notifyExpired } from "@/lib/notify";
import { adminConfigured, createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { addDays, taipeiDateString, weekdayOf } from "@/lib/time";
import type { Service } from "@/lib/types";
import { createBooking } from "./actions";

/** Used until the booking_window migration is applied. */
const DEFAULT_WINDOW_DAYS = 90;

type BookingPage = {
  provider: {
    display_name: string;
    slug: string;
    /** Missing until the booking_page_media migration is applied. */
    avatar_path?: string | null;
    cover_path?: string | null;
    buffer_minutes: number;
    booking_window_days?: number;
    min_notice_hours?: number;
    cancel_deadline_hours?: number;
    show_branding: boolean;
    accepting: boolean;
  };
  services: Service[];
  business_hours: BusinessHours[];
  time_off: Range[];
  busy: Range[];
};

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_booking_page", { p_slug: slug });
  const provider = (data as BookingPage | null)?.provider;
  const name = provider?.display_name;
  if (!provider || !name) return {};
  const photo = provider.cover_path ?? provider.avatar_path;
  const images = photo ? [mediaUrl(photo)] : undefined;
  const t = await getTranslations("booking");
  const b = await getTranslations("brand");
  const title = t("metaTitle", { name });
  const description = t("metaDescription", { name });
  const url = `/${slug.toLowerCase()}`;
  return {
    title,
    description,
    // ?service= / ?date= variants of the page all point to the plain booking link.
    alternates: { canonical: url },
    openGraph: { siteName: b("name"), title, description, url, type: "website", locale: "zh_TW", images },
    twitter: { card: provider.cover_path ? "summary_large_image" : "summary", title, description, images },
  };
}

// Blurred rose circles behind the header; purely decorative.
type Decor = { size: number; top: number; right?: number; left?: string; color: string; mobile?: boolean };
const DECOR: Decor[] = [
  { size: 320, top: -140, right: -60, color: "rgba(224, 121, 155, 0.35)", mobile: true },
  { size: 180, top: 40, right: 260, color: "rgba(246, 196, 214, 0.55)" },
  { size: 140, top: -60, left: "38%", color: "rgba(255, 255, 255, 0.9)" },
];

function InfoChip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Stack
      direction="row"
      spacing={0.75}
      sx={{
        alignItems: "center",
        px: 1.5,
        py: 0.6,
        borderRadius: 999,
        bgcolor: "rgba(255, 255, 255, 0.85)",
        border: 1,
        borderColor: "#f0d5df",
        backdropFilter: "blur(4px)",
        "& svg": { fontSize: 16, color: "primary.main" },
      }}
    >
      {icon}
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        {children}
      </Typography>
    </Stack>
  );
}

export default async function PublicBookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ service?: string; date?: string; time?: string; error?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  // No scheduler: overdue unpaid bookings are cancelled when someone opens the page.
  // (The database already ignores them for availability; this makes it official and notifies.)
  if (adminConfigured()) {
    const { data: owner } = await createAdminClient().from("providers").select("id").eq("slug", slug.toLowerCase()).maybeSingle();
    if (owner) {
      const expired = await expireUnpaidForProvider(owner.id);
      if (expired.length) after(() => notifyExpired(expired));
    }
  }

  const supabase = await createClient();
  const { data } = await supabase.rpc("get_booking_page", { p_slug: slug });
  const page = data as BookingPage | null;
  if (!page) notFound();

  const t = await getTranslations();
  const { provider, services } = page;

  // The provider looking at their own page gets edit buttons; customers see none of it.
  const { data: auth } = await supabase.auth.getClaims();
  let isOwner = false;
  if (auth?.claims) {
    const { data: me } = await supabase.from("providers").select("slug").eq("id", auth.claims.sub).maybeSingle<{ slug: string }>();
    isOwner = me?.slug === provider.slug;
  }
  const cover = provider.cover_path ? mediaUrl(provider.cover_path) : null;
  const service = services.find((s) => s.id === sp.service);
  const now = new Date();
  const today = taipeiDateString(now);
  const windowDays = provider.booking_window_days ?? DEFAULT_WINDOW_DAYS;
  const dates = Array.from({ length: windowDays }, (_, i) => addDays(today, i));

  // Slots are computed here so the client only receives what it shows.
  // Booked times stay in the grid (greyed out on the page) instead of disappearing.
  // Earliest bookable start: now + the provider's minimum notice.
  const earliest = new Date(now.getTime() + (provider.min_notice_hours ?? 0) * 3600_000);
  const gridFor = (d: string) =>
    service
      ? computeSlotGrid({
          date: d,
          durationMinutes: service.duration_minutes,
          bufferMinutes: provider.buffer_minutes,
          hours: page.business_hours,
          timeOff: page.time_off,
          busy: page.busy,
          now: earliest,
        })
      : [];
  const openDates = service ? dates.filter((d) => gridFor(d).some((s) => !s.booked)) : [];
  const date = sp.date && openDates.includes(sp.date) ? sp.date : undefined;
  const slots = date ? gridFor(date).map((s) => ({ start: s.start.toISOString(), booked: s.booked })) : [];
  const todayHours = page.business_hours.find((h) => h.weekday === weekdayOf(today));

  const pageUrl = `${siteUrl()}/${provider.slug}`;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${pageUrl}#business`,
    name: provider.display_name,
    url: pageUrl,
    description: t("booking.metaDescription", { name: provider.display_name }),
    ...(provider.avatar_path ? { logo: mediaUrl(provider.avatar_path) } : {}),
    ...(cover ? { image: cover } : {}),
    potentialAction: { "@type": "ReserveAction", target: pageUrl },
    makesOffer: services.map((s) => ({
      "@type": "Offer",
      price: s.price,
      priceCurrency: "TWD",
      itemOffered: {
        "@type": "Service",
        name: s.name,
        ...(s.description ? { description: s.description } : {}),
        ...(s.image_paths?.length ? { image: s.image_paths.map(mediaUrl) } : {}),
      },
    })),
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <SiteHeader />
      {isOwner && (
        <Alert
          severity="info"
          square
          action={
            <MuiLink component={Link} href="/dashboard" sx={{ fontWeight: 600, whiteSpace: "nowrap", alignSelf: "center" }}>
              {t("booking.owner.dashboard")}
            </MuiLink>
          }
          sx={{ borderBottom: 1, borderColor: "divider" }}
        >
          {t("booking.owner.hint")}
        </Alert>
      )}
      {/* Header: the provider's cover photo, or soft decorative circles */}
      <Box
        sx={{
          position: "relative",
          overflow: "hidden",
          background: cover
            ? `linear-gradient(180deg, rgba(0,0,0,0) 30%, rgba(0,0,0,0.6) 100%), url("${cover}") center / cover no-repeat`
            : "linear-gradient(180deg, #f8e9ef 0%, #fbf7f5 100%)",
          minHeight: cover ? { xs: 160, md: 240 } : undefined,
          display: "flex",
          alignItems: "flex-end",
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        {isOwner && (
          <ProviderMediaControl
            kind="cover"
            hasImage={!!cover}
            look="button"
            sx={{ position: "absolute", top: 12, right: 12, zIndex: 1 }}
          />
        )}
        {!cover && DECOR.map((c, i) => (
          <Box
            key={i}
            aria-hidden
            sx={{
              position: "absolute",
              borderRadius: "50%",
              pointerEvents: "none",
              background: `radial-gradient(circle at 30% 30%, ${c.color} 0%, transparent 70%)`,
              width: c.size,
              height: c.size,
              top: c.top,
              right: c.right,
              left: c.left,
              display: c.mobile ? "block" : { xs: "none", md: "block" },
            }}
          />
        ))}
        <Container
          maxWidth="lg"
          sx={{ position: "relative", width: "100%", py: cover ? { xs: 2.5, md: 3.5 } : { xs: 3.5, md: 5.5 }, pt: cover && isOwner ? 7 : undefined }}
        >
          <Stack direction="row" spacing={2.5} sx={{ alignItems: "center" }}>
            <Box sx={{ position: "relative", flexShrink: 0 }}>
              <Avatar
                src={provider.avatar_path ? mediaUrl(provider.avatar_path) : undefined}
                alt={provider.display_name}
                sx={{
                  width: { xs: 60, md: 72 },
                  height: { xs: 60, md: 72 },
                  fontSize: { xs: "1.6rem", md: "2rem" },
                  fontWeight: 800,
                  color: "#fff",
                  background: "linear-gradient(135deg, #e0799b 0%, #a8325a 100%)",
                  border: "3px solid #fff",
                  boxShadow: "0 10px 24px -12px rgba(150, 42, 80, 0.6)",
                }}
              >
                {provider.display_name.slice(0, 1)}
              </Avatar>
              {isOwner && (
                <ProviderMediaControl
                  kind="avatar"
                  hasImage={!!provider.avatar_path}
                  look="icon"
                  sx={{ position: "absolute", right: -6, bottom: -6 }}
                />
              )}
            </Box>
            <Box sx={{ minWidth: 0, color: cover ? "#fff" : undefined, textShadow: cover ? "0 1px 6px rgba(0,0,0,0.45)" : undefined }}>
              <Typography variant="h2" component="h1" sx={{ fontSize: { xs: "1.5rem", md: "2rem" }, color: "inherit" }}>
                {provider.display_name}
              </Typography>
              <Typography sx={{ color: cover ? "rgba(255,255,255,0.9)" : "text.secondary" }}>{t("booking.subtitle")}</Typography>
            </Box>
          </Stack>
          {/* Quick facts */}
          <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap", mt: 2.5 }}>
            <InfoChip icon={<AccessTimeIcon />}>
              {todayHours
                ? t("booking.chips.todayHours", { start: todayHours.start_time.slice(0, 5), end: todayHours.end_time.slice(0, 5) })
                : t("booking.chips.todayClosed")}
            </InfoChip>
            <InfoChip icon={<HowToRegIcon />}>{t("booking.chips.noSignup")}</InfoChip>
            <InfoChip icon={<EventBusyIcon />}>{t("booking.chips.cancelOnline")}</InfoChip>
          </Stack>
        </Container>
      </Box>

      <Container component="main" maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
        {!provider.accepting ? (
          <Alert severity="info">{t("booking.paused")}</Alert>
        ) : (
          <BookingFlow
            slug={provider.slug}
            services={services}
            serviceId={service?.id}
            date={date}
            time={sp.time}
            openDates={openDates}
            slots={slots}
            firstDate={today}
            lastDate={dates[dates.length - 1]}
            daysAhead={windowDays}
            cancelDeadlineHours={provider.cancel_deadline_hours}
            action={createBooking}
            ownerView={isOwner}
          />
        )}

        {provider.show_branding && (
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", mt: 8 }}>
            <MuiLink component={Link} href="/" color="inherit">
              {t("brand.poweredBy", { name: t("brand.name") })}
            </MuiLink>
          </Typography>
        )}
      </Container>
      <SiteFooter />
    </>
  );
}
