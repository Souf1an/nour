import { ArrowRightIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { CrescentMark } from "@/components/brand/logo";
import { buttonVariants } from "@/components/ui/button";
import { editorialImages } from "@/content/editorial-images";
import { products } from "@/data";
import { getPriceFormatter } from "@/features/catalog/pricing";
import { ProductCard, ProductGrid, ProductGridSkeleton } from "@/features/catalog/product-card";
import { sortProducts } from "@/lib/catalog-query";
import { JsonLd } from "@/components/seo/json-ld";
import { Link } from "@/i18n/navigation";
import { organizationJsonLd } from "@/lib/structured-data";
import { initLocale } from "@/i18n/server";
import { isLocale } from "@/i18n/locales";
import { alternatesFor } from "@/lib/seo";

// Title and description come from the locale layout.
export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { alternates: alternatesFor(locale, "") } : {};
}

const categories = ["outerwear", "knitwear", "shirts", "trousers", "accessories"] as const;
const values = ["fibres", "runs", "delivery"] as const;

/** Featured pieces, newest first; four on desktop. */
async function FeaturedProducts() {
  const { format } = await getPriceFormatter();
  const featured = sortProducts(
    products.filter((p) => p.featured && p.status === "active"),
    "newest",
  ).slice(0, 4);
  return (
    <ProductGrid>
      {featured.map((product) => (
        <li key={product.slug}>
          <ProductCard product={product} format={format} />
        </li>
      ))}
    </ProductGrid>
  );
}

