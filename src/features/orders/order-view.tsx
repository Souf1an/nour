"use client";

import { cn } from "cn";
import { CheckIcon } from "lucide-react";
import Image from "next/image";
import { useParams, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import type { Order, OrderStatus } from "@/domain/types";
import { countryName } from "@/features/checkout/countries";
import { Link } from "@/i18n/navigation";
import { localeConfig, type Locale } from "@/i18n/locales";
import { formatMoney } from "@/lib/pricing";
import { getApi, isApiError } from "@/services";

type State = { kind: "loading" } | { kind: "ready"; order: Order } | { kind: "missing" };

/** Reads the order number from the URL (needs a Suspense boundary above it). */
export function OrderRoute() {
  const { number } = useParams<{ number: string }>();
  const placed = useSearchParams().get("placed") === "1";
  return <OrderView key={number} number={decodeURIComponent(number)} placed={placed} />;
}

/** Fetches an order the visitor may see (theirs, or a guest order from this browser). */
function useOrder(number: string): State {
  const [state, setState] = useState<State>({ kind: "loading" });
  useEffect(() => {
    const api = getApi();
    let active = true;
    const load = () =>
      api.orders.get(number).then(
        (order) => active && setState({ kind: "ready", order }),
        (error) =>
          active && setState(isApiError(error) ? { kind: "missing" } : { kind: "loading" }),
      );
    void load();
    const unsubscribe = api.subscribe(() => void load());
    return () => {
      active = false;
      unsubscribe();
    };
  }, [number]);
  return state;
}

function OrderView({ number, placed }: { number: string; placed: boolean }) {
  const t = useTranslations("order");
  const locale = useLocale() as Locale;
  const state = useOrder(number);

  if (state.kind === "loading") return <OrderSkeleton />;
  if (state.kind === "missing") {
    return (
      <div className="max-w-xl">
        <h1 className="text-display text-[clamp(2.5rem,5vw,4rem)]">{t("missingTitle")}</h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{t("missingBody")}</p>
        <Link href="/account" className={cn(buttonVariants({ size: "xl" }), "mt-8")}>
          {t("yourOrders")}
        </Link>
      </div>
    );
  }

  const { order } = state;
  const money = (amount: number) => formatMoney(amount, order.currency, locale);
  const date = (iso: string, withTime = false) =>
    new Intl.DateTimeFormat(localeConfig[locale].intl, {
      dateStyle: "long",
      ...(withTime && { timeStyle: "short" }),
    }).format(new Date(iso));
  const { address } = order;

  return (
    <>
      <title>{`${t("order")} ${order.number} — NOUR`}</title>
      <header className="border-b border-line pb-10">
        {placed && (
          <p className="mb-6 inline-flex items-center gap-2 bg-ink px-3 py-1.5 text-sm text-paper">
            <CheckIcon aria-hidden className="size-4" />
            {order.paymentMethod === "card" ? t("placedPaid") : t("placedCod")}
          </p>
        )}
        <p className="label-caps text-muted-foreground">
          {t("order")} <span dir="ltr">{order.number}</span>
        </p>
        <h1 className="mt-4 text-display text-[clamp(2.75rem,6vw,5rem)]">
          {placed ? t("thanks", { name: address.fullName.split(" ")[0] ?? "" }) : t("title")}
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
          {placed
            ? t("confirmation", { email: order.email })
            : t("placedOn", { date: date(order.createdAt) })}
        </p>
      </header>

      <div className="grid gap-x-16 gap-y-12 pt-10 lg:grid-cols-12">
        <section aria-labelledby="items-title" className="lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 id="items-title" className="label-caps">
              {t("items")}
            </h2>
            <StatusBadge status={order.status} />
          </div>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {order.lines.map((line) => (
              <li key={line.variantId} className="flex gap-4 py-5">
                <Link
                  href={`/p/${line.productSlug}`}
                  className="relative aspect-[4/5] w-20 shrink-0 bg-sand"
                  tabIndex={-1}
                  aria-hidden
                >
                  <Image src={line.image} alt="" fill sizes="80px" className="object-cover" />
                </Link>
                <div className="min-w-0 flex-1 text-sm">
                  <Link href={`/p/${line.productSlug}`} className="font-medium hover:underline">
                    {line.name[locale]}
                  </Link>
                  <p className="mt-1 text-muted-foreground">
                    {line.colorName[locale]} · {line.size} · {t("qty", { count: line.quantity })}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    <span dir="ltr">{line.sku}</span>
                  </p>
                </div>
                <p className="text-sm tabular-nums">{money(line.unitPrice * line.quantity)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-5 space-y-2 text-sm sm:ms-auto sm:max-w-xs">
            <div className="flex justify-between">
              <dt>{t("subtotal")}</dt>
              <dd className="tabular-nums">{money(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>{t("shipping")}</dt>
              <dd className="tabular-nums">
                {order.shipping === 0 ? t("free") : money(order.shipping)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-line pt-3">
              <dt className="label-caps">{t("total")}</dt>
              <dd className="text-xl tabular-nums">{money(order.total)}</dd>
            </div>
          </dl>
        </section>

        <div className="space-y-10 lg:col-span-5">
          <section aria-labelledby="delivery-title">
            <h2 id="delivery-title" className="label-caps">
              {t("deliverTo")}
            </h2>
            <address className="mt-3 text-sm leading-relaxed not-italic">
              {address.fullName}
              <br />
              {address.line1}
              {address.line2 && (
                <>
                  <br />
                  {address.line2}
                </>
              )}
              <br />
              {[address.postalCode, address.city, address.region].filter(Boolean).join(" ")}
              <br />
              {countryName(address.country, locale)}
              <br />
              <span dir="ltr">{address.phone}</span>
            </address>
          </section>

          <section aria-labelledby="payment-title">
            <h2 id="payment-title" className="label-caps">
              {t("payment")}
            </h2>
            <p className="mt-3 text-sm">
              {order.card
                ? t("paidWith", { brand: order.card.brand, last4: order.card.last4 })
                : t("cod", { amount: money(order.total) })}
            </p>
          </section>

          <section aria-labelledby="timeline-title">
            <h2 id="timeline-title" className="label-caps">
              {t("timeline")}
            </h2>
            <ol className="mt-4 space-y-4 border-s border-line ps-5">
              {[...order.events].reverse().map((event, i) => (
                <li key={`${event.status}-${event.at}`} className="relative text-sm">
                  <span
                    aria-hidden
                    className={cn(
                      "absolute -start-[1.6rem] top-1.5 size-2 rounded-full",
                      i === 0 ? "bg-ink" : "bg-line",
                    )}
                  />
                  <p className="font-medium">{t(`events.${event.status}`)}</p>
                  <p className="text-xs text-muted-foreground">{date(event.at, true)}</p>
                  {event.note && <p className="mt-1 text-xs">{event.note}</p>}
                </li>
              ))}
            </ol>
          </section>

          <div className="flex flex-wrap gap-3">
            <Link href="/shop" className={buttonVariants({ size: "xl" })}>
              {t("continue")}
            </Link>
            {order.userId && (
              <Link href="/account" className={buttonVariants({ size: "xl", variant: "outline" })}>
                {t("yourOrders")}
              </Link>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const t = useTranslations("orderStatus");
  return (
    <span
      className={cn(
        "inline-block px-2 py-0.5 label-caps text-xs",
        status === "cancelled"
          ? "bg-destructive/10 text-destructive"
          : status === "delivered"
            ? "bg-ink text-paper"
            : "border border-line",
      )}
    >
      {t(status)}
    </span>
  );
}

export function OrderSkeleton() {
  return (
    <div aria-hidden className="space-y-8">
      <div className="h-3 w-32 animate-pulse bg-sand/60" />
      <div className="h-16 w-2/3 animate-pulse bg-sand/60" />
      <div className="h-64 w-full animate-pulse bg-sand/60" />
    </div>
  );
}
