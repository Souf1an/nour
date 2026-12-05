import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CategoryNav, Listing, ListingHeader } from "@/features/catalog/listing";
import { isLocale } from "@/i18n/locales";
import { initLocale } from "@/i18n/server";
import { alternatesFor } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]/shop">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "catalog" });
  return {
    title: t("shopAllTitle"),
    description: t("shopAllIntro"),
    alternates: alternatesFor(locale, "/shop"),
  };
}

export default async function ShopPage({ params, searchParams }: PageProps<"/[locale]/shop">) {
  await initLocale(params);
  const t = await getTranslations("catalog");

  return (
    <div className="container-page pb-24 lg:pb-36">
      <ListingHeader title={t("shopAllTitle")} intro={t("shopAllIntro")} nav={<CategoryNav />} />
      <Listing searchParams={searchParams} basePath="/shop" />
    </div>
  );
}
