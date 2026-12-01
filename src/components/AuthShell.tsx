import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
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
    <>
      <SiteHeader />
      <Container component="main" maxWidth="xs" sx={{ py: { xs: 4, sm: 8 } }}>
        <Card>
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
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
    </>
  );
}
