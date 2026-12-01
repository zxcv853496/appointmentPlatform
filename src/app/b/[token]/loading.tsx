import Container from "@mui/material/Container";
import LinearProgress from "@mui/material/LinearProgress";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";

export default function CustomerBookingLoading() {
  return (
    <Container maxWidth="sm" sx={{ py: { xs: 3, sm: 5 } }} aria-busy>
      <LinearProgress sx={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 2000 }} />
      <Stack spacing={3}>
        <Skeleton variant="rounded" height={84} />
        <Skeleton variant="rounded" height={120} />
        <Skeleton variant="rounded" height={260} />
      </Stack>
    </Container>
  );
}
