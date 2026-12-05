import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { getCurrency } from "@/features/currency/get-currency";
import { WishlistView } from "@/features/wishlist/wishlist-view";
import { isLocale } from "@/i18n/locales";
import { initLocale } from "@/i18n/server";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/wishlist">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "wishlist" });
  return { title: t("title"), robots: { index: false } };
}

export default async function WishlistPage({ params }: PageProps<"/[locale]/wishlist">) {
  await initLocale(params);
  const t = await getTranslations("wishlist");
  return (
    <div className="container-page pt-10 pb-24 lg:pt-16 lg:pb-36">
      <h1 className="mb-10 text-display text-[clamp(2.75rem,6vw,5rem)]">{t("title")}</h1>
      <Suspense fallback={<div aria-hidden className="h-80 animate-pulse bg-sand/60" />}>
        <PricedWishlist />
      </Suspense>
    </div>
  );
}

/** Prices depend on the currency cookie, so this part streams in after the shell. */
async function PricedWishlist() {
  return <WishlistView currency={await getCurrency()} />;
}
