"use client";

import CloseIcon from "@mui/icons-material/Close";
import ScheduleIcon from "@mui/icons-material/Schedule";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { PriceSummary } from "@/components/PriceSummary";
import { mediaUrl } from "@/lib/media";
import { priceBreakdown, type Service } from "@/lib/types";

/** Full photos (swipe) and description of one service, with a button to pick it. */
export function ServiceDetailsDialog({
  service,
  onClose,
  onChoose,
}: {
  service: Service;
  onClose: () => void;
  onChoose: () => void;
}) {
  const t = useTranslations("booking");
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));
  const images = service.image_paths ?? [];
  const strip = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const goTo = (i: number) => {
    const el = strip.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  return (
    <Dialog open onClose={onClose} fullScreen={fullScreen} fullWidth maxWidth="sm" aria-labelledby="service-details-title">
      <IconButton
        onClick={onClose}
        aria-label={t("details.close")}
        sx={{ position: "absolute", right: 8, top: 8, zIndex: 2, bgcolor: "rgba(255,255,255,0.9)", "&:hover": { bgcolor: "#fff" } }}
      >
        <CloseIcon />
      </IconButton>

      {images.length > 0 && (
        <Box sx={{ position: "relative", bgcolor: "grey.100" }}>
          <Box
            ref={strip}
            onScroll={(e) => {
              const el = e.currentTarget;
              setIndex(Math.round(el.scrollLeft / el.clientWidth));
            }}
            sx={{
              display: "flex",
              overflowX: "auto",
              scrollSnapType: "x mandatory",
              scrollbarWidth: "none",
              "&::-webkit-scrollbar": { display: "none" },
            }}
          >
            {images.map((p, i) => (
              <Box
                key={p}
                component="img"
                src={mediaUrl(p)}
                alt={t("details.photoAlt", { name: service.name, n: i + 1 })}
                sx={{
                  flex: "0 0 100%",
                  width: "100%",
                  aspectRatio: "4 / 3",
                  objectFit: "cover",
                  scrollSnapAlign: "start",
                }}
              />
            ))}
          </Box>
          {images.length > 1 && (
            <Stack direction="row" spacing={0.75} sx={{ position: "absolute", bottom: 10, left: 0, right: 0, justifyContent: "center" }}>
              {images.map((p, i) => (
                <Box
                  key={p}
                  component="button"
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={t("details.photoAlt", { name: service.name, n: i + 1 })}
                  sx={{
                    width: 8,
                    height: 8,
                    p: 0,
                    border: 0,
                    borderRadius: "50%",
                    cursor: "pointer",
                    bgcolor: i === index ? "#fff" : "rgba(255,255,255,0.55)",
                    boxShadow: "0 0 2px rgba(0,0,0,0.4)",
                  }}
                />
              ))}
            </Stack>
          )}
        </Box>
      )}

      <DialogContent>
        <Typography id="service-details-title" variant="h3" component="h2" sx={{ fontSize: "1.3rem", pr: images.length ? 0 : 5 }}>
          {service.name}
        </Typography>
        <Stack direction="row" spacing={0.5} sx={{ mt: 0.75, color: "text.secondary", alignItems: "center" }}>
          <ScheduleIcon sx={{ fontSize: 16 }} />
          <Typography variant="body2">{t("details.minutes", { count: service.duration_minutes })}</Typography>
        </Stack>
        <Typography variant="body2" sx={{ mt: 0.5 }}>
          <PriceSummary price={priceBreakdown(service)} />
        </Typography>
        {service.description && (
          <Typography sx={{ mt: 2, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{service.description}</Typography>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="contained" fullWidth size="large" onClick={onChoose}>
          {t("details.choose")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
