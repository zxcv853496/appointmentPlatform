import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

/** Centered card layout for login, sign-up and onboarding. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <Box sx={{ minHeight: "100dvh", display: "flex", flexDirection: "column", background: "linear-gradient(160deg, #fbf7f5 0%, #f8e9ef 60%, #f3dbe5 100%)" }}>
      <SiteHeader />
      <Container component="main" maxWidth="xs" sx={{ py: { xs: 4, sm: 8 } }}>
        <Card sx={{ boxShadow: "0 20px 50px -25px rgba(150, 42, 80, 0.35)", border: 0 }}>
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Avatar sx={{ bgcolor: "#fdf1f5", color: "primary.main", width: 48, height: 48, mb: 2 }}>
              <EventAvailableIcon />
            </Avatar>
            <Typography variant="h3" component="h1">
              {title}
            </Typography>
            {subtitle && (
              <Typography color="text.secondary" sx={{ mt: 0.5, mb: 3 }}>
                {subtitle}
              </Typography>
            )}
            {children}
          </CardContent>
        </Card>
        {footer && (
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", mt: 2.5 }}>
            {footer}
          </Typography>
        )}
      </Container>
      <SiteFooter />
    </Box>
  );
}
