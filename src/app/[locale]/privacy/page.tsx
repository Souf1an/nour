import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { privacyPage } from "@/content/pages";
import { InfoArticle } from "@/features/info/info-article";
import { isLocale } from "@/i18n/locales";
import { initLocale } from "@/i18n/server";
import { alternatesFor } from "@/lib/seo";

// The shop's own contact details are fictional, so questions go to the project itself.
const CONTACT_URL = "https://github.com/Souf1an/nour/issues";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/privacy">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return {
    title: privacyPage[locale].title,
    description: privacyPage[locale].intro,
    alternates: alternatesFor(locale, "/privacy"),
  };
}

export default async function PrivacyPage({ params }: PageProps<"/[locale]/privacy">) {
  const locale = await initLocale(params);
  const t = await getTranslations("privacy");
  return (
    <div className="container-page pt-12 pb-24 lg:pt-20 lg:pb-36">
      <InfoArticle page={privacyPage[locale]} />
      <section className="mt-12 max-w-2xl">
        <h2 className="label-caps">{t("contactTitle")}</h2>
        <p className="mt-4 leading-relaxed">
          {t.rich("contactBody", {
            link: (chunks) => (
              <a href={CONTACT_URL} className="underline underline-offset-4">
                {chunks}
              </a>
            ),
          })}
        </p>
      </section>
    </div>
  );
}
