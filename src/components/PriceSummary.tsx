"use client";

import { useTranslations } from "next-intl";
import type { PriceBreakdown } from "@/lib/types";

/**
 * One line such as "總金額 NT$1,200・訂金 NT$300・現場付尾款 NT$900".
 * Client component so both server and client pages can use it.
 */
export function PriceSummary({ price }: { price: PriceBreakdown }) {
  const t = useTranslations("common.priceSummary");
  const values = { total: price.total, upfront: price.upfront, balance: price.balance };
  return <>{t(price.mode, values)}</>;
}
