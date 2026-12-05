import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AdminGate } from "@/features/admin/admin-shell";
import { ReviewsAdmin } from "@/features/admin/reviews-admin";
import { isLocale } from "@/i18n/locales";
import { initLocale } from "@/i18n/server";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/reviews">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "admin.sections" });
  return { title: t("reviews") };
}

export default async function Page({ params }: PageProps<"/[locale]/admin/reviews">) {
  await initLocale(params);
  return (
    <AdminGate>
      <ReviewsAdmin />
    </AdminGate>
  );
}
