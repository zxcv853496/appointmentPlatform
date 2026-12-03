import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LegalPage } from "@/components/LegalPage";
import { LEGAL } from "@/content/legal";
import type { AppLocale } from "@/i18n/config";

export async function generateMetadata(): Promise<Metadata> {
  return { title: LEGAL[(await getLocale()) as AppLocale].terms.title, alternates: { canonical: "/terms" } };
}

export default function TermsPage() {
  return <LegalPage doc="terms" />;
}
