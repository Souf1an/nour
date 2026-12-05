"use client";

import { useTranslations } from "next-intl";
import { useStore } from "@/features/store/store";
import { Stars } from "./stars";

/** Compact rating under a product card; nothing until the product has reviews. */
export function CardRating({ slug }: { slug: string }) {
  const t = useTranslations("reviews");
  const rating = useStore().ratings[slug];
  if (!rating) return null;
  return (
    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
      <Stars value={rating.average} small />
      <span className="sr-only">{t("ratingLabel", { average: rating.average })}</span>
      <span className="tabular-nums">({rating.count})</span>
    </p>
  );
}

/** Rating line under the product title, linking to the reviews section. */
export function RatingSummaryLink({ slug }: { slug: string }) {
  const t = useTranslations("reviews");
  const rating = useStore().ratings[slug];
  if (!rating) return <span className="block h-5" />;
  return (
    <a href="#reviews" className="group inline-flex h-5 items-center gap-2 text-sm">
      <Stars value={rating.average} />
      <span className="tabular-nums">{rating.average.toFixed(1)}</span>
      <span className="text-muted-foreground group-hover:underline">
        {t("count", { count: rating.count })}
      </span>
      <span className="sr-only">{t("ratingLabel", { average: rating.average })}</span>
    </a>
  );
}
