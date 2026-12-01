import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { getTranslations } from "next-intl/server";
import { joinWaitlist } from "@/app/actions/waitlist";

const OCCUPATIONS = ["nail", "lash", "photo", "tutor", "other"] as const;

export async function WaitlistForm() {
  const t = await getTranslations("home.waitlist");
  return (
    <Stack component="form" action={joinWaitlist} spacing={2}>
      <TextField name="email" type="email" label={t("email")} required autoComplete="email" />
      <TextField
        name="ig_handle"
        label={t("ig")}
        placeholder="@amy.nail"
        slotProps={{ htmlInput: { maxLength: 31 } }}
      />
      <TextField name="occupation" select label={t("occupation")} defaultValue="nail" required>
        {OCCUPATIONS.map((o) => (
          <MenuItem key={o} value={o}>
            {t(`occupations.${o}`)}
          </MenuItem>
        ))}
      </TextField>
      <FormControlLabel control={<Checkbox name="early_bird" />} label={t("earlyBird")} />
      <Button type="submit" variant="contained" size="large">
        {t("submit")}
      </Button>
    </Stack>
  );
}