/**
 * Editorial home page: full-bleed hero, asymmetric magazine spread, category strip,
 * featured products, an ink statement band, and the house values.
 */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const locale = await initLocale(params);
  const t = await getTranslations("home");
  const tMeta = await getTranslations("meta");
  const tNav = await getTranslations("nav");
  const img = editorialImages;

  return (
    <>
      <JsonLd data={organizationJsonLd(locale, tMeta("description"))} />
      {/* ── Hero: full-bleed photograph, oversized headline ── */}
      <section className="relative isolate flex h-[calc(100svh-var(--header-height)-2.25rem)] min-h-[36rem] items-end overflow-hidden bg-ink text-paper">
        <Image
          src={img.hero.src}
          alt={t(`images.${img.hero.altKey}`)}
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover"
          style={{ objectPosition: img.hero.focus }}
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/85 via-ink/40 via-45% to-ink/0"
        />
        <div className="container-page pb-10 sm:pb-14 lg:pb-16">
          <p className="label-caps text-paper/80">{t("heroEyebrow")}</p>
          <h1 className="mt-5 max-w-[14ch] text-display text-[clamp(3.25rem,9.5vw,9rem)]">
            {t("heroTitle")}
          </h1>
          <div className="mt-8 flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
            <p className="max-w-sm text-[0.9375rem] leading-relaxed text-paper/85">
              {t("heroBody")}
            </p>
            <Link
              href="/shop"
              className={buttonVariants({
                size: "xl",
                variant: "inverse",
                className: "self-start",
              })}
            >
              {t("heroCta")}
              <ArrowRightIcon aria-hidden className="size-4 rtl:rotate-180" strokeWidth={1.5} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Collection spread: asymmetric, magazine-style ── */}
      <section className="container-page grid gap-x-8 gap-y-14 pt-20 pb-16 md:grid-cols-12 lg:pt-32 lg:pb-24">
        <figure className="reveal md:col-span-7">
          <div className="relative aspect-[4/5] overflow-hidden bg-sand">
            <Image
              src={img.spreadLarge.src}
              alt={t(`images.${img.spreadLarge.altKey}`)}
              fill
              sizes="(min-width: 768px) 58vw, 100vw"
              className="object-cover"
            />
          </div>
          <figcaption className="mt-4 flex gap-4 label-caps text-muted-foreground">
            <span className="tabular-nums">01</span>
            <span>{t("spreadCaptionLarge")}</span>
          </figcaption>
        </figure>

        <div className="flex flex-col md:col-span-5 md:col-start-8">
          <div className="reveal md:pt-16">
            <p className="label-caps text-muted-foreground">{t("spreadEyebrow")}</p>
            <blockquote className="mt-6 text-display text-[clamp(2.75rem,5.5vw,5rem)]">
              {t("spreadQuote")}
            </blockquote>
            <p className="mt-8 max-w-sm text-[0.9375rem] leading-relaxed text-muted-foreground">
              {t("spreadBody")}
            </p>
            <Link
              href="/shop?sort=newest"
              className="mt-8 inline-flex items-center gap-2 link-underline pb-1 label-caps"
            >
              {t("spreadCta")}
              <ArrowRightIcon aria-hidden className="size-3.5 rtl:rotate-180" strokeWidth={1.5} />
            </Link>
          </div>
          <figure className="mt-16 w-3/5 reveal self-end md:mt-auto">
            <div className="relative aspect-[3/4] overflow-hidden bg-sand">
              <Image
                src={img.spreadSmall.src}
                alt={t(`images.${img.spreadSmall.altKey}`)}
                fill
                sizes="(min-width: 768px) 25vw, 60vw"
                className="object-cover"
              />
            </div>
            <figcaption className="mt-4 flex gap-4 label-caps text-muted-foreground">
              <span className="tabular-nums">02</span>
              <span>{t("spreadCaptionSmall")}</span>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ── The edit: featured pieces (prices stream in with the currency cookie) ── */}
      <section aria-labelledby="edit-title" className="pb-20 lg:pb-28">
        <div className="container-page flex items-end justify-between gap-6">
          <div>
            <p className="label-caps text-muted-foreground">{t("editEyebrow")}</p>
            <h2 id="edit-title" className="mt-3 text-display text-[clamp(2.25rem,4vw,3.5rem)]">
              {t("editTitle")}
            </h2>
          </div>
          <Link href="/shop" className="shrink-0 link-underline pb-1 label-caps">
            {tNav("shopAll")}
          </Link>
        </div>
        <div className="container-page mt-10">
          <Suspense fallback={<ProductGridSkeleton count={4} />}>
            <FeaturedProducts />
          </Suspense>
        </div>
      </section>

      {/* ── Category strip: swipeable on mobile, five columns on desktop ── */}
      <section aria-labelledby="categories-title" className="pb-28 lg:pb-44">
        <div className="container-page flex items-end justify-between gap-6">
          <h2 id="categories-title" className="text-display text-[clamp(2.25rem,4vw,3.5rem)]">
            {t("categoriesTitle")}
          </h2>
          <Link href="/shop" className="shrink-0 link-underline pb-1 label-caps">
            {tNav("shopAll")}
          </Link>
        </div>
        <ul className="mt-10 flex snap-x snap-mandatory scroll-ps-4 [scrollbar-width:none] gap-3 overflow-x-auto px-4 sm:scroll-ps-6 sm:px-6 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-10">
          {categories.map((key, i) => {
            const image = img[key];
            return (
              <li key={key} className="w-[72vw] shrink-0 snap-start sm:w-[42vw] lg:w-auto">
                <Link
                  href={`/c/${key}`}
                  className="group relative block aspect-[3/4] overflow-hidden bg-sand"
                >
                  <Image
                    src={image.src}
                    alt={t(`images.${image.altKey}`)}
                    fill
                    sizes="(min-width: 1024px) 20vw, (min-width: 640px) 42vw, 72vw"
                    className="object-cover transition-transform duration-[900ms] ease-(--ease-out-soft) group-hover:scale-[1.04]"
                  />
                  <span
                    aria-hidden
                    className="absolute inset-0 bg-gradient-to-t from-ink/55 via-ink/0 to-ink/0"
                  />
                  <span className="absolute start-4 top-4 label-caps text-paper tabular-nums">
                    0{i + 1}
                  </span>
                  <span className="absolute start-4 end-4 bottom-4 text-display text-[2rem] text-paper lg:text-[clamp(1.375rem,2.1vw,2rem)]">
                    {tNav(key)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ── Statement band: the one ink moment on the page ── */}
      <section className="bg-ink py-28 text-paper sm:py-40">
        <div className="container-page reveal text-center">
          <CrescentMark strokeWidth={3} className="mx-auto size-10 text-paper/90" />
          <p className="mx-auto mt-10 max-w-5xl text-display text-[clamp(2rem,4.8vw,4.5rem)]">
            {t("statement")}
          </p>
        </div>
      </section>

      {/* ── House notes: an index, not a row of cards ── */}
      <section
        aria-labelledby="values-title"
        className="container-page grid gap-x-8 gap-y-8 pt-16 md:grid-cols-12 lg:pt-20"
      >
        <h2 id="values-title" className="label-caps text-muted-foreground md:col-span-3">
          {t("valuesTitle")}
        </h2>
        <ol className="border-t border-ink md:col-span-9">
          {values.map((v, i) => (
            <li
              key={v}
              className="grid reveal gap-x-8 gap-y-2 border-b border-line py-6 sm:grid-cols-12 sm:items-baseline"
            >
              <span className="label-caps text-muted-foreground tabular-nums sm:col-span-1">
                0{i + 1}
              </span>
              <h3 className="text-display text-3xl sm:col-span-5">{t(`values.${v}Title`)}</h3>
              <p className="max-w-sm text-sm leading-relaxed text-muted-foreground sm:col-span-6">
                {t(`values.${v}Body`)}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
