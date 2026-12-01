import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

export function PageTitle({ children, subtitle }: { children: React.ReactNode; subtitle?: string }) {
  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="h2" component="h1" sx={{ fontSize: { xs: "1.5rem", md: "1.75rem" } }}>
        {children}
      </Typography>
      {subtitle && (
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          {subtitle}
        </Typography>
      )}
    </Box>
  );
}

export function SectionTitle({ children, subtitle }: { children: React.ReactNode; subtitle?: string }) {
  return (
    <Box sx={{ mb: 2 }}>
      <Typography variant="h4" component="h2">
        {children}
      </Typography>
      {subtitle && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
          {subtitle}
        </Typography>
      )}
    </Box>
  );
}

/** Friendly placeholder for empty lists. */
export function EmptyState({ icon, title, body }: { icon: React.ReactNode; title: string; body?: string }) {
  return (
    <Stack
      spacing={1}
      sx={{
        alignItems: "center",
        textAlign: "center",
        py: 6,
        px: 2,
        border: 1,
        borderStyle: "dashed",
        borderColor: "divider",
        borderRadius: 3,
        color: "text.secondary",
      }}
    >
      <Box sx={{ color: "primary.light", "& svg": { fontSize: 44 } }}>{icon}</Box>
      <Typography sx={{ fontWeight: 700, color: "text.primary" }}>{title}</Typography>
      {body && <Typography variant="body2">{body}</Typography>}
    </Stack>
  );
}
