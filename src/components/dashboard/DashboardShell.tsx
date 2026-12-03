"use client";

import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import DashboardIcon from "@mui/icons-material/Dashboard";
import DesignServicesIcon from "@mui/icons-material/DesignServices";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import EventNoteIcon from "@mui/icons-material/EventNote";
import FeedbackOutlinedIcon from "@mui/icons-material/FeedbackOutlined";
import LogoutIcon from "@mui/icons-material/Logout";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import SettingsIcon from "@mui/icons-material/Settings";
import AppBar from "@mui/material/AppBar";
import Avatar from "@mui/material/Avatar";
import BottomNavigation from "@mui/material/BottomNavigation";
import BottomNavigationAction from "@mui/material/BottomNavigationAction";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { FeedbackDialog } from "@/components/dashboard/FeedbackDialog";
import { SubmitButton } from "@/components/form/SubmitButton";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";

const DRAWER_WIDTH = 256;
// Deep plum side bar / top bar, so the rose accent and white cards stand out.
const SIDEBAR_BG = "linear-gradient(180deg, #3d2230 0%, #2a1820 100%)";
const ROSE = "#e0799b";

const NAV = [
  { href: "/dashboard", key: "overview", Icon: DashboardIcon },
  { href: "/dashboard/bookings", key: "bookings", Icon: EventNoteIcon },
  { href: "/dashboard/services", key: "services", Icon: DesignServicesIcon },
  { href: "/dashboard/settings", key: "settings", Icon: SettingsIcon },
  { href: "/dashboard/account", key: "account", Icon: AccountCircleIcon },
] as const;

/** Light-on-dark styling for the controls at the bottom of the side bar. */
const darkControls = {
  "& .MuiButton-outlined": {
    color: "#fff",
    borderColor: alpha("#fff", 0.25),
    backgroundColor: alpha("#fff", 0.06),
    "&:hover": { borderColor: alpha("#fff", 0.45), backgroundColor: alpha("#fff", 0.12) },
  },
  "& .MuiButton-text": { color: alpha("#fff", 0.8), "&:hover": { backgroundColor: alpha("#fff", 0.08) } },
};

/**
 * Desktop: permanent side drawer. Mobile: top bar + bottom navigation.
 * The language switcher and logout sit in the drawer on desktop and on the account page on mobile.
 */
