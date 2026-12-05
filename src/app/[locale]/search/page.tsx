import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { categoryBySlug, colorByCode, products } from "@/data";
import { Listing, type SearchParams } from "@/features/catalog/listing";
import { SearchForm, SearchFormFallback } from "@/features/catalog/search-form";
import { Link } from "@/i18n/navigation";
import { isLocale } from "@/i18n/locales";
import { initLocale } from "@/i18n/server";
import { scopeProducts } from "@/lib/catalog-query";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/search">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "search" });
  // Search results are thin, duplicate content: keep them out of the index.
  return { title: t("title"), robots: { index: false, follow: true } };
}

export default async function SearchPage({ params, searchParams }: PageProps<"/[locale]/search">) {
  await initLocale(params);
  const t = await getTranslations("search");

  return (
    <div className="container-page pb-24 lg:pb-36">
      <header className="pt-10 pb-10 lg:pt-16">
        <h1 className="label-caps text-muted-foreground">{t("title")}</h1>
        <div className="mt-6 max-w-4xl">
          <Suspense fallback={<SearchFormFallback />}>
            <SearchForm autoFocus />
          </Suspense>
        </div>
      </header>
      <Suspense>
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SearchResults({ searchParams }: { searchParams: SearchParams }) {
  const t = await getTranslations("search");
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";

  if (!q) {
    const terms = t("suggestionTerms").split(/[,،]\s*/);
    return (
      <section aria-labelledby="suggestions">
        <h2 id="suggestions" className="label-caps text-muted-foreground">
          {t("suggestions")}
        </h2>
        <ul className="mt-5 flex flex-wrap gap-2">
          {terms.map((term) => (
            <li key={term}>
              <Link
                href={`/search?q=${encodeURIComponent(term)}`}
                className="inline-flex h-10 items-center border border-line px-4 text-sm transition-colors hover:border-ink"
              >
                {term}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  const found = scopeProducts(products, { q }, { categoryBySlug, colorByCode }).length;
  if (found === 0) {
    return (
      <div className="py-16">
        <p className="text-display text-4xl">{t("emptyTitle", { q })}</p>
        <p className="mt-4 max-w-md text-sm text-muted-foreground">{t("emptyBody")}</p>
      </div>
    );
  }

  return (
    <>
      <h2 className="mb-6 text-display text-3xl">{t("resultsFor", { q })}</h2>
      <Listing searchParams={searchParams} basePath="/search" />
    </>
  );
}
