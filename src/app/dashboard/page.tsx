import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import BarChartIcon from "@mui/icons-material/BarChart";
import DashboardIcon from "@mui/icons-material/Dashboard";
import EventNoteIcon from "@mui/icons-material/EventNote";
import PaymentsIcon from "@mui/icons-material/Payments";
import PendingActionsIcon from "@mui/icons-material/PendingActions";
import TodayIcon from "@mui/icons-material/Today";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import WorkspacePremiumIcon from "@mui/icons-material/WorkspacePremium";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { RevenueChart, TopServicesChart } from "@/components/dashboard/Charts";
import { StatusChip } from "@/components/dashboard/StatusChip";
import { EmptyState, PageTitle, SectionTitle } from "@/components/PageTitle";
import { requireProvider } from "@/lib/auth";
import { computeStats, lastMonths, type StatsBooking } from "@/lib/stats";
import { addDays, formatDateLabel, formatDateTime, taipeiDateString, taipeiInstant } from "@/lib/time";
import { PLAN_LIMIT, type Booking, type BookingStatus } from "@/lib/types";
import { lineConfigured } from "@/lib/line";
import { SetupChecklist } from "@/components/dashboard/SetupChecklist";
import { ShareLinkCard } from "@/components/dashboard/ShareLinkCard";

const MONTHS = 6;
const ACTIVE: BookingStatus[] = ["pending_payment", "payment_reported", "confirmed"];
const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function StatTile({
  icon,
  label,
  value,
  hint,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <Card sx={{ height: "100%" }}>
      <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start", gap: 1 }}>
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
            {label}
          </Typography>
          <Box
            sx={{
              width: 34,
              height: 34,
              borderRadius: 2,
              display: "grid",
              placeItems: "center",
              bgcolor: "#fdf1f5",
              color: "primary.main",
              border: 1,
              borderColor: "#f5d3df",
              "& svg": { fontSize: 19 },
            }}
          >
            {icon}
          </Box>
        </Stack>
        <Typography sx={{ fontSize: { xs: "1.45rem", md: "1.7rem" }, fontWeight: 800, mt: 0.5, lineHeight: 1.2 }}>
          {value}
        </Typography>
        {hint && (
          <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.75 }}>
            {hint}
          </Typography>
        )}
        {children}
      </CardContent>
    </Card>
  );
}

