import Chip, { type ChipProps } from "@mui/material/Chip";
import { getTranslations } from "next-intl/server";
import type { BookingStatus } from "@/lib/types";

const COLOR: Record<BookingStatus, ChipProps["color"]> = {
  pending_payment: "warning",
  payment_reported: "info",
  confirmed: "success",
  completed: "default",
  no_show: "error",
  cancelled: "default",
};

export async function StatusChip({ status }: { status: BookingStatus }) {
  const t = await getTranslations("status");
  return (
    <Chip
      label={t(status)}
      color={COLOR[status]}
      size="small"
      variant={status === "cancelled" || status === "completed" ? "outlined" : "filled"}
    />
  );
}
