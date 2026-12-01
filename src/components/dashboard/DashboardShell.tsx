"use client";

import DesignServicesIcon from "@mui/icons-material/DesignServices";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import EventNoteIcon from "@mui/icons-material/EventNote";
import LogoutIcon from "@mui/icons-material/Logout";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import SettingsIcon from "@mui/icons-material/Settings";
import AppBar from "@mui/material/AppBar";
import BottomNavigation from "@mui/material/BottomNavigation";
import BottomNavigationAction from "@mui/material/BottomNavigationAction";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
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
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { SubmitButton } from "@/components/form/SubmitButton";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";

const DRAWER_WIDTH = 248;

const NAV = [
  { href: "/dashboard", key: "bookings", Icon: EventNoteIcon },
  { href: "/dashboard/services", key: "services", Icon: DesignServicesIcon },
  { href: "/dashboard/settings", key: "settings", Icon: SettingsIcon },
] as const;

/**
 * Desktop: permanent side drawer. Mobile: top bar + bottom navigation.
 * The language switcher sits in the drawer on desktop and on the settings page on mobile.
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
  const current = [...NAV].reverse().find((n) => pathname.startsWith(n.href))?.href ?? "/dashboard";

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      {/* Desktop drawer */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: "none", md: "block" },
          width: DRAWER_WIDTH,
          flexShrink: 0,
          "& .MuiDrawer-paper": { width: DRAWER_WIDTH, boxSizing: "border-box", bgcolor: "background.paper" },
        }}
      >
        <Stack sx={{ height: "100%" }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", px: 2.5, py: 2.5 }}>
            <EventAvailableIcon color="primary" />
            <Typography sx={{ fontWeight: 800 }}>{t("brand.name")}</Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ px: 2.5, pb: 1 }} noWrap>
            {displayName}
          </Typography>
          <List sx={{ px: 1.5 }}>
            {NAV.map(({ href, key, Icon }) => (
              <ListItemButton
                key={href}
                component={Link}
                href={href}
                selected={current === href}
                sx={{ borderRadius: 2, mb: 0.5 }}
              >
                <ListItemIcon sx={{ minWidth: 40 }}>
                  <Icon color={current === href ? "primary" : undefined} />
                </ListItemIcon>
                <ListItemText primary={t(`nav.${key}`)} />
              </ListItemButton>
            ))}
            <ListItemButton component="a" href={`/${slug}`} target="_blank" sx={{ borderRadius: 2 }}>
              <ListItemIcon sx={{ minWidth: 40 }}>
                <OpenInNewIcon />
              </ListItemIcon>
              <ListItemText primary={t("nav.publicPage")} secondary={`/${slug}`} />
            </ListItemButton>
          </List>
          <Box sx={{ flex: 1 }} />
          <Divider />
          <Stack spacing={1.5} sx={{ p: 2 }}>
            <LocaleSwitcher fullWidth />
            <Box component="form" action={logoutAction}>
              <SubmitButton fullWidth color="inherit" startIcon={<LogoutIcon />}>
                {t("common.logout")}
              </SubmitButton>
            </Box>
          </Stack>
        </Stack>
      </Drawer>

      <Box sx={{ flex: 1, minWidth: 0 }}>
        {/* Mobile top bar */}
        <AppBar
          position="sticky"
          sx={{ display: { md: "none" }, bgcolor: "background.default", borderBottom: 1, borderColor: "divider" }}
        >
          <Toolbar sx={{ gap: 1 }}>
            <EventAvailableIcon color="primary" />
            <Typography sx={{ fontWeight: 800, flex: 1 }} noWrap>
              {displayName}
            </Typography>
            <IconButton component="a" href={`/${slug}`} target="_blank" aria-label={t("nav.publicPage")}>
              <OpenInNewIcon />
            </IconButton>
          </Toolbar>
        </AppBar>

        <Box component="main" sx={{ p: { xs: 2, md: 4 }, pb: { xs: 11, md: 4 }, maxWidth: 1100 }}>
          {children}
        </Box>
      </Box>

      {/* Mobile bottom navigation */}
      <Paper
        elevation={8}
        sx={{ display: { md: "none" }, position: "fixed", left: 0, right: 0, bottom: 0, zIndex: "appBar" }}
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
            />
          ))}
        </BottomNavigation>
      </Paper>
    </Box>
  );
}
