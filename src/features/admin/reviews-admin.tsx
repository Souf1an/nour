"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { productBySlug } from "@/data";
import type { Review, ReviewStatus } from "@/domain/types";
import { Stars } from "@/features/reviews/stars";
import { Link } from "@/i18n/navigation";
import { localeConfig, type Locale } from "@/i18n/locales";
import { getApi } from "@/services";
import { AdminHeading } from "./admin-shell";
import { loadReviews, useLive } from "./use-live";

const TABS: ReviewStatus[] = ["pending", "approved", "rejected"];

/** Moderation queue: only approved reviews are shown in the store. */
export function ReviewsAdmin() {
  const t = useTranslations("admin.reviews");
  const reviews = useLive(loadReviews);
  const [tab, setTab] = useState<ReviewStatus>("pending");

  if (!reviews) return <div aria-hidden className="h-96 animate-pulse bg-sand/60" />;
  const visible = reviews.filter((r) => r.status === tab);

  return (
    <>
      <AdminHeading title={t("title")} intro={t("intro")} />
      <div role="group" aria-label={t("filter")} className="flex flex-wrap gap-1">
        {TABS.map((status) => (
          <button
            key={status}
            type="button"
            aria-pressed={tab === status}
            onClick={() => setTab(status)}
            className="border border-line px-3 py-1.5 text-sm transition-colors hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper"
          >
            {t(`tabs.${status}`)}{" "}
            <span className="tabular-nums opacity-70">
              {reviews.filter((r) => r.status === status).length}
            </span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="mt-10 text-sm text-muted-foreground">{t(`empty.${tab}`)}</p>
      ) : (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {visible.map((review) => (
            <ReviewRow key={review.id} review={review} />
          ))}
        </ul>
      )}
    </>
  );
}

function ReviewRow({ review }: { review: Review }) {
  const t = useTranslations("admin.reviews");
  const locale = useLocale() as Locale;
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);
  const product = productBySlug.get(review.productSlug);
  const date = new Intl.DateTimeFormat(localeConfig[locale].intl, { dateStyle: "medium" }).format(
    new Date(review.createdAt),
  );

  const moderate = (status: "approved" | "rejected") =>
    startTransition(async () => {
      setError(false);
      try {
        await getApi().admin.moderateReview(review.id, status);
      } catch {
        setError(true);
      }
    });

  return (
    <li className="grid gap-4 py-6 md:grid-cols-[1fr_auto]">
      <div>
        <p className="text-xs text-muted-foreground">
          {product ? (
            <Link href={`/p/${product.slug}`} className="link-underline">
              {product.name[locale]}
            </Link>
          ) : (
            review.productSlug
          )}{" "}
          · {date} · {localeConfig[review.locale].label}
        </p>
        <p className="mt-2 flex items-center gap-2">
          <Stars value={review.rating} />
          <span className="sr-only">{t("rating", { rating: review.rating })}</span>
        </p>
        {review.title && (
          <p
            lang={review.locale}
            dir={localeConfig[review.locale].dir}
            className="mt-2 font-medium"
          >
            {review.title}
          </p>
        )}
        <p
          lang={review.locale}
          dir={localeConfig[review.locale].dir}
          className="mt-1 max-w-2xl text-sm leading-relaxed"
        >
          {review.body}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          <bdi>{review.authorName}</bdi>
        </p>
      </div>
      <div className="flex items-start gap-2">
        {review.status !== "approved" && (
          <Button
            size="xl"
            className="h-10 px-4"
            disabled={pending}
            onClick={() => moderate("approved")}
          >
            {t("approve")}
          </Button>
        )}
        {review.status !== "rejected" && (
          <Button
            size="xl"
            variant="outline"
            className="h-10 px-4"
            disabled={pending}
            onClick={() => moderate("rejected")}
          >
            {review.status === "approved" ? t("unpublish") : t("reject")}
          </Button>
        )}
        {error && (
          <p role="alert" className="text-xs text-destructive">
            {t("error")}
          </p>
        )}
      </div>
    </li>
  );
}
