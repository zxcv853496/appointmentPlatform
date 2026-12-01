import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Dashboard page header: icon tile, title, subtitle and an optional action on the right,
 * separated from the content by a hairline.
 */
export function PageTitle({
  children,
  subtitle,
  icon,
  action,
}: {
  children: React.ReactNode;
  subtitle?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <Stack
      direction="row"
      spacing={2}
      sx={{ alignItems: "center", mb: 3, pb: 2.5, borderBottom: 1, borderColor: "divider" }}
    >
      {icon && (
        <Box
          sx={{
            width: 48,
            height: 48,
            flexShrink: 0,
            borderRadius: 3,
            display: "grid",
            placeItems: "center",
            color: "#fff",
            background: "linear-gradient(135deg, #d6587f 0%, #a8325a 100%)",
            boxShadow: "0 8px 18px -10px rgba(150, 42, 80, 0.7)",
            "& svg": { fontSize: 26 },
          }}
        >
          {icon}
        </Box>
      )}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          variant="h2"
          component="h1"
          sx={{ fontSize: { xs: "1.4rem", md: "1.7rem" }, fontWeight: 800, letterSpacing: "0.01em" }}
        >
          {children}
        </Typography>
        {subtitle && (
          <Typography color="text.secondary" sx={{ mt: 0.25, fontSize: { xs: "0.9rem", md: "1rem" } }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
    </Stack>
  );
}

/** Card / section heading: small tinted icon tile (or a rose accent bar) + title + subtitle. */
export function SectionTitle({
  children,
  subtitle,
  icon,
}: {
  children: React.ReactNode;
  subtitle?: string;
  icon?: React.ReactNode;
}) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 2.5 }}>
      {icon ? (
        <Box
          sx={{
            width: 36,
            height: 36,
            flexShrink: 0,
            borderRadius: 2,
            display: "grid",
            placeItems: "center",
            bgcolor: "#fdf1f5",
            color: "primary.main",
            border: 1,
            borderColor: "#f5d3df",
            "& svg": { fontSize: 20 },
          }}
        >
          {icon}
        </Box>
      ) : (
        <Box sx={{ width: 4, alignSelf: "stretch", minHeight: 22, borderRadius: 2, bgcolor: "primary.main" }} />
      )}
      <Box>
        <Typography variant="h4" component="h2" sx={{ fontWeight: 800 }}>
          {children}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary">
            {subtitle}
          </Typography>
        )}
      </Box>
    </Stack>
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
        borderColor: "#d9c5bd",
        borderRadius: 3,
        bgcolor: "background.paper",
        color: "text.secondary",
      }}
    >
      <Box sx={{ color: "primary.light", "& svg": { fontSize: 44 } }}>{icon}</Box>
      <Typography sx={{ fontWeight: 700, color: "text.primary" }}>{title}</Typography>
      {body && <Typography variant="body2">{body}</Typography>}
    </Stack>
  );
}
