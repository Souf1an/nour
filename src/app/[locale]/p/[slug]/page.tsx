import { PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { sizeGuideFor } from "@/content/size-guide";
import { categoryBySlug, colorByCode, productBySlug, products, shippingZones } from "@/data";
import type { Product } from "@/domain/types";
import { getPriceFormatter } from "@/features/catalog/pricing";
import { ProductCard, ProductGrid, ProductGridSkeleton } from "@/features/catalog/product-card";
import { ProductView, type ProductViewData } from "@/features/catalog/product-view";
import { RatingSummaryLink } from "@/features/reviews/rating-badges";
import { ReviewsSection } from "@/features/reviews/reviews-section";
import { JsonLd } from "@/components/seo/json-ld";
import { Link } from "@/i18n/navigation";
import { breadcrumbJsonLd, productJsonLd } from "@/lib/structured-data";
import { isLocale } from "@/i18n/locales";
import { initLocale } from "@/i18n/server";
import { formatMoney } from "@/lib/pricing";
import { alternatesFor } from "@/lib/seo";

export function generateStaticParams() {
  return products.filter((p) => p.status === "active").map((p) => ({ slug: p.slug }));
}

const findProduct = (slug: string) => {
  const product = productBySlug.get(slug);
  return product?.status === "active" ? product : null;
};

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/p/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const product = findProduct(slug);
  if (!product || !isLocale(locale)) return {};
  const image = product.images[0];
  return {
    title: product.name[locale],
    description: product.description[locale],
    alternates: alternatesFor(locale, `/p/${slug}`),
    openGraph: {
      type: "website",
      images: image
        ? [{ url: image.src, width: image.width, height: image.height, alt: image.alt[locale] }]
        : [],
    },
  };
}

/**
 * All product URLs share one App Shell (container + skeleton) for instant client-side
 * navigation; the product itself, which depends on the URL, renders inside Suspense.
 * Every product is still fully prerendered at build time via generateStaticParams.
 */
export default function ProductPage({ params }: PageProps<"/[locale]/p/[slug]">) {
  return (
    <div className="container-page pt-6 pb-24 lg:pt-10 lg:pb-36">
      <Suspense fallback={<ProductSkeleton />}>
        <ProductContent params={params} />
      </Suspense>
    </div>
  );
}

function ProductSkeleton() {
  return (
    <div aria-hidden className="grid gap-x-10 gap-y-8 lg:grid-cols-12">
      <div className="grid gap-1 md:grid-cols-2 lg:col-span-7">
        <div className="aspect-[4/5] animate-pulse bg-sand/60" />
        <div className="aspect-[4/5] animate-pulse bg-sand/60 max-md:hidden" />
      </div>
      <div className="space-y-5 lg:col-span-5">
        <div className="h-3 w-32 animate-pulse bg-sand/60" />
        <div className="h-14 w-4/5 animate-pulse bg-sand/60" />
        <div className="h-5 w-20 animate-pulse bg-sand/60" />
        <div className="h-12 w-full animate-pulse bg-sand/60" />
      </div>
    </div>
  );
}

