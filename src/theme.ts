"use client";

import { alpha, createTheme } from "@mui/material/styles";

const TEXT = "#2b2321";
// Warm borders a step darker than the page, so cards, tables and inputs have visible edges.
const BORDER = "#e6d6cf";
const INPUT_BORDER = "#d9c5bd";
const TABLE_HEAD = "#f6ece8";
// Main colours used for the soft "outlined" button fill.
const PALETTE: Record<string, string> = {
  primary: "#c2416b",
  secondary: "#8a6a5c",
  error: "#d32f2f",
  warning: "#ed6c02",
  info: "#0288d1",
  success: "#2e7d32",
};

// Rose primary with warm neutrals, aimed at nail / lash studios first.
export const theme = createTheme({
  cssVariables: true,
  palette: {
    mode: "light",
    primary: { main: "#c2416b", light: "#e0799b", dark: "#962a50", contrastText: "#ffffff" },
    secondary: { main: "#8a6a5c", contrastText: "#ffffff" },
    background: { default: "#fbf7f5", paper: "#ffffff" },
    text: { primary: "#2b2321", secondary: "#6f625d" },
    divider: BORDER,
  },
  shape: { borderRadius: 12 },
  typography: {
    // Variables come from next/font in app/layout.tsx; the rest is a fallback while fonts load.
    fontFamily:
      'var(--font-inter), var(--font-noto-tc), "PingFang TC", "Microsoft JhengHei", system-ui, -apple-system, sans-serif',
    h1: { fontSize: "2.25rem", fontWeight: 800, lineHeight: 1.25, letterSpacing: "-0.01em" },
    h2: { fontSize: "1.75rem", fontWeight: 700, lineHeight: 1.3, letterSpacing: "-0.005em" },
    h3: { fontSize: "1.35rem", fontWeight: 700, lineHeight: 1.35 },
    h4: { fontSize: "1.15rem", fontWeight: 700, lineHeight: 1.4 },
    h5: { fontSize: "1.05rem", fontWeight: 700, lineHeight: 1.4 },
    body1: { lineHeight: 1.7 },
    body2: { lineHeight: 1.6 },
    button: { textTransform: "none", fontWeight: 600, letterSpacing: "0.01em" },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          WebkitFontSmoothing: "antialiased",
          MozOsxFontSmoothing: "grayscale",
          textRendering: "optimizeLegibility",
          // Even-width digits so prices and counts line up.
          fontVariantNumeric: "tabular-nums",
          // Column layout so SiteFooter can sit at the bottom of short pages.
          display: "flex",
          flexDirection: "column",
          minHeight: "100dvh",
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        // "outlined" renders as a soft tinted fill with a matching border, not a transparent box.
        outlined: ({ ownerState }) => {
          const color = ownerState.color && ownerState.color !== "inherit" ? ownerState.color : null;
          const main = color ? (PALETTE[color] ?? PALETTE.primary) : TEXT;
          return {
            border: `1px solid ${alpha(main, color ? 0.45 : 0.22)}`,
            backgroundColor: alpha(main, color ? 0.09 : 0.06),
            color: color ? undefined : TEXT,
            "&:hover": {
              border: `1px solid ${alpha(main, color ? 0.7 : 0.4)}`,
              backgroundColor: alpha(main, color ? 0.17 : 0.12),
            },
            "&.Mui-disabled": { border: `1px solid ${alpha(TEXT, 0.12)}`, backgroundColor: alpha(TEXT, 0.05) },
          };
        },
      },
    },
    MuiCard: { defaultProps: { variant: "outlined" } },
    MuiPaper: { styleOverrides: { outlined: { borderColor: BORDER } } },
    MuiTextField: { defaultProps: { fullWidth: true, size: "small" } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { backgroundColor: "#fff" },
        notchedOutline: { borderColor: INPUT_BORDER },
      },
    },
    // Solid header row and visible row lines for every table.
    MuiTableCell: {
      styleOverrides: {
        root: { borderBottom: `1px solid ${BORDER}` },
        head: {
          backgroundColor: TABLE_HEAD,
          color: "#5c4d48",
          fontWeight: 700,
          fontSize: "0.85rem",
          borderBottom: `1px solid ${INPUT_BORDER}`,
          whiteSpace: "nowrap",
        },
      },
    },
    MuiTableRow: { styleOverrides: { root: { "&:last-child > td": { borderBottom: 0 } } } },
    MuiToggleButton: { styleOverrides: { root: { borderColor: INPUT_BORDER } } },
    MuiDialogTitle: { styleOverrides: { root: { fontWeight: 700 } } },
    MuiAccordion: { styleOverrides: { root: { borderColor: BORDER } } },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 500 },
        // Same idea for outlined chips (unselected filters, finished statuses).
        outlined: { border: `1px solid ${alpha(TEXT, 0.2)}`, backgroundColor: alpha(TEXT, 0.06) },
        clickable: { "&.MuiChip-outlined:hover": { backgroundColor: alpha(TEXT, 0.1) } },
      },
    },
    MuiAppBar: { defaultProps: { elevation: 0, color: "inherit" } },
  },
});
