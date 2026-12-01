import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import MuiLink from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { Notice } from "@/components/Notice";
import { SiteHeader } from "@/components/SiteHeader";
import { computeSlots, type BusinessHours, type Range } from "@/lib/slots";
import { createClient } from "@/lib/supabase/server";
import { addDays, taipeiDateString } from "@/lib/time";
import type { Service } from "@/lib/types";
import { createBooking } from "./actions";

const DAYS_AHEAD = 30;

type BookingPage = {
  provider: { display_name: string; slug: string; buffer_minutes: number; show_branding: boolean; accepting: boolean };
  services: Service[];
  business_hours: BusinessHours[];
  time_off: Range[];
  busy: Range[];
};

export const dynamic = "force-dynamic";

export default async function PublicBookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ service?: string; date?: string; time?: string; error?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_booking_page", { p_slug: slug, p_days: DAYS_AHEAD });
  const page = data as BookingPage | null;
  if (!page) notFound();

  const t = await getTranslations();
  const { provider, services } = page;
  const service = services.find((s) => s.id === sp.service);
  const now = new Date();
  const today = taipeiDateString(now);
  const dates = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i));

  // Slots are computed here so the client only receives what it shows.
  const slotsFor = (d: string) =>
    service
      ? computeSlots({
          date: d,
          durationMinutes: service.duration_minutes,
          bufferMinutes: provider.buffer_minutes,
          hours: page.business_hours,
          timeOff: page.time_off,
          busy: page.busy,
          now,
        })
      : [];
  const openDates = service ? dates.filter((d) => slotsFor(d).length > 0) : [];
  const date = sp.date && openDates.includes(sp.date) ? sp.date : undefined;
  const slots = date ? slotsFor(date).map((s) => s.toISOString()) : [];

  return (
    <>
      <SiteHeader />
      <Box sx={{ background: "linear-gradient(180deg, #f8e9ef 0%, #fbf7f5 100%)" }}>
        <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
          <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
            <Avatar sx={{ width: 56, height: 56, bgcolor: "primary.main", fontSize: "1.5rem", fontWeight: 800 }}>
              {provider.display_name.slice(0, 1)}
            </Avatar>
            <Box>
              <Typography variant="h2" component="h1">
                {provider.display_name}
              </Typography>
              <Typography color="text.secondary">{t("booking.subtitle")}</Typography>
            </Box>
          </Stack>
        </Container>
      </Box>

      <Container component="main" maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
        <Notice code={sp.error} />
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
            daysAhead={DAYS_AHEAD}
            action={createBooking}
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
    </>
  );
}
