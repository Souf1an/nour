import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { colorByCode } from "@/data";
import type { Product } from "@/domain/types";
import { CardRating } from "@/features/reviews/rating-badges";
import { WishlistButton } from "@/features/wishlist/wishlist-button";
import { Link } from "@/i18n/navigation";
import type { PriceFormat } from "./pricing";

const isSoldOut = (product: Product) => product.variants.every((v) => v.stock === 0);

/**
 * Product tile: 4:5 image with a second view on hover (pointer devices only), name,
 * price (with the "was" price on sale), and colour swatches for multi-colour pieces.
 */
export async function ProductCard({
  product,
  format,
  priority = false,
  sizes = "(min-width: 1024px) 25vw, 50vw",
}: {
  product: Product;
  format: PriceFormat;
  priority?: boolean;
  sizes?: string;
}) {
  const locale = await getLocale();
  const t = await getTranslations("product");
  const [primary, secondary] = product.images;
  const soldOut = isSoldOut(product);
  const name = product.name[locale];

  return (
    <article className="group relative">
      <Link href={`/p/${product.slug}`} className="block focus-visible:outline-offset-4">
        <div className="relative aspect-[4/5] overflow-hidden bg-sand">
          {primary && (
            <Image
              src={primary.src}
              alt={primary.alt[locale]}
              fill
              priority={priority}
              sizes={sizes}
              className={
                secondary
                  ? "object-cover transition-opacity duration-500 ease-(--ease-out-soft) group-hover:opacity-0"
                  : "object-cover"
              }
            />
          )}
          {secondary && (
            <Image
              src={secondary.src}
              alt=""
              fill
              sizes={sizes}
              className="object-cover opacity-0 transition-opacity duration-500 ease-(--ease-out-soft) group-hover:opacity-100"
            />
          )}
          {(soldOut || product.compareAtPrice) && (
            <span className="absolute start-3 top-3 bg-paper/90 px-2 py-1 label-caps">
              {soldOut ? t("soldOut") : t("sale")}
            </span>
          )}
        </div>

        <div className="mt-3 flex items-start justify-between gap-x-4 gap-y-1 text-sm max-sm:flex-col">
          <h3 className="leading-snug">{name}</h3>
          <p className="shrink-0 tabular-nums">
            {product.compareAtPrice && (
              <>
                <span className="sr-only">
                  {t("priceWas", { price: format(product.compareAtPrice) })}
                </span>
                <s aria-hidden className="me-2 text-muted-foreground">
                  {format(product.compareAtPrice)}
                </s>
              </>
            )}
            <span className={product.compareAtPrice ? "text-clay" : undefined}>
              {format(product.basePrice)}
            </span>
          </p>
        </div>
      </Link>
      <WishlistButton slug={product.slug} name={name} variant="card" />
      <CardRating slug={product.slug} />

      {product.colors.length > 1 && (
        <p className="mt-2 flex items-center gap-1.5">
          <span className="sr-only">{t("colourCount", { count: product.colors.length })}</span>
          {product.colors.map((code) => {
            const color = colorByCode.get(code)!;
            return (
              <span
                key={code}
                aria-hidden
                title={color.name[locale]}
                className="size-2.5 rounded-full border border-ink/15"
                style={{ backgroundColor: color.hex }}
              />
            );
          })}
        </p>
      )}
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div aria-hidden>
      <div className="aspect-[4/5] animate-pulse bg-sand/60" />
      <div className="mt-3 h-4 w-2/3 animate-pulse bg-sand/60" />
      <div className="mt-2 h-4 w-1/4 animate-pulse bg-sand/60" />
    </div>
  );
}

/** Responsive product grid: 2 columns on mobile, 3 on tablets, 4 on desktop. */
export function ProductGrid({ children }: { children: React.ReactNode }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-y-14">
      {children}
    </ul>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <ProductGrid>
      {Array.from({ length: count }, (_, i) => (
        <li key={i}>
          <ProductCardSkeleton />
        </li>
      ))}
    </ProductGrid>
  );
}
