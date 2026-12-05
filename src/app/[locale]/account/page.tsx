import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AccountView } from "@/features/auth/account-view";
import { isLocale } from "@/i18n/locales";
import { initLocale } from "@/i18n/server";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/account">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("eyebrow"), robots: { index: false } };
}

export default async function AccountPage({ params }: PageProps<"/[locale]/account">) {
  await initLocale(params);
  return (
    <div className="container-page pt-10 pb-24 lg:pt-16 lg:pb-36">
      <AccountView />
    </div>
  );
}
