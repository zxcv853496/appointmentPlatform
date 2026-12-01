"use client";

import { BarChart } from "@mui/x-charts/BarChart";
import { useTranslations } from "next-intl";

// One series per chart in the brand rose: no legend needed, the card title names it.
// Thin bars with rounded ends, hairline horizontal grid, value on hover.
const SERIES_COLOR = "#c2416b";
const AXIS_TEXT = { fill: "#6f625d", fontSize: 12 };

function useMoney() {
  const t = useTranslations("common");
  return (v: number | null) => (v === null ? "" : t("price", { amount: v }));
}

/** Compact axis ticks: 0 / 1,000 / 12K. */
const compact = (v: number) => (v >= 10000 ? `${Math.round(v / 1000)}K` : v.toLocaleString("en-US"));

export function RevenueChart({ data }: { data: { label: string; revenue: number }[] }) {
  const money = useMoney();
  return (
    <BarChart
      height={260}
      dataset={data}
      xAxis={[
        {
          scaleType: "band",
          dataKey: "label",
          categoryGapRatio: 0.62,
          disableTicks: true,
          tickLabelStyle: AXIS_TEXT,
        },
      ]}
      yAxis={[{ valueFormatter: compact, disableLine: true, disableTicks: true, tickLabelStyle: AXIS_TEXT, width: 48 }]}
      series={[{ dataKey: "revenue", color: SERIES_COLOR, valueFormatter: money }]}
      grid={{ horizontal: true }}
      borderRadius={4}
      hideLegend
      margin={{ top: 16, right: 8, bottom: 4, left: 4 }}
      sx={{
        "& .MuiChartsGrid-line": { stroke: "#efe4df", strokeWidth: 1 },
        "& .MuiChartsAxis-line": { stroke: "#e6d6cf" },
      }}
    />
  );
}

export function TopServicesChart({ data }: { data: { name: string; revenue: number }[] }) {
  const money = useMoney();
  return (
    <BarChart
      height={Math.max(160, data.length * 44 + 40)}
      layout="horizontal"
      dataset={data}
      yAxis={[
        {
          scaleType: "band",
          dataKey: "name",
          categoryGapRatio: 0.45,
          disableLine: true,
          disableTicks: true,
          tickLabelStyle: { ...AXIS_TEXT, fill: "#2b2321" },
          width: 110,
        },
      ]}
      xAxis={[{ valueFormatter: compact, disableLine: true, disableTicks: true, tickLabelStyle: AXIS_TEXT }]}
      series={[{ dataKey: "revenue", color: SERIES_COLOR, valueFormatter: money }]}
      grid={{ vertical: true }}
      borderRadius={4}
      hideLegend
      margin={{ top: 8, right: 16, bottom: 4, left: 4 }}
      sx={{ "& .MuiChartsGrid-line": { stroke: "#efe4df", strokeWidth: 1 } }}
    />
  );
}