export function DashboardShell({
  displayName,
  slug,
  logoutAction,
  children,
}: {
  displayName: string;
  slug: string;
  logoutAction: () => Promise<void>;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const t = useTranslations();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const current =
    [...NAV].reverse().find((n) => (n.href === "/dashboard" ? pathname === n.href : pathname.startsWith(n.href)))
      ?.href ?? "/dashboard";

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      {/* Desktop drawer */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: "none", md: "block" },
          width: DRAWER_WIDTH,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: DRAWER_WIDTH,
            boxSizing: "border-box",
            background: SIDEBAR_BG,
            color: "#fff",
            border: 0,
          },
        }}
      >
        <Stack sx={{ height: "100%" }}>
          {/* Brand links back to the home page. */}
          <Stack
            component={Link}
            href="/"
            direction="row"
            spacing={1}
            sx={{
              alignItems: "center",
              px: 2.5,
              pt: 3,
              pb: 2.5,
              color: "#fff",
              textDecoration: "none",
              "&:hover": { color: ROSE },
            }}
          >
            <EventAvailableIcon sx={{ color: ROSE }} />
            <Typography sx={{ fontWeight: 800, color: "inherit", fontSize: "1.1rem" }}>{t("brand.name")}</Typography>
          </Stack>

          {/* Provider */}
          <Stack
            direction="row"
            spacing={1.5}
            sx={{ mx: 2, mb: 2, p: 1.5, borderRadius: 2, bgcolor: alpha("#fff", 0.07), alignItems: "center" }}
          >
            <Avatar sx={{ width: 36, height: 36, bgcolor: ROSE, color: "#2a1820", fontWeight: 800 }}>
              {displayName.slice(0, 1)}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 700, fontSize: "0.95rem" }} noWrap>
                {displayName}
              </Typography>
              <Typography variant="caption" sx={{ color: alpha("#fff", 0.6) }} noWrap component="p">
                /{slug}
              </Typography>
            </Box>
          </Stack>

          <List sx={{ px: 1.5 }}>
            {NAV.map(({ href, key, Icon }) => {
              const selected = current === href;
              return (
                <ListItemButton
                  key={href}
                  component={Link}
                  href={href}
                  selected={selected}
                  sx={{
                    borderRadius: 2,
                    mb: 0.5,
                    color: selected ? "#fff" : alpha("#fff", 0.72),
                    "&:hover": { bgcolor: alpha("#fff", 0.08) },
                    "&.Mui-selected": {
                      bgcolor: alpha(ROSE, 0.22),
                      boxShadow: `inset 3px 0 0 ${ROSE}`,
                      "&:hover": { bgcolor: alpha(ROSE, 0.3) },
                    },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 40, color: selected ? ROSE : "inherit" }}>
                    <Icon />
                  </ListItemIcon>
                  <ListItemText primary={t(`nav.${key}`)} slotProps={{ primary: { sx: { fontWeight: selected ? 700 : 500 } } }} />
                </ListItemButton>
              );
            })}
            <ListItemButton
              component="a"
              href={`/${slug}`}
              target="_blank"
              sx={{ borderRadius: 2, color: alpha("#fff", 0.72), "&:hover": { bgcolor: alpha("#fff", 0.08) } }}
            >
              <ListItemIcon sx={{ minWidth: 40, color: "inherit" }}>
                <OpenInNewIcon />
              </ListItemIcon>
              <ListItemText primary={t("nav.publicPage")} />
            </ListItemButton>
            <ListItemButton
              onClick={() => setFeedbackOpen(true)}
              sx={{ borderRadius: 2, color: alpha("#fff", 0.72), "&:hover": { bgcolor: alpha("#fff", 0.08) } }}
            >
              <ListItemIcon sx={{ minWidth: 40, color: "inherit" }}>
                <FeedbackOutlinedIcon />
              </ListItemIcon>
              <ListItemText primary={t("nav.feedback")} />
            </ListItemButton>
          </List>

          <Box sx={{ flex: 1 }} />
          <Stack spacing={1.5} sx={{ p: 2, borderTop: 1, borderColor: alpha("#fff", 0.1), ...darkControls }}>
            <LocaleSwitcher fullWidth />
            <Box component="form" action={logoutAction}>
              <SubmitButton fullWidth variant="text" startIcon={<LogoutIcon />}>
                {t("common.logout")}
              </SubmitButton>
            </Box>
          </Stack>
        </Stack>
      </Drawer>

      <Box sx={{ flex: 1, minWidth: 0 }}>
        {/* Mobile top bar */}
        <AppBar position="sticky" sx={{ display: { md: "none" }, background: SIDEBAR_BG, color: "#fff" }}>
          <Toolbar sx={{ gap: 1 }}>
            <IconButton component={Link} href="/" edge="start" aria-label={t("nav.home")} sx={{ color: ROSE }}>
              <EventAvailableIcon />
            </IconButton>
            <Typography sx={{ fontWeight: 800, flex: 1 }} noWrap>
              {displayName}
            </Typography>
            <IconButton aria-label={t("nav.feedback")} onClick={() => setFeedbackOpen(true)} sx={{ color: "#fff" }}>
              <FeedbackOutlinedIcon />
            </IconButton>
            <IconButton
              component="a"
              href={`/${slug}`}
              target="_blank"
              aria-label={t("nav.publicPage")}
              sx={{ color: "#fff" }}
            >
              <OpenInNewIcon />
            </IconButton>
          </Toolbar>
        </AppBar>

        <Box component="main" sx={{ p: { xs: 2, md: 4 }, pb: { xs: 11, md: 5 }, maxWidth: 1200, mx: "auto" }}>
          {children}
        </Box>
      </Box>

      {/* Mobile bottom navigation */}
      <Paper
        elevation={0}
        sx={{
          display: { md: "none" },
          position: "fixed",
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: "appBar",
          borderTop: 1,
          borderColor: "divider",
        }}
      >
        <BottomNavigation showLabels value={current}>
          {NAV.map(({ href, key, Icon }) => (
            <BottomNavigationAction
              key={href}
              value={href}
              label={t(`nav.${key}`)}
              icon={<Icon />}
              component={Link}
              href={href}
              sx={{ minWidth: 0, px: 0.5 }}
            />
          ))}
        </BottomNavigation>
      </Paper>

      <FeedbackDialog open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </Box>
  );
}
