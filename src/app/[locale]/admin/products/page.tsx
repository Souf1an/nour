import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AdminGate } from "@/features/admin/admin-shell";
import { ProductsAdmin } from "@/features/admin/products-admin";
import { isLocale } from "@/i18n/locales";
import { initLocale } from "@/i18n/server";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin/products">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "admin.sections" });
  return { title: t("products") };
}

export default async function Page({ params }: PageProps<"/[locale]/admin/products">) {
  await initLocale(params);
  return (
    <AdminGate>
      <Suspense fallback={<div aria-hidden className="h-96 animate-pulse bg-sand/60" />}>
        <ProductsAdmin />
      </Suspense>
    </AdminGate>
  );
}
