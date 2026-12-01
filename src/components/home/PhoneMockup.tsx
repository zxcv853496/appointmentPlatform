import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { getTranslations } from "next-intl/server";

/** A static picture of the public booking page, drawn with MUI instead of an image. */
export async function PhoneMockup() {
  const t = await getTranslations("home.mockup");
  const c = await getTranslations("common");

  return (
    <Box
      aria-hidden
      sx={{
        width: 300,
        maxWidth: "100%",
        mx: "auto",
        p: 1.5,
        borderRadius: 6,
        bgcolor: "#2b2321",
        boxShadow: "0 30px 60px -20px rgba(150, 42, 80, 0.35)",
      }}
    >
      <Paper sx={{ borderRadius: 4.5, overflow: "hidden" }}>
        <Box sx={{ height: 22, display: "flex", justifyContent: "center", alignItems: "center" }}>
          <Box sx={{ width: 70, height: 6, borderRadius: 3, bgcolor: "divider" }} />
        </Box>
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
      </Paper>
    </Box>
  );
}
