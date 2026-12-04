"use client";

import AddPhotoAlternateOutlinedIcon from "@mui/icons-material/AddPhotoAlternateOutlined";
import CloseIcon from "@mui/icons-material/Close";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import CircularProgress from "@mui/material/CircularProgress";
import FormHelperText from "@mui/material/FormHelperText";
import FormLabel from "@mui/material/FormLabel";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { useToast } from "@/components/toast/ToastProvider";
import { discardUploads, loadImage, resizeWhole, UploadError, uploadCanvas } from "@/lib/image-upload";
import { MAX_SERVICE_IMAGES, mediaUrl } from "@/lib/media";

/**
 * Up to three photos for a service; the first one is the cover. Photos upload as soon
 * as they're picked; the list is saved with the rest of the form (hidden image_paths).
 * `fresh` holds paths uploaded in this dialog, so they can be cleaned up if not saved.
 */
export function ServiceImagesField({
  paths,
  onChange,
  fresh,
}: {
  paths: string[];
  onChange: (paths: string[]) => void;
  fresh: React.RefObject<Set<string>>;
}) {
  const t = useTranslations("media");
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const add = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const image = await loadImage(file);
      const path = await uploadCanvas(resizeWhole(image), "service");
      URL.revokeObjectURL(image.src);
      fresh.current.add(path);
      onChange([...paths, path]);
    } catch (e) {
      toast.error(t(`error.${e instanceof UploadError ? e.code : "failed"}`));
    } finally {
      setUploading(false);
    }
  };

  const remove = (path: string) => {
    onChange(paths.filter((p) => p !== path));
    // Never saved: delete now. Saved ones are deleted by the server when the form saves.
    if (fresh.current.delete(path)) void discardUploads([path]);
  };

  const makeCover = (path: string) => onChange([path, ...paths.filter((p) => p !== path)]);

  return (
    <Box>
      <FormLabel sx={{ display: "block", mb: 1, fontSize: "0.9rem" }}>{t("servicePhotos")}</FormLabel>
      <input type="hidden" name="image_paths" value={JSON.stringify(paths)} />
      <Stack direction="row" spacing={1.5} useFlexGap sx={{ flexWrap: "wrap" }}>
        {paths.map((p, i) => (
          <Box
            key={p}
            sx={{
              position: "relative",
              width: 96,
              height: 96,
              borderRadius: 2,
              overflow: "hidden",
              border: 2,
              borderColor: i === 0 ? "primary.main" : "divider",
            }}
          >
            <Box component="img" src={mediaUrl(p)} alt="" sx={{ width: "100%", height: "100%", objectFit: "cover" }} />
            {i === 0 ? (
              <Typography
                variant="caption"
                sx={{
                  position: "absolute",
                  left: 0,
                  bottom: 0,
                  right: 0,
                  textAlign: "center",
                  bgcolor: "primary.main",
                  color: "#fff",
                  fontWeight: 700,
                  lineHeight: 1.8,
                }}
              >
                <StarIcon sx={{ fontSize: 12, verticalAlign: "-1px", mr: 0.25 }} />
                {t("cover")}
              </Typography>
            ) : (
              <Tooltip title={t("makeCover")}>
                <IconButton
                  size="small"
                  onClick={() => makeCover(p)}
                  aria-label={t("makeCover")}
                  sx={{ position: "absolute", left: 4, bottom: 4, bgcolor: "rgba(255,255,255,0.9)", "&:hover": { bgcolor: "#fff" } }}
                >
                  <StarBorderIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
            )}
            <Tooltip title={t("removePhoto")}>
              <IconButton
                size="small"
                onClick={() => remove(p)}
                aria-label={t("removePhoto")}
                sx={{ position: "absolute", right: 4, top: 4, bgcolor: "rgba(0,0,0,0.55)", color: "#fff", "&:hover": { bgcolor: "rgba(0,0,0,0.7)" } }}
              >
                <CloseIcon sx={{ fontSize: 14 }} />
              </IconButton>
            </Tooltip>
          </Box>
        ))}
        {paths.length < MAX_SERVICE_IMAGES && (
          <ButtonBase
            onClick={() => input.current?.click()}
            disabled={uploading}
            sx={{
              width: 96,
              height: 96,
              borderRadius: 2,
              border: 2,
              borderStyle: "dashed",
              borderColor: "divider",
              color: "text.secondary",
              flexDirection: "column",
              gap: 0.5,
            }}
          >
            {uploading ? <CircularProgress size={24} /> : <AddPhotoAlternateOutlinedIcon />}
            <Typography variant="caption">{t("addPhoto")}</Typography>
          </ButtonBase>
        )}
      </Stack>
      <FormHelperText>{t("servicePhotosHelp", { max: MAX_SERVICE_IMAGES })}</FormHelperText>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          void add(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </Box>
  );
}
