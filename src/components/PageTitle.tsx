import Typography from "@mui/material/Typography";

export function PageTitle({ children }: { children: React.ReactNode }) {
  return (
    <Typography variant="h2" component="h1" sx={{ mb: 3, fontSize: { xs: "1.5rem", md: "1.75rem" } }}>
      {children}
    </Typography>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <Typography variant="h4" component="h2" sx={{ mb: 2 }}>
      {children}
    </Typography>
  );
}
