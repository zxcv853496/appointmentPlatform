import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import { getTranslations } from "next-intl/server";
import { joinWaitlist } from "@/app/actions/waitlist";
import { SubmitButton } from "@/components/form/SubmitButton";
import { FormTextField, ValidatedForm } from "@/components/form/ValidatedForm";

const OCCUPATIONS = ["nail", "lash", "photo", "tutor", "other"] as const;

export async function WaitlistForm() {
  const t = await getTranslations("home.waitlist");
  return (
    <ValidatedForm action={joinWaitlist} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <FormTextField name="email" type="email" label={t("email")} required autoComplete="email" />
      <FormTextField
        name="ig_handle"
        label={t("ig")}
        placeholder="@amy.nail"
        helperText={t("igHelp")}
        patternMessage="igHandle"
        slotProps={{ htmlInput: { maxLength: 31, pattern: "@?[A-Za-z0-9._]{1,30}", autoCapitalize: "none" } }}
      />
      <FormTextField name="occupation" select label={t("occupation")} defaultValue="nail" required>
        {OCCUPATIONS.map((o) => (
          <MenuItem key={o} value={o}>
            {t(`occupations.${o}`)}
          </MenuItem>
        ))}
      </FormTextField>
      <FormControlLabel control={<Checkbox name="early_bird" />} label={t("earlyBird")} />
      <SubmitButton variant="contained" size="large">
        {t("submit")}
      </SubmitButton>
    </ValidatedForm>
  );
}
