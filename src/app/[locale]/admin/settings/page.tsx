import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AdminGate } from "@/features/admin/admin-shell";
import { SettingsAdmin } from "@/features/admin/settings-admin";
import { isLocale } from "@/i18n/locales";
import { initLocale } from "@/i18n/server";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/settings">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "admin.sections" });
  return { title: t("settings") };
}

export default async function Page({ params }: PageProps<"/[locale]/admin/settings">) {
  await initLocale(params);
  return (
    <AdminGate>
      <SettingsAdmin />
    </AdminGate>
  );
}