export default async function OverviewPage() {
  const { supabase, provider } = await requireProvider();
  const t = await getTranslations();
  const locale = await getLocale();

  const now = new Date();
  const today = taipeiDateString(now);
  const todayStart = taipeiInstant(today, 0).toISOString();
  const tomorrowStart = taipeiInstant(addDays(today, 1), 0).toISOString();
  const monthStart = taipeiInstant(`${today.slice(0, 8)}01`, 0).toISOString();
  const months = lastMonths(today.slice(0, 7), MONTHS);
  const windowStart = taipeiInstant(`${months[0]}-01`, 0).toISOString();

  const count = () => supabase.from("bookings").select("id", { count: "exact", head: true });
  const [statsRows, upcoming, created, todays, awaiting, svc, hours] = await Promise.all([
    supabase
      .from("bookings")
      .select("starts_at, status, service_name, service_price, amount_due")
      .gte("starts_at", windowStart)
      .returns<StatsBooking[]>(),
    supabase
      .from("bookings")
      .select("*")
      .gte("starts_at", now.toISOString())
      .in("status", ACTIVE)
      .order("starts_at")
      .limit(5)
      .returns<Booking[]>(),
    count().gte("created_at", monthStart).neq("status", "cancelled"),
    count().gte("starts_at", todayStart).lt("starts_at", tomorrowStart).in("status", ACTIVE),
    count().gte("starts_at", now.toISOString()).in("status", ["pending_payment", "payment_reported"]),
    supabase.from("services").select("payment_mode, is_active"),
    supabase.from("business_hours").select("weekday", { count: "exact", head: true }),
  ]);

  const stats = computeStats(statsRows.data ?? [], now, MONTHS);
  const price = (amount: number) => t("common.price", { amount });
  const monthLabel = (m: string) => {
    const n = Number(m.slice(5, 7));
    return locale === "en" ? EN_MONTHS[n - 1] : t("overview.monthLabel", { month: n });
  };
  const chartData = stats.monthly.map((m) => ({ label: monthLabel(m.month), revenue: m.revenue }));
  const hasRevenue = stats.monthly.some((m) => m.revenue > 0);

  const change =
    stats.revenueLastMonth > 0
      ? Math.round(((stats.revenueThisMonth - stats.revenueLastMonth) / stats.revenueLastMonth) * 100)
      : null;

  const createdCount = created.count ?? 0;
  const limit = PLAN_LIMIT[provider.plan];
  const quotaReached = limit !== null && createdCount >= limit;

  return (
    <>
      <PageTitle icon={<DashboardIcon />} subtitle={t("overview.subtitle", { date: formatDateLabel(today, locale) })}>
        {t("overview.title")}
      </PageTitle>

      <SetupChecklist
        done={{
          service: (svc.data ?? []).some((s) => s.is_active),
          hours: (hours.count ?? 0) > 0,
          bank: !!provider.bank_account,
          line: !!provider.line_user_id,
        }}
        include={{
          bank: (svc.data ?? []).some((s) => s.payment_mode !== "none"),
          line: lineConfigured(),
        }}
      />

      {/* KPI row */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatTile
            icon={<PaymentsIcon />}
            label={t("overview.revenueMonth")}
            value={price(stats.revenueThisMonth)}
            hint={
              change === null ? (
                t("overview.noLastMonth")
              ) : (
                <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
                  {change >= 0 ? (
                    <TrendingUpIcon sx={{ fontSize: 16, color: "success.main" }} />
                  ) : (
                    <TrendingDownIcon sx={{ fontSize: 16, color: "error.main" }} />
                  )}
                  <span>{t("overview.vsLastMonth", { percent: `${change >= 0 ? "+" : ""}${change}` })}</span>
                </Stack>
              )
            }
          />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatTile
            icon={<BarChartIcon />}
            label={t("overview.expected")}
            value={price(stats.expectedThisMonth)}
            hint={t("overview.expectedHint")}
          />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatTile icon={<TodayIcon />} label={t("overview.today")} value={String(todays.count ?? 0)} />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <StatTile
            icon={<PendingActionsIcon />}
            label={t("overview.awaiting")}
            value={String(awaiting.count ?? 0)}
            hint={
              (awaiting.count ?? 0) > 0 ? (
                <Link href="/dashboard/bookings" style={{ color: "inherit" }}>
                  {t("overview.goConfirm")}
                </Link>
              ) : undefined
            }
          />
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        {/* Revenue trend */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Card sx={{ height: "100%" }}>
            <CardContent sx={{ p: { xs: 2, md: 3 } }}>
              <SectionTitle subtitle={t("overview.revenueSubtitle", { months: MONTHS })}>
                {t("overview.revenueTitle", { months: MONTHS })}
              </SectionTitle>
              {hasRevenue ? (
                <RevenueChart data={chartData} />
              ) : (
                <EmptyState icon={<BarChartIcon />} title={t("overview.noRevenue")} body={t("overview.noRevenueHint")} />
              )}
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
                {t("overview.revenueNote")}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Quota + no-show rate */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ height: "100%" }}>
            <CardContent sx={{ p: { xs: 2, md: 3 } }}>
              <SectionTitle>{t("overview.quotaTitle")}</SectionTitle>
              <Typography sx={{ fontSize: "1.6rem", fontWeight: 800 }}>
                {limit === null ? createdCount : `${createdCount} / ${limit}`}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {limit === null ? t("overview.quotaUnlimited") : t("overview.quotaHint")}
              </Typography>
              {limit !== null && (
                <LinearProgress
                  variant="determinate"
                  value={Math.min(100, (createdCount / limit) * 100)}
                  color={quotaReached ? "error" : "primary"}
                  sx={{ height: 8, borderRadius: 4, mt: 1.5, bgcolor: "#f5dde6" }}
                />
              )}
              {quotaReached && (
                <Typography variant="body2" color="error" sx={{ mt: 1 }}>
                  {t("bookings.quotaReached")}
                </Typography>
              )}

              <Divider sx={{ my: 2.5 }} />
              <SectionTitle>{t("overview.noShowTitle")}</SectionTitle>
              <Typography sx={{ fontSize: "1.6rem", fontWeight: 800 }}>
                {stats.noShowRate === null ? "—" : `${Math.round(stats.noShowRate * 100)}%`}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {stats.noShowRate === null ? t("overview.noShowNone") : t("overview.noShowHint")}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Share link */}
        <Grid size={12} id="share" sx={{ scrollMarginTop: 80 }}>
          <ShareLinkCard url={`${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/${provider.slug}`} />
        </Grid>

        {/* Top services */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: "100%" }}>
            <CardContent sx={{ p: { xs: 2, md: 3 } }}>
              <SectionTitle subtitle={t("overview.topServicesSubtitle", { months: MONTHS })}>
                {t("overview.topServicesTitle")}
              </SectionTitle>
              {stats.topServices.length > 0 ? (
                <TopServicesChart data={stats.topServices} />
              ) : (
                <EmptyState icon={<WorkspacePremiumIcon />} title={t("overview.noRevenue")} />
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Upcoming bookings */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: "100%" }}>
            <CardContent sx={{ p: { xs: 2, md: 3 } }}>
              <SectionTitle>{t("overview.upcomingTitle")}</SectionTitle>
              {!upcoming.data?.length ? (
                <EmptyState icon={<EventNoteIcon />} title={t("overview.upcomingEmpty")} />
              ) : (
                <Stack divider={<Divider flexItem />} sx={{ border: 1, borderColor: "divider", borderRadius: 2 }}>
                  {upcoming.data.map((b) => (
                    <Stack
                      key={b.id}
                      direction="row"
                      spacing={1.5}
                      sx={{ px: 2, py: 1.5, alignItems: "center", justifyContent: "space-between" }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 700 }} noWrap>
                          {formatDateTime(b.starts_at, locale)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" noWrap>
                          {b.customer_name} · {b.service_name}
                        </Typography>
                      </Box>
                      <StatusChip status={b.status} />
                    </Stack>
                  ))}
                </Stack>
              )}
              <Button component={Link} href="/dashboard/bookings" endIcon={<ArrowForwardIcon />} sx={{ mt: 2 }}>
                {t("overview.viewAll")}
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </>
  );
}