async function ProductContent({ params }: { params: PageProps<"/[locale]/p/[slug]">["params"] }) {
  const locale = await initLocale(params);
  const product = findProduct((await params).slug);
  if (!product) notFound();

  const t = await getTranslations("product");
  const category = categoryBySlug.get(product.category)!;
  const freeOver = shippingZones.find((z) => z.code === "MA")?.freeOver ?? 0;

  const data: ProductViewData = {
    slug: product.slug,
    name: product.name[locale],
    images: product.images.map((img) => ({
      id: img.id,
      src: img.src,
      alt: img.alt[locale],
      color: img.color,
    })),
    colors: product.colors.map((code) => {
      const color = colorByCode.get(code)!;
      return { code, hex: color.hex, name: color.name[locale] };
    }),
    sizes: product.sizes,
    variants: product.variants.map(({ id, sku, color, size, stock }) => ({
      id,
      sku,
      color,
      size,
      stock,
    })),
    sizeGuide: sizeGuideFor(product.category),
  };

  const header = (
    <>
      <nav aria-label={t("breadcrumb")}>
        <ol className="flex flex-wrap items-center gap-2 label-caps text-muted-foreground">
          <li>
            <Link href="/" className="link-underline">
              {t("home")}
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li>
            <Link href={`/c/${category.slug}`} className="link-underline">
              {category.name[locale]}
            </Link>
          </li>
        </ol>
      </nav>
      <h1 className="mt-5 text-display text-[clamp(2.5rem,4.2vw,3.75rem)]">
        {product.name[locale]}
      </h1>
      <div className="mt-4 min-h-6 text-lg tabular-nums">
        <Suspense fallback={<span className="inline-block h-5 w-24 animate-pulse bg-sand/60" />}>
          <ProductPrice product={product} />
        </Suspense>
      </div>
      <div className="mt-2">
        <RatingSummaryLink slug={product.slug} />
      </div>
    </>
  );

  const sections = [
    { id: "description", title: t("description"), body: product.description[locale], open: true },
    { id: "details", title: t("details"), body: product.details[locale] },
    {
      id: "delivery",
      title: t("delivery"),
      body: t("deliveryBody", { amount: formatMoney(freeOver, "MAD", locale) }),
    },
  ];
  const details = (
    <div className="border-b border-line">
      {sections.map((section) => (
        <details key={section.id} open={section.open} className="group border-t border-line">
          <summary className="flex cursor-pointer list-none items-center justify-between py-4 label-caps [&::-webkit-details-marker]:hidden">
            {section.title}
            <PlusIcon
              aria-hidden
              className="size-4 transition-transform duration-300 group-open:rotate-45"
              strokeWidth={1.5}
            />
          </summary>
          <p className="pb-5 text-sm leading-relaxed text-muted-foreground">{section.body}</p>
        </details>
      ))}
    </div>
  );

  return (
    <>
      <JsonLd data={productJsonLd(product, category, locale)} />
      <JsonLd
        data={breadcrumbJsonLd(locale, [
          { name: t("home"), path: "" },
          { name: category.name[locale], path: `/c/${category.slug}` },
          { name: product.name[locale], path: `/p/${product.slug}` },
        ])}
      />
      <ProductView data={data} header={header} details={details} />

      <ReviewsSection slug={product.slug} name={product.name[locale]} />

      <section aria-labelledby="related-title" className="mt-24 lg:mt-36">
        <h2 id="related-title" className="text-display text-[clamp(2rem,3.5vw,3rem)]">
          {t("related")}
        </h2>
        <div className="mt-8">
          <Suspense fallback={<ProductGridSkeleton count={4} />}>
            <RelatedProducts product={product} />
          </Suspense>
        </div>
      </section>
    </>
  );
}

async function ProductPrice({ product }: { product: Product }) {
  const { format } = await getPriceFormatter();
  const t = await getTranslations("product");
  if (!product.compareAtPrice) return <p>{format(product.basePrice)}</p>;
  return (
    <p>
      <span className="sr-only">{t("priceWas", { price: format(product.compareAtPrice) })}</span>
      <s aria-hidden className="me-3 text-muted-foreground">
        {format(product.compareAtPrice)}
      </s>
      <span className="text-clay">{format(product.basePrice)}</span>
    </p>
  );
}

/** Same category first, topped up with featured pieces. */
async function RelatedProducts({ product }: { product: Product }) {
  const { format } = await getPriceFormatter();
  const others = products.filter((p) => p.slug !== product.slug && p.status === "active");
  const related = [
    ...others.filter((p) => p.category === product.category),
    ...others.filter((p) => p.category !== product.category && p.featured),
  ].slice(0, 4);

  return (
    <ProductGrid>
      {related.map((p) => (
        <li key={p.slug}>
          <ProductCard product={p} format={format} />
        </li>
      ))}
    </ProductGrid>
  );
}
