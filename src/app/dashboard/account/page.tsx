import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import { getTranslations } from "next-intl/server";
import { logout } from "@/app/auth/actions";
import { AccountCard } from "@/components/dashboard/AccountCard";
import { SubmitButton } from "@/components/form/SubmitButton";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { Notice } from "@/components/Notice";
import { PageTitle } from "@/components/PageTitle";
import { requireUser } from "@/lib/auth";
import { enabledOAuthProviders, hasPassword, lineUserIdOf, loginMethods } from "@/lib/oauth";

// Account settings (how the provider logs in), kept apart from the service settings.
export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const { error, notice } = await searchParams;
  const { supabase } = await requireUser();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  const t = await getTranslations();

  return (
    <>
      <PageTitle icon={<AccountCircleIcon />} subtitle={t("settings.account.pageSubtitle")}>
        {t("nav.account")}
      </PageTitle>
      <Notice code={error} />
      <Notice code={notice} ok />

      <Stack spacing={3}>
        {user?.email && (
          <AccountCard
            email={user.email}
            methods={loginMethods(user)}
            hasPassword={hasPassword(user)}
            lineLogin={enabledOAuthProviders().includes("line") ? { linked: !!lineUserIdOf(user) } : null}
          />
        )}

        {/* Mobile only: language and logout live in the drawer on desktop. */}
        <Card sx={{ display: { md: "none" } }}>
          <CardContent>
            <Stack spacing={2}>
              <LocaleSwitcher fullWidth />
              <form action={logout}>
                <SubmitButton fullWidth variant="outlined" color="inherit">
                  {t("common.logout")}
                </SubmitButton>
              </form>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </>
  );
}
