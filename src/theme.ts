"use client";

import { createTheme } from "@mui/material/styles";

// Rose primary with warm neutrals, aimed at nail / lash studios first.
export const theme = createTheme({
  cssVariables: true,
  palette: {
    mode: "light",
    primary: { main: "#c2416b", light: "#e0799b", dark: "#962a50", contrastText: "#ffffff" },
    secondary: { main: "#8a6a5c", contrastText: "#ffffff" },
    background: { default: "#fbf7f5", paper: "#ffffff" },
    text: { primary: "#2b2321", secondary: "#6f625d" },
    divider: "#eee3de",
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily:
      'system-ui, -apple-system, "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", "Segoe UI", sans-serif',
    h1: { fontSize: "2.25rem", fontWeight: 800, lineHeight: 1.25 },
    h2: { fontSize: "1.75rem", fontWeight: 700, lineHeight: 1.3 },
    h3: { fontSize: "1.35rem", fontWeight: 700 },
    h4: { fontSize: "1.15rem", fontWeight: 700 },
    h5: { fontSize: "1.05rem", fontWeight: 700 },
    button: { textTransform: "none", fontWeight: 600 },
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiCard: { defaultProps: { variant: "outlined" } },
    MuiPaper: { styleOverrides: { outlined: { borderColor: "#eee3de" } } },
    MuiTextField: { defaultProps: { fullWidth: true, size: "small" } },
    MuiChip: { styleOverrides: { root: { fontWeight: 500 } } },
    MuiAppBar: { defaultProps: { elevation: 0, color: "inherit" } },
  },
});
