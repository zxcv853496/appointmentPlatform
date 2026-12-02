import GoogleIcon from "@mui/icons-material/Google";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import { getTranslations } from "next-intl/server";
import { signInWithProvider } from "@/app/auth/actions";
import { SubmitButton } from "@/components/form/SubmitButton";
import { TermsNote } from "@/components/TermsNote";
import { enabledOAuthProviders } from "@/lib/oauth";

const LINE_GREEN = "#06C755";

/** Google / LINE buttons plus an "or use email" divider. Renders nothing when OAUTH_PROVIDERS is empty. */
export async function OAuthButtons() {
  const providers = enabledOAuthProviders();
  if (providers.length === 0) return null;
  const t = await getTranslations("auth");

  return (
    <>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
        {providers.includes("line") && (
          <form action={signInWithProvider}>
            <input type="hidden" name="provider" value="line" />
            <SubmitButton
              fullWidth
              size="large"
              variant="contained"
              startIcon={<LineMark />}
              sx={{ bgcolor: LINE_GREEN, color: "#fff", "&:hover": { bgcolor: "#05b34c" } }}
            >
              {t("continueWithLine")}
            </SubmitButton>
          </form>
        )}
        {providers.includes("google") && (
          <form action={signInWithProvider}>
            <input type="hidden" name="provider" value="google" />
            <SubmitButton fullWidth size="large" variant="outlined" color="inherit" startIcon={<GoogleIcon />}>
              {t("continueWithGoogle")}
            </SubmitButton>
          </form>
        )}
        {/* A first Google / LINE sign-in creates the account, so this shows on the login page too. */}
        <TermsNote messageKey="agreeContinue" />
      </Box>
      <Divider sx={{ my: 3, color: "text.secondary", typography: "body2" }}>{t("orEmail")}</Divider>
    </>
  );
}

/** Simple speech-bubble mark; MUI has no LINE icon. */
function LineMark() {
  return (
    <Box
      component="span"
      aria-hidden
      sx={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        bgcolor: "#fff",
        color: LINE_GREEN,
        borderRadius: 1,
        px: 0.5,
        fontSize: 10,
        fontWeight: 800,
        lineHeight: "16px",
      }}
    >
      LINE
    </Box>
  );
}
