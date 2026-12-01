import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import LinearProgress from "@mui/material/LinearProgress";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";

export default function BookingPageLoading() {
  return (
    <Box aria-busy>
      <LinearProgress sx={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 2000 }} />
      <Box sx={{ bgcolor: "#f8e9ef" }}>
        <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
          <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
            <Skeleton variant="circular" width={56} height={56} />
            <Box>
              <Skeleton variant="text" width={220} height={40} />
              <Skeleton variant="text" width={160} />
            </Box>
          </Stack>
        </Container>
      </Box>
      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
        <Grid container spacing={5}>
          <Grid size={{ xs: 12, md: 7 }}>
            <Stack spacing={1.5}>
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} variant="rounded" height={84} />
              ))}
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, md: 5 }}>
            <Skeleton variant="rounded" height={240} />
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}
