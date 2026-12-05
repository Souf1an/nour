import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Image from "next/image";
import { aboutPage } from "@/content/pages";
import { editorialImages } from "@/content/editorial-images";
import { InfoArticle } from "@/features/info/info-article";
import { isLocale } from "@/i18n/locales";
import { initLocale } from "@/i18n/server";
import { alternatesFor } from "@/lib/seo";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return {
    title: aboutPage[locale].title,
    description: aboutPage[locale].intro,
    alternates: alternatesFor(locale, "/about"),
  };
}

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const locale = await initLocale(params);
  const t = await getTranslations("home.images");
  const image = editorialImages.spreadSmall;
  return (
    <div className="container-page grid gap-12 pt-12 pb-24 lg:grid-cols-12 lg:pt-20 lg:pb-36">
      <div className="lg:col-span-7">
        <InfoArticle page={aboutPage[locale]} />
      </div>
      <div className="relative aspect-[4/5] bg-sand lg:col-span-4 lg:col-start-9 lg:self-start">
        <Image
          src={image.src}
          alt={t(image.altKey)}
          fill
          sizes="(min-width: 1024px) 30vw, 100vw"
          className="object-cover"
        />
      </div>
    </div>
  );
}
