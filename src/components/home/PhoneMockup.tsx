import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { getTranslations } from "next-intl/server";
import { ResizablePhone } from "./ResizablePhone";

const WEEK = [8, 9, 10, 11, 12, 13, 14];

/**
 * A picture of the public booking page, drawn with MUI instead of an image. Visitors can
 * stretch it: taller shows how the deposit is paid, wider shows the booking summary.
 */
export async function PhoneMockup() {
  const t = await getTranslations("home.mockup");
  const c = await getTranslations("common");

  const bottomExtra = (
    <Stack spacing={1.5} sx={{ px: 2, pb: 2 }}>
      <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: "#f6f1ef" }}>
        <Typography variant="body2" sx={{ fontWeight: 700 }}>
          {t("transferTitle")}
        </Typography>
        <Typography variant="caption" color="text.secondary" component="p">
          {t("transferAccount")}
        </Typography>
        <Typography variant="caption" color="text.secondary" component="p">
          {t("transferNote")}
        </Typography>
      </Box>
      <Typography variant="caption" color="text.secondary">
        ✉ {t("emailSent")}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        🔔 {t("reminder")}
      </Typography>
    </Stack>
  );

  const row = (label: string, value: string) => (
    <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1 }}>
      <Typography variant="caption" color="text.secondary" noWrap>
        {label}
      </Typography>
      <Typography variant="caption" sx={{ fontWeight: 700 }} noWrap>
        {value}
      </Typography>
    </Box>
  );

  // Fixed width so it slides in instead of squeezing while the phone widens.
  const sideExtra = (
    <Stack spacing={1.5} sx={{ width: 200, p: 2, pt: 1, pl: 0.5 }}>
      <Typography variant="body2" sx={{ fontWeight: 800 }}>
        {t("summaryTitle")}
      </Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 0.5 }}>
        {WEEK.map((day) => (
          <Box
            key={day}
            sx={{
              py: 0.5,
              borderRadius: 1.5,
              textAlign: "center",
              fontSize: 12,
              fontWeight: 700,
              bgcolor: day === 8 ? "primary.main" : "transparent",
              color: day === 8 ? "#fff" : day === 14 ? "text.disabled" : "text.primary",
              border: 1,
              borderColor: day === 8 ? "primary.main" : "divider",
            }}
          >
            {day}
          </Box>
        ))}
      </Box>
      <Stack spacing={0.75} sx={{ p: 1.5, borderRadius: 2, border: 1, borderColor: "divider" }}>
        {row(t("summaryService"), t("service1"))}
        {row(t("summaryTime"), t("summaryTimeValue"))}
        <Divider />
        {row(t("summaryDeposit"), c("price", { amount: 300 }))}
        {row(t("summaryRest"), c("price", { amount: 900 }))}
      </Stack>
      <Typography variant="caption" color="text.secondary">
        {t("summaryCancel")}
      </Typography>
    </Stack>
  );

  return (
    <ResizablePhone bottomExtra={bottomExtra} sideExtra={sideExtra}>
      <Stack spacing={1.5} sx={{ p: 2, pt: 1 }}>
        <Typography sx={{ fontWeight: 800 }}>{t("studio")}</Typography>

        <Box sx={{ p: 1.5, borderRadius: 2, border: 2, borderColor: "primary.main", bgcolor: "#fdf1f5" }}>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            {t("service1")}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {c("minutes", { count: 60 })} · {c("price", { amount: 1200 })} · {t("deposit")}
          </Typography>
        </Box>
        <Box sx={{ p: 1.5, borderRadius: 2, border: 1, borderColor: "divider" }}>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            {t("service2")}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {c("minutes", { count: 45 })} · {c("price", { amount: 600 })}
          </Typography>
        </Box>

        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
          {t("pickTime")}
        </Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
          {["10:00", "10:30", "13:00", "14:30", "16:00"].map((time, i) => (
            <Chip
              key={time}
              label={time}
              size="small"
              color={i === 2 ? "primary" : "default"}
              variant={i === 2 ? "filled" : "outlined"}
            />
          ))}
        </Box>
        <Button variant="contained" fullWidth tabIndex={-1}>
          {t("book")}
        </Button>
      </Stack>
    </ResizablePhone>
  );
}
