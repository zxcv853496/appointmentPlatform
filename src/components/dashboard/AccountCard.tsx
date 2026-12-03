import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { getTranslations } from "next-intl/server";
import {
  linkGoogleLogin,
  linkLineLogin,
  savePassword,
  unlinkGoogleLogin,
  unlinkLineLogin,
} from "@/app/auth/actions";
import { SubmitButton } from "@/components/form/SubmitButton";
import { FormTextField, ValidatedForm } from "@/components/form/ValidatedForm";
import { SectionTitle } from "@/components/PageTitle";
import type { LoginMethod, OAuthKey } from "@/lib/oauth";

const LINK_ACTIONS = {
  google: { link: linkGoogleLogin, unlink: unlinkGoogleLogin },
  line: { link: linkLineLogin, unlink: unlinkLineLogin },
} satisfies Record<OAuthKey, { link: () => Promise<void>; unlink: () => Promise<void> }>;

/**
 * Login email, linked login methods, linking Google / LINE sign-in, and set / change
 * password. providers: the sign-in providers turned on (OAUTH_PROVIDERS).
 */
export async function AccountCard({
  email,
  methods,
  hasPassword,
  providers,
}: {
  email: string;
  methods: LoginMethod[];
  hasPassword: boolean;
  providers: OAuthKey[];
}) {
  const t = await getTranslations("settings.account");

  return (
    <Card>
      <CardContent sx={{ p: { xs: 2, md: 3 } }}>
        <SectionTitle icon={<AccountCircleIcon />} subtitle={t("subtitle")}>
          {t("title")}
        </SectionTitle>

        <Stack spacing={2}>
          <Box>
            <Typography variant="body2" color="text.secondary">
              {t("email")}
            </Typography>
            <Typography sx={{ fontWeight: 700, wordBreak: "break-all" }}>{email}</Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
              {t("methods")}
            </Typography>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
              {methods.map((m) => (
                <Chip key={m} label={t(`method.${m}`)} size="small" />
              ))}
            </Stack>
          </Box>

          {providers.map((p) => {
            const linked = methods.includes(p);
            return (
              <Box key={p}>
                <Typography sx={{ fontWeight: 700 }}>{t(`link.${p}.title`)}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  {linked ? t(`link.${p}.linkedHelp`) : t(`link.${p}.help`)}
                </Typography>
                <form action={linked ? LINK_ACTIONS[p].unlink : LINK_ACTIONS[p].link}>
                  <SubmitButton variant="outlined" color={linked ? "inherit" : "primary"}>
                    {linked ? t(`link.${p}.unlink`) : t(`link.${p}.link`)}
                  </SubmitButton>
                </form>
              </Box>
            );
          })}

          <ValidatedForm
            action={savePassword}
            checks={["passwordMatch"]}
            sx={{ display: "flex", flexDirection: "column", gap: 2, maxWidth: 420 }}
          >
            <Typography sx={{ fontWeight: 700 }}>{hasPassword ? t("changeTitle") : t("setTitle")}</Typography>
            {!hasPassword && (
              <Typography variant="body2" color="text.secondary">
                {t("setHelp")}
              </Typography>
            )}
            {hasPassword && (
              <FormTextField
                name="current_password"
                type="password"
                label={t("currentPassword")}
                required
                autoComplete="current-password"
              />
            )}
            <FormTextField
              name="password"
              type="password"
              label={t("newPassword")}
              required
              autoComplete="new-password"
              helperText={t("passwordHelp")}
              slotProps={{ htmlInput: { minLength: 8 } }}
            />
            <FormTextField
              name="password_confirm"
              type="password"
              label={t("confirmPassword")}
              required
              autoComplete="new-password"
            />
            <SubmitButton variant="outlined" sx={{ alignSelf: "flex-start" }}>
              {hasPassword ? t("changeButton") : t("setButton")}
            </SubmitButton>
          </ValidatedForm>
        </Stack>
      </CardContent>
    </Card>
  );
}
