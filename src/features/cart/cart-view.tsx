"use client";

import { cn } from "cn";
import { MinusIcon, PlusIcon } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useOptimistic, useState, useTransition } from "react";
import { buttonVariants } from "@/components/ui/button";
import { colorByCode, productBySlug, shippingZones, variantById } from "@/data";
import type { CartLine } from "@/domain/types";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import type { Currency } from "@/lib/currency";
import { computeTotals, convert, formatMoney, unitPriceMad } from "@/lib/pricing";
import { isApiError } from "@/services";
import { cartActions, useStore } from "@/features/store/store";

/** Same cap the API enforces per line. */
export const MAX_LINE_QUANTITY = 10;
const morocco = shippingZones.find((z) => z.code === "MA")!;

type Change = { variantId: string; quantity: number };

/** Joins cart lines with the catalogue (name, colour, image, price) for display. */
export function resolveLines(
  lines: readonly CartLine[],
  stock: Record<string, number>,
  locale: Locale,
) {
  return lines.flatMap((line) => {
    const variant = variantById.get(line.variantId);
    const product = variant && productBySlug.get(variant.productSlug);
    if (!variant || !product) return [];
    const image =
      product.images.find((img) => img.color === variant.color) ?? product.images[0] ?? null;
    return [
      {
        ...line,
        variant,
        product,
        name: product.name[locale],
        colorName: colorByCode.get(variant.color)?.name[locale] ?? variant.color,
        image: image && { src: image.src, alt: image.alt[locale] },
        unitPriceMad: unitPriceMad(product, variant),
        available: stock[variant.id] ?? variant.stock,
      },
    ];
  });
}

/**
 * The bag: lines with quantity steppers, subtotal and the free-delivery progress.
 * Quantity changes are optimistic (useOptimistic): the line updates at once and rolls back
 * with a message if the API refuses (e.g. stock ran out in another tab).
 */
