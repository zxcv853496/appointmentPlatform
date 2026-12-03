import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LegalPage } from "@/components/LegalPage";
import { LEGAL } from "@/content/legal";
import type { AppLocale } from "@/i18n/config";

export async function generateMetadata(): Promise<Metadata> {
  return { title: LEGAL[(await getLocale()) as AppLocale].privacy.title, alternates: { canonical: "/privacy" } };
}

export default function PrivacyPage() {
  return <LegalPage doc="privacy" />;
}
