"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { productBySlug } from "@/data";
import { signInPathHere } from "@/features/auth/sign-in-path";
import { CardRating } from "@/features/reviews/rating-badges";
import { useStore } from "@/features/store/store";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import type { Currency } from "@/lib/currency";
import { convert, formatMoney } from "@/lib/pricing";
import { WishlistButton } from "./wishlist-button";

/** Saved pieces for the signed-in user, newest first. */
export function WishlistView({ currency }: { currency: Currency }) {
  const t = useTranslations("wishlist");
  const locale = useLocale() as Locale;
  const { ready, user, wishlist, rates } = useStore();

  if (!ready) return <div aria-hidden className="h-80 animate-pulse bg-sand/60" />;

  if (!user) {
    return (
      <div className="flex flex-col items-start gap-6 border-t border-line py-16">
        <p className="max-w-lg text-sm leading-relaxed text-muted-foreground">{t("signInBody")}</p>
        <Link href={signInPathHere()} className={buttonVariants({ size: "xl" })}>
          {t("signIn")}
        </Link>
      </div>
    );
  }

  const products = wishlist.flatMap((slug) => {
    const product = productBySlug.get(slug);
    return product?.status === "active" ? [product] : [];
  });

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-start gap-6 border-t border-line py-16">
        <p className="text-display text-3xl">{t("empty")}</p>
        <p className="text-sm text-muted-foreground">{t("emptyBody")}</p>
        <Link href="/shop" className={buttonVariants({ size: "xl" })}>
          {t("shop")}
        </Link>
      </div>
    );
  }

  const money = (mad: number) => formatMoney(convert(mad, currency, rates), currency, locale);
  return (
    <>
      <p className="mb-6 text-sm text-muted-foreground">{t("count", { count: products.length })}</p>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">
        {products.map((product) => {
          const image = product.images[0];
          const soldOut = product.variants.every((v) => v.stock === 0);
          return (
            <li key={product.slug}>
              <article className="relative">
                <Link href={`/p/${product.slug}`} className="block">
                  <div className="relative aspect-[4/5] overflow-hidden bg-sand">
                    {image && (
                      <Image
                        src={image.src}
                        alt={image.alt[locale]}
                        fill
                        sizes="(min-width: 1024px) 25vw, 50vw"
                        className="object-cover"
                      />
                    )}
                    {soldOut && (
                      <span className="absolute start-3 top-3 bg-paper/90 px-2 py-1 label-caps">
                        {t("soldOut")}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-start justify-between gap-x-4 gap-y-1 text-sm max-sm:flex-col">
                    <h2 className="leading-snug">{product.name[locale]}</h2>
                    <p className="shrink-0 tabular-nums">{money(product.basePrice)}</p>
                  </div>
                </Link>
                <WishlistButton slug={product.slug} name={product.name[locale]} variant="card" />
                <CardRating slug={product.slug} />
              </article>
            </li>
          );
        })}
      </ul>
    </>
  );
}
