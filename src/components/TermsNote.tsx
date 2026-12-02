import MuiLink from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

/** "By signing up / continuing you agree to the Terms and Privacy Policy." */
export async function TermsNote({ messageKey }: { messageKey: "agree" | "agreeContinue" }) {
  const t = await getTranslations("auth");
  return (
    <Typography variant="caption" color="text.secondary" component="p">
      {t.rich(messageKey, {
        terms: (chunks) => (
          <MuiLink component={Link} href="/terms" target="_blank">
            {chunks}
          </MuiLink>
        ),
        privacy: (chunks) => (
          <MuiLink component={Link} href="/privacy" target="_blank">
            {chunks}
          </MuiLink>
        ),
      })}
    </Typography>
  );
}
