import Grid from "@mui/material/Grid";
import LinearProgress from "@mui/material/LinearProgress";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";

// Shown inside the dashboard shell while a dashboard page loads.
export default function DashboardLoading() {
  return (
    <Stack spacing={3} aria-busy>
      <LinearProgress sx={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 2000 }} />
      <Skeleton variant="text" width={180} height={44} />
      <Grid container spacing={2}>
        {[0, 1, 2].map((i) => (
          <Grid key={i} size={{ xs: i === 2 ? 12 : 6, md: 4 }}>
            <Skeleton variant="rounded" height={96} />
          </Grid>
        ))}
      </Grid>
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} variant="rounded" height={88} />
      ))}
    </Stack>
  );
}
