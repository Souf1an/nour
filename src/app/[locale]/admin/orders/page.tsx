import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AdminGate } from "@/features/admin/admin-shell";
import { OrdersAdmin } from "@/features/admin/orders-admin";
import { isLocale } from "@/i18n/locales";
import { initLocale } from "@/i18n/server";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/orders">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "admin.sections" });
  return { title: t("orders") };
}

export default async function Page({ params }: PageProps<"/[locale]/admin/orders">) {
  await initLocale(params);
  return (
    <AdminGate>
      <Suspense fallback={<div aria-hidden className="h-96 animate-pulse bg-sand/60" />}>
        <OrdersAdmin />
      </Suspense>
    </AdminGate>
  );
}
