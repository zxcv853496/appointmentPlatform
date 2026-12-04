"use client";

import AddPhotoAlternateOutlinedIcon from "@mui/icons-material/AddPhotoAlternateOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Tooltip from "@mui/material/Tooltip";
import type { SxProps, Theme } from "@mui/material/styles";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { setProviderMedia } from "@/app/dashboard/media-actions";
import { ImageCropDialog } from "@/components/media/ImageCropDialog";
import { useToast } from "@/components/toast/ToastProvider";
import { drawToCanvas, loadImage, UploadError, uploadCanvas } from "@/lib/image-upload";
import { MEDIA_SIZE, type MediaKind } from "@/lib/media";

/**
 * Change / remove the avatar or cover photo. "icon" is the small camera button on
 * the avatar; "button" is a labelled button (cover on the booking page, settings).
 */
export function ProviderMediaControl({
  kind,
  hasImage,
  look,
  sx,
}: {
  kind: MediaKind;
  hasImage: boolean;
  look: "icon" | "button";
  sx?: SxProps<Theme>;
}) {
  const t = useTranslations("media");
  const toast = useToast();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const anchor = useRef<HTMLButtonElement>(null);
  const [menu, setMenu] = useState(false);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [, startRefresh] = useTransition();

  const fail = (e: unknown) => toast.error(t(`error.${e instanceof UploadError ? e.code : "failed"}`));

  const pick = async (file: File | undefined) => {
    if (!file) return;
    try {
      setImage(await loadImage(file));
    } catch (e) {
      fail(e);
    }
  };

  const save = async (path: string | null) => {
    const result = await setProviderMedia(kind, path);
    if (!result.ok) throw new UploadError("failed");
    toast.success(t(path ? `${kind}Saved` : `${kind}Removed`));
    startRefresh(() => router.refresh());
  };

  const confirm = async (rect: { sx: number; sy: number; sw: number; sh: number }) => {
    if (!image) return;
    setBusy(true);
    try {
      const { width, height } = MEDIA_SIZE[kind];
      const path = await uploadCanvas(drawToCanvas(image, rect, width, height), kind);
      await save(path);
      URL.revokeObjectURL(image.src);
      setImage(null);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setMenu(false);
    setBusy(true);
    try {
      await save(null);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const open = () => (hasImage ? setMenu(true) : input.current?.click());
  const label = t(hasImage ? `${kind}Change` : `${kind}Add`);

  return (
    <>
      {look === "icon" ? (
        <Tooltip title={label}>
          <IconButton
            ref={anchor}
            size="small"
            onClick={open}
            disabled={busy}
            aria-label={label}
            sx={{
              bgcolor: "background.paper",
              border: 1,
              borderColor: "divider",
              boxShadow: 2,
              "&:hover": { bgcolor: "background.paper" },
              ...sx,
            }}
          >
            {busy ? <CircularProgress size={16} /> : <PhotoCameraIcon sx={{ fontSize: 18 }} />}
          </IconButton>
        </Tooltip>
      ) : (
        <Button
          ref={anchor}
          size="small"
          variant="contained"
          color="inherit"
          onClick={open}
          disabled={busy}
          startIcon={busy ? <CircularProgress size={16} /> : <AddPhotoAlternateOutlinedIcon />}
          sx={{ bgcolor: "rgba(255, 255, 255, 0.92)", color: "text.primary", boxShadow: 2, ...sx }}
        >
          {label}
        </Button>
      )}

      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          void pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <Menu open={menu} anchorEl={anchor.current} onClose={() => setMenu(false)}>
        <MenuItem
          onClick={() => {
            setMenu(false);
            input.current?.click();
          }}
        >
          <ListItemIcon>
            <AddPhotoAlternateOutlinedIcon fontSize="small" />
          </ListItemIcon>
          {t("choosePhoto")}
        </MenuItem>
        <MenuItem onClick={remove} sx={{ color: "error.main" }}>
          <ListItemIcon>
            <DeleteOutlinedIcon fontSize="small" color="error" />
          </ListItemIcon>
          {t("remove")}
        </MenuItem>
      </Menu>

      {image && (
        <ImageCropDialog
          kind={kind}
          image={image}
          busy={busy}
          onCancel={() => {
            URL.revokeObjectURL(image.src);
            setImage(null);
          }}
          onConfirm={confirm}
        />
      )}
    </>
  );
}
