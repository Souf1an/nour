import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { categories, categoryBySlug } from "@/data";
import { CategoryNav, Listing, ListingHeader, type SearchParams } from "@/features/catalog/listing";
import { ProductGridSkeleton } from "@/features/catalog/product-card";
import { isLocale } from "@/i18n/locales";
import { initLocale } from "@/i18n/server";
import { alternatesFor } from "@/lib/seo";

export function generateStaticParams() {
  return categories.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/c/[category]">): Promise<Metadata> {
  const { locale, category: slug } = await params;
  const category = categoryBySlug.get(slug);
  if (!category || !isLocale(locale)) return {};
  return {
    title: category.name[locale],
    description: category.description[locale],
    alternates: alternatesFor(locale, `/c/${slug}`),
    openGraph: { images: [category.image] },
  };
}

/** One shared App Shell for every category; the URL-specific part streams in. */
export default function CategoryPage({
  params,
  searchParams,
}: PageProps<"/[locale]/c/[category]">) {
  return (
    <div className="container-page pb-24 lg:pb-36">
      <Suspense
        fallback={
          <div aria-hidden className="pt-10 lg:pt-16">
            <div className="h-20 w-2/3 animate-pulse bg-sand/60 lg:h-28" />
            <div className="mt-24 lg:mt-28">
              <ProductGridSkeleton />
            </div>
          </div>
        }
      >
        <CategoryContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CategoryContent({
  params,
  searchParams,
}: {
  params: PageProps<"/[locale]/c/[category]">["params"];
  searchParams: SearchParams;
}) {
  const locale = await initLocale(params);
  const category = categoryBySlug.get((await params).category);
  if (!category) notFound();

  return (
    <>
      <ListingHeader
        eyebrow={`0${category.position}`}
        title={category.name[locale]}
        intro={category.description[locale]}
        nav={<CategoryNav current={category.slug} />}
      />
      <Listing
        searchParams={searchParams}
        category={category.slug}
        basePath={`/c/${category.slug}`}
      />
    </>
  );
}