export function CartView({
  currency,
  layout,
  onNavigate,
}: {
  currency: Currency;
  layout: "drawer" | "page";
  onNavigate?: () => void;
}) {
  const t = useTranslations("cart");
  const locale = useLocale() as Locale;
  const { ready, cart, stock, rates } = useStore();
  const [lines, applyChange] = useOptimistic(cart, (current, { variantId, quantity }: Change) =>
    quantity === 0
      ? current.filter((l) => l.variantId !== variantId)
      : current.map((l) => (l.variantId === variantId ? { ...l, quantity } : l)),
  );
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const items = resolveLines(lines, stock, locale);
  const totals = computeTotals({ lines: items, currency, rates, zone: morocco });
  const money = (amount: number) => formatMoney(amount, currency, locale);

  function change(variantId: string, quantity: number) {
    setError(null);
    startTransition(async () => {
      applyChange({ variantId, quantity });
      try {
        if (quantity === 0) await cartActions.remove(variantId);
        else await cartActions.update(variantId, quantity);
      } catch (cause) {
        const available =
          isApiError(cause) && cause.code === "out_of_stock" ? cause.details?.available : null;
        setError(
          typeof available === "number" ? t("errorStock", { count: available }) : t("errorGeneric"),
        );
      }
    });
  }

  if (!ready) {
    return (
      <div aria-hidden className="space-y-6 p-6">
        {[0, 1].map((i) => (
          <div key={i} className="flex gap-4">
            <div className="aspect-[4/5] w-24 animate-pulse bg-sand/60" />
            <div className="flex-1 space-y-3">
              <div className="h-4 w-3/4 animate-pulse bg-sand/60" />
              <div className="h-3 w-1/3 animate-pulse bg-sand/60" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div
        className={cn(
          "flex flex-col items-start gap-6",
          layout === "drawer" ? "p-6" : "border-t border-line py-16",
        )}
      >
        <p className="text-display text-3xl">{t("empty")}</p>
        <p className="text-sm text-muted-foreground">{t("emptyBody")}</p>
        <Link href="/shop" onClick={onNavigate} className={buttonVariants({ size: "xl" })}>
          {t("shop")}
        </Link>
      </div>
    );
  }

  const remaining = totals.freeShippingRemainingBase;
  const progress = morocco.freeOver ? Math.min(1, totals.subtotalBase / morocco.freeOver) : 1;

  return (
    <div
      className={cn(
        layout === "drawer"
          ? "flex min-h-0 flex-1 flex-col"
          : "grid gap-x-16 gap-y-10 lg:grid-cols-12",
      )}
    >
      <ul
        aria-label={t("lines")}
        aria-busy={pending}
        className={cn(
          "divide-y divide-line",
          layout === "drawer"
            ? "min-h-0 flex-1 overflow-y-auto px-6"
            : "border-y border-line lg:col-span-8",
        )}
      >
        {items.map((item, i) => {
          const max = Math.min(MAX_LINE_QUANTITY, item.available);
          const href = `/p/${item.product.slug}?color=${item.variant.color}`;
          return (
            <li key={item.variantId} className="flex gap-4 py-5">
              <Link
                href={href}
                onClick={onNavigate}
                className="relative aspect-[4/5] w-24 shrink-0 bg-sand sm:w-28"
                tabIndex={-1}
                aria-hidden
              >
                {item.image && (
                  <Image src={item.image.src} alt="" fill sizes="112px" className="object-cover" />
                )}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <Link href={href} onClick={onNavigate} className="font-medium hover:underline">
                    {item.name}
                  </Link>
                  <p className="shrink-0 tabular-nums">
                    {money(totals.unitPrices[i]! * item.quantity)}
                  </p>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {item.colorName} · {t("size", { size: item.variant.size })}
                </p>
                {item.quantity > 1 && (
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {t("each", { price: money(totals.unitPrices[i]!) })}
                  </p>
                )}
                {item.quantity > item.available && (
                  <p className="mt-1 text-xs text-clay">
                    {item.available === 0
                      ? t("nowSoldOut")
                      : t("onlyLeft", { count: item.available })}
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between pt-3">
                  <div
                    role="group"
                    aria-label={t("quantityFor", { name: item.name })}
                    className="inline-flex items-center border border-line"
                  >
                    <button
                      type="button"
                      aria-label={t("decrease")}
                      onClick={() => change(item.variantId, item.quantity - 1)}
                      className="inline-flex size-9 items-center justify-center disabled:opacity-40"
                    >
                      <MinusIcon aria-hidden className="size-3.5" strokeWidth={1.5} />
                    </button>
                    <span aria-live="polite" className="w-8 text-center text-sm tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={t("increase")}
                      disabled={item.quantity >= max}
                      onClick={() => change(item.variantId, item.quantity + 1)}
                      className="inline-flex size-9 items-center justify-center disabled:opacity-40"
                    >
                      <PlusIcon aria-hidden className="size-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => change(item.variantId, 0)}
                    className="link-underline py-1 text-xs text-muted-foreground"
                  >
                    {t("remove")}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div
        className={cn(
          layout === "drawer" ? "border-t border-line p-6" : "lg:col-span-4",
          layout === "page" && "lg:sticky lg:top-[calc(var(--header-height)+2rem)] lg:self-start",
        )}
      >
        <p role="alert" className="min-h-0 text-sm text-destructive empty:hidden">
          {error}
        </p>

        <div className={cn(error && "mt-4")}>
          <p className="text-sm">
            {remaining > 0
              ? t("freeShippingRemaining", { amount: money(convert(remaining, currency, rates)) })
              : t("freeShippingReached")}
          </p>
          <div
            role="progressbar"
            aria-label={t("freeShippingProgress")}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            className="mt-2 h-px bg-line"
          >
            <div
              className="h-px bg-ink transition-[width] duration-500"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
        </div>

        <dl className="mt-6 flex items-baseline justify-between">
          <dt className="label-caps">{t("subtotal")}</dt>
          <dd className="text-lg tabular-nums">{money(totals.subtotal)}</dd>
        </dl>
        <p className="mt-1 text-xs text-muted-foreground">{t("taxNote")}</p>

        <Link
          href="/checkout"
          onClick={onNavigate}
          className={cn(buttonVariants({ size: "xl" }), "mt-5 w-full")}
        >
          {t("checkout")}
        </Link>
        {layout === "drawer" && (
          <Link
            href="/cart"
            onClick={onNavigate}
            className="mt-4 block link-underline text-center text-xs"
          >
            {t("viewBag")}
          </Link>
        )}
      </div>
    </div>
  );
}
