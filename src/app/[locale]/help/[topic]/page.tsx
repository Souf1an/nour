import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import {
  contactDetails,
  helpPages,
  helpTopics,
  isHelpTopic,
  type HelpTopic,
} from "@/content/pages";
import { shippingZones } from "@/data";
import { SizeTable } from "@/features/catalog/size-table";
import { InfoArticle } from "@/features/info/info-article";
import { isLocale, type Locale } from "@/i18n/locales";
import { initLocale } from "@/i18n/server";
import { formatMoney } from "@/lib/pricing";
import { alternatesFor } from "@/lib/seo";

export function generateStaticParams() {
  return helpTopics.map((topic) => ({ topic }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/help/[topic]">): Promise<Metadata> {
  const { locale, topic } = await params;
  if (!isLocale(locale) || !isHelpTopic(topic)) return {};
  const page = helpPages[topic][locale];
  return {
    title: page.title,
    description: page.intro,
    alternates: alternatesFor(locale, `/help/${topic}`),
  };
}

/** Same shape as the product page: a URL-independent shell, the topic inside Suspense. */
export default function HelpPage({ params }: PageProps<"/[locale]/help/[topic]">) {
  return (
    <Suspense fallback={<div aria-hidden className="h-96 max-w-2xl animate-pulse bg-sand/60" />}>
      <HelpContent params={params} />
    </Suspense>
  );
}

async function HelpContent({ params }: { params: PageProps<"/[locale]/help/[topic]">["params"] }) {
  const locale = await initLocale(params);
  const { topic } = await params;
  if (!isHelpTopic(topic)) notFound();
  return (
    <InfoArticle page={helpPages[topic][locale]}>
      <TopicExtra topic={topic} locale={locale} />
    </InfoArticle>
  );
}

async function TopicExtra({ topic, locale }: { topic: HelpTopic; locale: Locale }) {
  const t = await getTranslations("help");
  const mad = (amount: number) => formatMoney(amount, "MAD", locale);

  if (topic === "shipping") {
    return (
      <div className="mt-12 overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="mb-3 text-start label-caps">{t("rates")}</caption>
          <thead>
            <tr className="border-b border-ink">
              <th scope="col" className="py-2 text-start font-medium">
                {t("zone")}
              </th>
              <th scope="col" className="py-2 text-end font-medium">
                {t("cost")}
              </th>
              <th scope="col" className="py-2 text-end font-medium">
                {t("freeOver")}
              </th>
              <th scope="col" className="py-2 text-end font-medium">
                {t("cod")}
              </th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {shippingZones.map((zone) => (
              <tr key={zone.code} className="border-b border-line">
                <th scope="row" className="py-3 text-start font-normal">
                  {zone.name[locale]}
                </th>
                <td className="py-3 text-end">{mad(zone.rate)}</td>
                <td className="py-3 text-end">
                  {zone.freeOver === null ? "–" : mad(zone.freeOver)}
                </td>
                <td className="py-3 text-end">{zone.codEnabled ? t("yes") : t("no")}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-muted-foreground">{t("ratesNote")}</p>
      </div>
    );
  }

  if (topic === "size-guide") {
    const st = await getTranslations("sizeGuide");
    return (
      <div className="mt-12 space-y-12">
        {(["tops", "bottoms"] as const).map((kind) => (
          <section key={kind}>
            <h2 className="mb-4 text-display text-3xl">{st(kind)}</h2>
            <SizeTable kind={kind} />
          </section>
        ))}
      </div>
    );
  }

  if (topic === "contact") {
    return (
      <dl className="mt-12 grid gap-8 border-y border-line py-8 text-sm sm:grid-cols-3">
        <div>
          <dt className="label-caps text-muted-foreground">{t("email")}</dt>
          <dd className="mt-2" dir="ltr">
            <span className="inline-block">{contactDetails.email}</span>
          </dd>
        </div>
        <div>
          <dt className="label-caps text-muted-foreground">{t("phone")}</dt>
          <dd className="mt-2">
            <span dir="ltr" className="inline-block">
              {contactDetails.phone}
            </span>
          </dd>
        </div>
        <div>
          <dt className="label-caps text-muted-foreground">{t("address")}</dt>
          <dd className="mt-2">
            {contactDetails.address.map((line) => (
              <span key={line} className="block" dir="ltr">
                {line}
              </span>
            ))}
            <span className="block">{contactDetails.country[locale]}</span>
          </dd>
        </div>
      </dl>
    );
  }

  return null;
}
