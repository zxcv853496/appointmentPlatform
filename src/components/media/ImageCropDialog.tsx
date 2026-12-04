"use client";

import ZoomInIcon from "@mui/icons-material/ZoomIn";
import ZoomOutIcon from "@mui/icons-material/ZoomOut";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Slider from "@mui/material/Slider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { clampOffset, coverScale, cropRect, MEDIA_SIZE, type MediaKind } from "@/lib/media";

/**
 * Drag to move, slider to zoom. The frame has the output's ratio; the avatar frame
 * shows a round mask because that's how it appears on the booking page.
 */
export function ImageCropDialog({
  kind,
  image,
  busy,
  onCancel,
  onConfirm,
}: {
  kind: MediaKind;
  image: HTMLImageElement;
  busy: boolean;
  onCancel: () => void;
  onConfirm: (rect: { sx: number; sy: number; sw: number; sh: number }) => void;
}) {
  const t = useTranslations("media");
  const size = MEDIA_SIZE[kind];
  // The dialog renders through a portal after the first commit, so the frame is
  // tracked with a callback ref rather than read once on mount.
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [frameW, setFrameW] = useState(0);
  const frameH = frameW * (size.height / size.width);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  const view = { frameW, frameH, imageW: image.naturalWidth, imageH: image.naturalHeight, zoom };
  const scale = frameW ? coverScale(view) * zoom : 0;
  const { x, y } = clampOffset({ ...view, ...pos });

  useLayoutEffect(() => {
    if (!frame) return;
    const measure = () => setFrameW(frame.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(frame);
    return () => ro.disconnect();
  }, [frame]);

  // Start centred once the frame size is known.
  useEffect(() => {
    if (!frameW) return;
    const s = coverScale({ frameW, frameH, imageW: image.naturalWidth, imageH: image.naturalHeight });
    setPos({ x: (frameW - image.naturalWidth * s) / 2, y: (frameH - image.naturalHeight * s) / 2 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frameW, image]);

  /** Zoom around the frame centre. */
  const changeZoom = (next: number) => {
    const oldScale = scale;
    const newScale = coverScale(view) * next;
    const cx = frameW / 2;
    const cy = frameH / 2;
    setPos({ x: cx - ((cx - x) / oldScale) * newScale, y: cy - ((cy - y) / oldScale) * newScale });
    setZoom(next);
  };

  return (
    <Dialog open onClose={() => !busy && onCancel()} fullWidth maxWidth="sm">
      <DialogTitle>{t(kind === "avatar" ? "cropAvatar" : "cropCover")}</DialogTitle>
      <DialogContent>
        <Box
          ref={setFrame}
          onPointerDown={(e) => {
            (e.target as Element).setPointerCapture?.(e.pointerId);
            drag.current = { px: e.clientX, py: e.clientY, x, y };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (d) setPos({ x: d.x + e.clientX - d.px, y: d.y + e.clientY - d.py });
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          sx={{
            position: "relative",
            width: kind === "avatar" ? "min(100%, 320px)" : "100%",
            mx: "auto",
            height: frameH || undefined,
            aspectRatio: frameH ? undefined : `${size.width} / ${size.height}`,
            overflow: "hidden",
            borderRadius: 2,
            bgcolor: "grey.200",
            cursor: "grab",
            touchAction: "none",
            userSelect: "none",
            "&:active": { cursor: "grabbing" },
          }}
        >
          {scale > 0 && (
            <Box
              component="img"
              src={image.src}
              alt=""
              draggable={false}
              sx={{
                position: "absolute",
                left: x,
                top: y,
                width: image.naturalWidth * scale,
                height: image.naturalHeight * scale,
                maxWidth: "none",
                pointerEvents: "none",
              }}
            />
          )}
          {kind === "avatar" && (
            <Box
              aria-hidden
              sx={{
                position: "absolute",
                inset: 0,
                borderRadius: "50%",
                boxShadow: "0 0 0 999px rgba(0, 0, 0, 0.45)",
                pointerEvents: "none",
              }}
            />
          )}
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", mt: 1.5 }}>
          {t("cropHint")}
        </Typography>
        <Stack direction="row" spacing={2} sx={{ alignItems: "center", mt: 1, px: 2 }}>
          <ZoomOutIcon color="action" />
          <Slider
            value={zoom}
            min={1}
            max={3}
            step={0.01}
            onChange={(_, v) => changeZoom(v as number)}
            aria-label={t("zoom")}
          />
          <ZoomInIcon color="action" />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button color="inherit" disabled={busy} onClick={onCancel}>
          {t("cancel")}
        </Button>
        <Button
          variant="contained"
          disabled={busy || !frameW}
          startIcon={busy ? <CircularProgress size={16} color="inherit" /> : undefined}
          onClick={() => onConfirm(cropRect({ ...view, ...pos }))}
        >
          {t("useThis")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
