import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { CheckoutForm } from "@/features/checkout/checkout-form";
import { getCurrency } from "@/features/currency/get-currency";
import { isLocale } from "@/i18n/locales";
import { initLocale } from "@/i18n/server";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/checkout">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "checkout" });
  return { title: t("title"), robots: { index: false } };
}

export default async function CheckoutPage({ params }: PageProps<"/[locale]/checkout">) {
  await initLocale(params);
  const t = await getTranslations("checkout");

  return (
    <div className="container-page pt-10 pb-24 lg:pt-16 lg:pb-36">
      <h1 className="mb-12 text-display text-[clamp(2.75rem,6vw,5rem)]">{t("title")}</h1>
      <Suspense fallback={<div aria-hidden className="h-96 animate-pulse bg-sand/60" />}>
        <PricedCheckout />
      </Suspense>
    </div>
  );
}

/** Totals are shown in the visitor's currency (a cookie), so this part streams in. */
async function PricedCheckout() {
  return <CheckoutForm currency={await getCurrency()} />;
}
