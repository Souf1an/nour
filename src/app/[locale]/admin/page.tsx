import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AdminGate } from "@/features/admin/admin-shell";
import { Dashboard } from "@/features/admin/dashboard";
import { isLocale } from "@/i18n/locales";
import { initLocale } from "@/i18n/server";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "admin.sections" });
  return { title: t("dashboard") };
}

export default async function Page({ params }: PageProps<"/[locale]/admin">) {
  await initLocale(params);
  return (
    <AdminGate>
      <Dashboard />
    </AdminGate>
  );
}
