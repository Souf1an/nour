"use client";

import { cn } from "cn";
import { BadgeCheckIcon, StarIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { invalidFields } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import type { Review } from "@/domain/types";
import { signInPathHere } from "@/features/auth/sign-in-path";
import { useStore } from "@/features/store/store";
import { Link } from "@/i18n/navigation";
import { localeConfig, type Locale } from "@/i18n/locales";
import { getApi, isApiError, type ReviewEligibility } from "@/services";
import { Stars } from "./stars";

const PAGE_SIZE = 4;

/** Approved reviews for a product, refreshed whenever the API commits a change. */
function useReviews(slug: string) {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  useEffect(() => {
    const api = getApi();
    let active = true;
    const load = () =>
      api.reviews.list(slug).then(
        (list) => active && setReviews(list),
        () => active && setReviews([]),
      );
    void load();
    const unsubscribe = api.subscribe(() => void load());
    return () => {
      active = false;
      unsubscribe();
    };
  }, [slug]);
  return reviews;
}

/** Whether the visitor may review: re-checked when the signed-in user changes. */
function useEligibility(slug: string, userId: string | null, ready: boolean) {
  const [result, setResult] = useState<{ key: string; value: ReviewEligibility } | null>(null);
  const key = `${slug}:${userId ?? "guest"}`;
  useEffect(() => {
    if (!ready) return;
    let active = true;
    getApi()
      .reviews.eligibility(slug)
      .then((value) => active && setResult({ key, value }))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [slug, key, ready]);
  return result?.key === key ? result.value : null;
}

/**
 * Reviews: summary with the rating distribution, the list, and a form reserved for
 * verified buyers (an order containing this piece that was paid, shipped or delivered).
 * New reviews are moderated before they appear.
 */
export function ReviewsSection({ slug, name }: { slug: string; name: string }) {
  const t = useTranslations("reviews");
  const { ready, user } = useStore();
  const reviews = useReviews(slug);
  const eligibility = useEligibility(slug, user?.id ?? null, ready);
  const [shown, setShown] = useState(PAGE_SIZE);
  const [submitted, setSubmitted] = useState(false);
  const [writing, setWriting] = useState(false);

  const count = reviews?.length ?? 0;
  const average = count ? reviews!.reduce((sum, r) => sum + r.rating, 0) / count : 0;

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-title"
      className="mt-24 scroll-mt-[calc(var(--header-height)+2rem)] border-t border-line pt-12 lg:mt-36"
    >
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 id="reviews-title" className="text-display text-[clamp(2rem,3.5vw,3rem)]">
            {t("title")}
          </h2>
          {reviews === null ? (
            <div aria-hidden className="mt-6 h-32 animate-pulse bg-sand/60" />
          ) : count > 0 ? (
            <>
              <Summary reviews={reviews} average={average} />
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                {t("sampleNote")}
              </p>
            </>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">{t("none")}</p>
          )}

          <div className="mt-8">
            {submitted ? (
              <p role="status" className="bg-sand/50 p-5 text-sm leading-relaxed">
                {t("submitted")}
              </p>
            ) : (
              <WriteReview
                eligibility={eligibility}
                writing={writing}
                onWrite={() => setWriting(true)}
              />
            )}
          </div>
        </div>

        <div className="lg:col-span-8">
          {writing && !submitted && (
            <div className="mb-12 border border-line p-6 lg:p-8">
              <ReviewForm
                slug={slug}
                name={name}
                onCancel={() => setWriting(false)}
                onDone={() => {
                  setWriting(false);
                  setSubmitted(true);
                }}
              />
            </div>
          )}
          {reviews && count > 0 && (
            <>
              <ul className="divide-y divide-line border-y border-line">
                {reviews.slice(0, shown).map((review) => (
                  <ReviewItem key={review.id} review={review} />
                ))}
              </ul>
              {shown < count && (
                <Button
                  variant="outline"
                  size="xl"
                  className="mt-6"
                  onClick={() => setShown((n) => n + PAGE_SIZE)}
                >
                  {t("more", { count: count - shown })}
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function Summary({ reviews, average }: { reviews: Review[]; average: number }) {
  const t = useTranslations("reviews");
  const count = reviews.length;
  return (
    <div className="mt-6">
      <p className="flex items-end gap-4">
        <span className="text-display text-6xl leading-none tabular-nums">
          {average.toFixed(1)}
        </span>
        <span className="pb-1">
          <Stars value={average} />
          <span className="mt-1 block text-xs text-muted-foreground">{t("count", { count })}</span>
        </span>
        <span className="sr-only">{t("ratingLabel", { average: average.toFixed(1) })}</span>
      </p>
      <ul className="mt-6 space-y-1.5" aria-label={t("distribution")}>
        {[5, 4, 3, 2, 1].map((stars) => {
          const n = reviews.filter((r) => r.rating === stars).length;
          return (
            <li key={stars} className="flex items-center gap-3 text-xs">
              <span className="w-12 shrink-0 tabular-nums">
                {t("starsShort", { count: stars })}
              </span>
              <span aria-hidden className="h-1 flex-1 bg-line">
                <span className="block h-1 bg-ink" style={{ width: `${(n / count) * 100}%` }} />
              </span>
              <span className="w-6 shrink-0 text-end text-muted-foreground tabular-nums">{n}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ReviewItem({ review }: { review: Review }) {
  const t = useTranslations("reviews");
  const locale = useLocale() as Locale;
  const date = new Intl.DateTimeFormat(localeConfig[locale].intl, { dateStyle: "medium" }).format(
    new Date(review.createdAt),
  );
  // "Salma Benali" → "Salma B."
  const [first, ...rest] = review.authorName.split(" ");
  const author = rest.length ? `${first} ${rest.at(-1)![0]}.` : first;
  const foreign = review.locale !== locale;

  return (
    <li className="py-6">
      <div className="flex items-center justify-between gap-4">
        <span className="flex items-center gap-3">
          <Stars value={review.rating} />
          <span className="sr-only">{t("ratingLabel", { average: review.rating })}</span>
        </span>
        <span className="text-xs text-muted-foreground">{date}</span>
      </div>
      {review.title && (
        <h3 lang={review.locale} dir={localeConfig[review.locale].dir} className="mt-3 font-medium">
          {review.title}
        </h3>
      )}
      <p
        lang={review.locale}
        dir={localeConfig[review.locale].dir}
        className={cn("text-sm leading-relaxed", review.title ? "mt-1" : "mt-3")}
      >
        {review.body}
      </p>
      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <bdi className="text-foreground">{author}</bdi>
        <span className="inline-flex items-center gap-1">
          <BadgeCheckIcon aria-hidden className="size-3.5" strokeWidth={1.5} />
          {t("verified")}
        </span>
        {foreign && <span>{t("writtenIn", { language: localeConfig[review.locale].label })}</span>}
      </p>
    </li>
  );
}

function WriteReview({
  eligibility,
  writing,
  onWrite,
}: {
  eligibility: ReviewEligibility | null;
  writing: boolean;
  onWrite: () => void;
}) {
  const t = useTranslations("reviews");

  if (eligibility === null || writing) return null;
  if (eligibility === "sign_in") {
    return (
      <p className="text-sm text-muted-foreground">
        {t("signInPrompt")}{" "}
        <Link href={signInPathHere()} className="link-underline text-foreground">
          {t("signIn")}
        </Link>
      </p>
    );
  }
  if (eligibility === "not_purchased") {
    return <p className="text-sm text-muted-foreground">{t("notPurchased")}</p>;
  }
  if (eligibility === "already_reviewed") {
    return <p className="text-sm text-muted-foreground">{t("alreadyReviewed")}</p>;
  }
  return (
    <Button size="xl" onClick={onWrite}>
      {t("write")}
    </Button>
  );
}

function ReviewForm({
  slug,
  name,
  onCancel,
  onDone,
}: {
  slug: string;
  name: string;
  onCancel: () => void;
  onDone: () => void;
}) {
  const t = useTranslations("reviews");
  const locale = useLocale() as Locale;
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = {
      productSlug: slug,
      rating,
      title: String(form.get("title") ?? ""),
      body: String(form.get("body") ?? ""),
      locale,
    };
    startTransition(async () => {
      try {
        await getApi().reviews.submit(input);
        onDone();
      } catch (error) {
        if (isApiError(error) && error.code === "validation") {
          const fields = invalidFields(error.details);
          setErrors({
            rating: fields.has("rating") ? t("errorRating") : undefined,
            body: fields.has("body") ? t("errorBody") : undefined,
            title: fields.has("title") ? t("errorTitle") : undefined,
          });
        } else {
          setErrors({ form: t("errorGeneric") });
        }
      }
    });
  }

  const shown = hover || rating;
  return (
    <form noValidate onSubmit={onSubmit} className="space-y-5">
      <p className="text-sm text-muted-foreground">{t("formIntro", { name })}</p>
      <fieldset>
        <legend className="label-caps text-muted-foreground">{t("yourRating")}</legend>
        <div
          className="mt-2 flex gap-1"
          onMouseLeave={() => setHover(0)}
          aria-describedby={errors.rating ? "rating-error" : undefined}
        >
          {[1, 2, 3, 4, 5].map((value) => (
            <label
              key={value}
              onMouseEnter={() => setHover(value)}
              className="cursor-pointer p-0.5 has-focus-visible:outline-2 has-focus-visible:outline-ink"
            >
              <input
                type="radio"
                name="rating"
                value={value}
                checked={rating === value}
                onChange={() => setRating(value)}
                className="sr-only"
              />
              <StarIcon
                aria-hidden
                strokeWidth={1.25}
                className={cn("size-7", value <= shown ? "fill-ink text-ink" : "text-ink/30")}
              />
              <span className="sr-only">{t("stars", { count: value })}</span>
            </label>
          ))}
        </div>
        {errors.rating && (
          <p id="rating-error" className="mt-1.5 text-xs text-destructive">
            {errors.rating}
          </p>
        )}
      </fieldset>
      <div>
        <label htmlFor="review-title" className="label-caps text-muted-foreground">
          {t("titleLabel")}
        </label>
        <input
          id="review-title"
          name="title"
          maxLength={80}
          aria-invalid={errors.title ? true : undefined}
          className="mt-2 h-12 w-full border border-line bg-transparent px-4 text-base outline-none focus:border-ink aria-invalid:border-destructive"
        />
        {errors.title && <p className="mt-1.5 text-xs text-destructive">{errors.title}</p>}
      </div>
      <div>
        <label htmlFor="review-body" className="label-caps text-muted-foreground">
          {t("bodyLabel")}
        </label>
        <textarea
          id="review-body"
          name="body"
          rows={5}
          maxLength={2000}
          aria-invalid={errors.body ? true : undefined}
          aria-describedby={errors.body ? "review-body-error" : "review-body-hint"}
          className="mt-2 w-full border border-line bg-transparent px-4 py-3 text-base outline-none focus:border-ink aria-invalid:border-destructive"
        />
        {errors.body ? (
          <p id="review-body-error" className="mt-1.5 text-xs text-destructive">
            {errors.body}
          </p>
        ) : (
          <p id="review-body-hint" className="mt-1.5 text-xs text-muted-foreground">
            {t("bodyHint")}
          </p>
        )}
      </div>
      <p role="alert" className="text-sm text-destructive empty:hidden">
        {errors.form}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" size="xl" disabled={pending}>
          {pending ? t("submitting") : t("submit")}
        </Button>
        <Button type="button" variant="ghost" size="xl" onClick={onCancel}>
          {t("cancel")}
        </Button>
      </div>
    </form>
  );
}
