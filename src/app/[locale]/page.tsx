import { ArrowRightIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { initLocale } from "@/i18n/server";

/**
 * Phase 1 home: establishes the editorial layout and type scale.
 * The tonal panels are stand-ins for campaign photography, which arrives with the
 * seeded catalogue (Phase 2) and real product data (Phase 3).
 */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  await initLocale(params);
  const t = await getTranslations("home");
  const tNav = await getTranslations("nav");

  const categories = [
    { key: "outerwear", tone: "from-[oklch(0.86_0.02_70)] to-[oklch(0.78_0.025_60)]" },
    { key: "knitwear", tone: "from-[oklch(0.9_0.015_85)] to-[oklch(0.83_0.02_80)]" },
    { key: "accessories", tone: "from-[oklch(0.8_0.03_50)] to-[oklch(0.7_0.04_45)]" },
  ] as const;

  const values = ["fibres", "runs", "delivery"] as const;

  return (
    <>
      {/* Hero */}
      <section className="container-page grid gap-10 pt-10 pb-20 md:grid-cols-12 md:items-end md:gap-8 md:pt-16 lg:pb-28">
        <div className="md:col-span-5 md:pb-6 lg:col-span-4">
          <p className="label-caps text-muted-foreground">{t("heroEyebrow")}</p>
          <h1 className="mt-6 text-display text-[3.25rem] sm:text-[4.5rem] lg:text-[5.5rem]">
            {t("heroTitle")}
          </h1>
          <p className="mt-6 max-w-sm text-[0.9375rem] leading-relaxed text-muted-foreground">
            {t("heroBody")}
          </p>
          <Link href="/shop" className={buttonVariants({ size: "xl", className: "mt-10" })}>
            {t("heroCta")}
            <ArrowRightIcon aria-hidden className="size-4 rtl:rotate-180" strokeWidth={1.5} />
          </Link>
        </div>
        <figure className="md:col-span-7 lg:col-span-7 lg:col-start-6">
          <div className="relative aspect-[4/5] overflow-hidden bg-gradient-to-b from-[oklch(0.9_0.018_80)] to-[oklch(0.8_0.03_60)] sm:aspect-[5/4] md:aspect-[4/5] lg:aspect-[5/6]">
            <span
              aria-hidden
              className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[oklch(0.72_0.035_55)]/40 to-transparent"
            />
          </div>
          <figcaption className="mt-3 text-xs text-muted-foreground">
            {t("heroImageCaption")}
          </figcaption>
        </figure>
      </section>

      {/* Categories */}
      <section aria-labelledby="categories-title" className="container-page">
        <div className="flex items-end justify-between border-t border-line pt-6">
          <h2 id="categories-title" className="label-caps">
            {t("categoriesTitle")}
          </h2>
          <Link href="/shop" className="link-underline label-caps text-muted-foreground">
            {tNav("shopAll")}
          </Link>
        </div>
        <ul className="mt-8 grid gap-x-4 gap-y-10 sm:grid-cols-3">
          {categories.map((c) => (
            <li key={c.key}>
              <Link href={`/c/${c.key}`} className="group block">
                <div className="overflow-hidden">
                  <div
                    className={`aspect-[4/5] bg-gradient-to-b ${c.tone} transition-transform duration-700 ease-(--ease-out-soft) group-hover:scale-[1.03]`}
                  />
                </div>
                <p className="mt-4 text-display text-2xl">{tNav(c.key)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Statement */}
      <section className="container-page py-24 sm:py-36">
        <p className="mx-auto max-w-4xl text-center text-display text-[2rem] sm:text-[2.75rem] lg:text-[3.25rem]">
          {t("statement")}
        </p>
      </section>

      {/* Values */}
      <section className="container-page">
        <ul className="grid gap-10 border-t border-line pt-10 sm:grid-cols-3 sm:gap-8">
          {values.map((v, i) => (
            <li key={v}>
              <p className="label-caps text-muted-foreground tabular-nums">0{i + 1}</p>
              <h3 className="mt-4 text-display text-2xl">{t(`values.${v}Title`)}</h3>
              <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
                {t(`values.${v}Body`)}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
