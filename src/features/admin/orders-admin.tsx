"use client";

import { XIcon } from "lucide-react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { nextStatuses } from "@/domain/order-status";
import type { Order, OrderStatus } from "@/domain/types";
import { countryName } from "@/features/checkout/countries";
import { StatusBadge } from "@/features/orders/order-view";
import { localeConfig, type Locale } from "@/i18n/locales";
import { usePathname, useRouter } from "@/i18n/navigation";
import { formatMoney } from "@/lib/pricing";
import { getApi, isApiError } from "@/services";
import { AdminHeading } from "./admin-shell";
import { loadOrders, useLive } from "./use-live";

const FILTERS = ["all", "open", "pending", "paid", "shipped", "delivered", "cancelled"] as const;
type Filter = (typeof FILTERS)[number];

const matches = (order: Order, filter: Filter) =>
  filter === "all" ||
  (filter === "open"
    ? order.status === "pending" || order.status === "paid"
    : order.status === filter);

/** Orders: status filters and search in the URL, details and actions in a side sheet. */
export function OrdersAdmin() {
  const t = useTranslations("admin.orders");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const orders = useLive(loadOrders);

  const filterParam = params.get("status");
  const filter: Filter = FILTERS.includes(filterParam as Filter) ? (filterParam as Filter) : "all";
  const [query, setQuery] = useState("");
  const openNumber = params.get("order");

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const search = next.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
  };

  if (!orders) return <div aria-hidden className="h-96 animate-pulse bg-sand/60" />;

  const q = query.trim().toLowerCase();
  const visible = orders.filter(
    (o) =>
      matches(o, filter) &&
      (!q ||
        o.number.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.address.fullName.toLowerCase().includes(q)),
  );
  const date = new Intl.DateTimeFormat(localeConfig[locale].intl, { dateStyle: "medium" });
  const open = orders.find((o) => o.number === openNumber) ?? null;

  return (
    <>
      <AdminHeading title={t("title")} intro={t("intro")} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="group" aria-label={t("filter")} className="flex flex-wrap gap-1">
          {FILTERS.map((f) => {
            const count = orders.filter((o) => matches(o, f)).length;
            return (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setParam("status", f === "all" ? null : f)}
                className="border border-line px-3 py-1.5 text-sm transition-colors hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper"
              >
                {t(`filters.${f}`)} <span className="tabular-nums opacity-70">{count}</span>
              </button>
            );
          })}
        </div>
        <label className="w-full sm:w-72">
          <span className="sr-only">{t("search")}</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("search")}
            className="h-10 w-full border border-line bg-transparent px-3 text-sm outline-none focus:border-ink"
          />
        </label>
      </div>

      <div className="mt-6 overflow-x-auto border-y border-line">
        <table className="w-full min-w-[44rem] text-sm">
          <thead>
            <tr className="border-b border-line text-start label-caps text-muted-foreground">
              <th scope="col" className="py-3 pe-4 text-start font-normal">
                {t("number")}
              </th>
              <th scope="col" className="py-3 pe-4 text-start font-normal">
                {t("date")}
              </th>
              <th scope="col" className="py-3 pe-4 text-start font-normal">
                {t("customer")}
              </th>
              <th scope="col" className="py-3 pe-4 text-start font-normal">
                {t("payment")}
              </th>
              <th scope="col" className="py-3 pe-4 text-start font-normal">
                {t("status")}
              </th>
              <th scope="col" className="py-3 text-end font-normal">
                {t("total")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {visible.map((order) => (
              <tr key={order.number} className="hover:bg-sand/30">
                <td className="py-3 pe-4">
                  <button
                    type="button"
                    onClick={() => setParam("order", order.number)}
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    <span dir="ltr">{order.number}</span>
                  </button>
                </td>
                <td className="py-3 pe-4 text-muted-foreground">
                  {date.format(new Date(order.createdAt))}
                </td>
                <td className="py-3 pe-4">
                  {order.address.fullName}
                  <span className="block text-xs text-muted-foreground">{order.email}</span>
                </td>
                <td className="py-3 pe-4 text-muted-foreground">
                  {order.paymentMethod === "card" ? t("card") : t("cod")}
                </td>
                <td className="py-3 pe-4">
                  <StatusBadge status={order.status} />
                </td>
                <td className="py-3 text-end tabular-nums">
                  {formatMoney(order.total, order.currency, locale)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {visible.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">{t("none")}</p>
        )}
      </div>

      <Sheet open={open !== null} onOpenChange={(value) => !value && setParam("order", null)}>
        <SheetContent
          side={localeConfig[locale].dir === "rtl" ? "left" : "right"}
          showCloseButton={false}
          className="gap-0 border-line bg-background p-0 data-[side=left]:w-[94vw] data-[side=left]:max-w-lg data-[side=right]:w-[94vw] data-[side=right]:max-w-lg data-[side=left]:sm:max-w-lg data-[side=right]:sm:max-w-lg"
        >
          {open && <OrderDetail key={open.number} order={open} />}
        </SheetContent>
      </Sheet>
    </>
  );
}

function OrderDetail({ order }: { order: Order }) {
  const t = useTranslations("admin.orders");
  const tStatus = useTranslations("orderStatus");
  const locale = useLocale() as Locale;
  const [note, setNote] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const money = (amount: number) => formatMoney(amount, order.currency, locale);
  const when = (iso: string) =>
    new Intl.DateTimeFormat(localeConfig[locale].intl, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));

  function move(status: OrderStatus) {
    if (status === "cancelled" && !confirmCancel) {
      setConfirmCancel(true);
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        await getApi().admin.setOrderStatus(order.number, status, note || undefined);
        setNote("");
        setConfirmCancel(false);
      } catch (cause) {
        setError(isApiError(cause) && cause.code === "conflict" ? t("conflict") : t("error"));
      }
    });
  }

  const actions = nextStatuses(order.status);
  const { address } = order;

  return (
    <>
      <div className="flex items-center justify-between border-b border-line py-2 ps-6 pe-3">
        <SheetTitle className="font-sans label-caps">
          {t("order")} <span dir="ltr">{order.number}</span>
        </SheetTitle>
        <SheetClose
          aria-label={t("close")}
          className="inline-flex size-11 items-center justify-center"
        >
          <XIcon aria-hidden className="size-5" strokeWidth={1.5} />
        </SheetClose>
      </div>
      <div className="flex-1 space-y-8 overflow-y-auto p-6 text-sm">
        <div className="flex items-center justify-between">
          <StatusBadge status={order.status} />
          <span className="text-muted-foreground">{when(order.createdAt)}</span>
        </div>

        {actions.length > 0 && (
          <section aria-labelledby="actions-title" className="border border-line p-4">
            <h3 id="actions-title" className="label-caps">
              {t("update")}
            </h3>
            <label className="mt-3 block">
              <span className="text-xs text-muted-foreground">{t("note")}</span>
              <input
                value={note}
                maxLength={200}
                onChange={(event) => setNote(event.target.value)}
                placeholder={t("notePlaceholder")}
                className="mt-1 h-10 w-full border border-line bg-transparent px-3 outline-none focus:border-ink"
              />
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              {actions.map((status) => (
                <Button
                  key={status}
                  size="xl"
                  variant={status === "cancelled" ? "destructive" : "default"}
                  disabled={pending}
                  onClick={() => move(status)}
                  className="h-10 px-4"
                >
                  {status === "cancelled" && confirmCancel
                    ? t("confirmCancel")
                    : t("markAs", { status: tStatus(status) })}
                </Button>
              ))}
            </div>
            {confirmCancel && (
              <p className="mt-2 text-xs text-muted-foreground">{t("cancelNote")}</p>
            )}
            <p role="alert" className="mt-2 text-xs text-destructive empty:hidden">
              {error}
            </p>
          </section>
        )}

        <section>
          <h3 className="label-caps">{t("items")}</h3>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {order.lines.map((line) => (
              <li key={line.variantId} className="flex gap-3 py-3">
                <div className="relative aspect-[4/5] w-12 shrink-0 bg-sand">
                  <Image src={line.image} alt="" fill sizes="48px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p>{line.name[locale]}</p>
                  <p className="text-xs text-muted-foreground">
                    {line.colorName[locale]} · {line.size} · ×{line.quantity} ·{" "}
                    <span dir="ltr">{line.sku}</span>
                  </p>
                </div>
                <p className="tabular-nums">{money(line.unitPrice * line.quantity)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1">
            <div className="flex justify-between">
              <dt>{t("shipping")}</dt>
              <dd className="tabular-nums">{money(order.shipping)}</dd>
            </div>
            <div className="flex justify-between font-medium">
              <dt>{t("total")}</dt>
              <dd className="tabular-nums">{money(order.total)}</dd>
            </div>
            {order.currency !== "MAD" && (
              <div className="flex justify-between text-xs text-muted-foreground">
                <dt>{t("inMad")}</dt>
                <dd className="tabular-nums">{formatMoney(order.totalBase, "MAD", locale)}</dd>
              </div>
            )}
          </dl>
        </section>

        <div className="grid gap-6 sm:grid-cols-2">
          <section>
            <h3 className="label-caps">{t("customer")}</h3>
            <address className="mt-2 leading-relaxed not-italic">
              {address.fullName}
              <br />
              {order.email}
              <br />
              <span dir="ltr">{address.phone}</span>
              <br />
              {address.line1}
              {address.line2 && `, ${address.line2}`}
              <br />
              {[address.postalCode, address.city].filter(Boolean).join(" ")},{" "}
              {countryName(address.country, locale)}
            </address>
            <p className="mt-2 text-xs text-muted-foreground">
              {order.userId ? t("account") : t("guest")}
            </p>
          </section>
          <section>
            <h3 className="label-caps">{t("payment")}</h3>
            <p className="mt-2">
              {order.card ? `${order.card.brand} •••• ${order.card.last4}` : t("cod")}
            </p>
          </section>
        </div>

        <section>
          <h3 className="label-caps">{t("history")}</h3>
          <ol className="mt-3 space-y-3 border-s border-line ps-4">
            {[...order.events].reverse().map((event) => (
              <li key={`${event.status}-${event.at}`}>
                <p className="font-medium">{tStatus(event.status)}</p>
                <p className="text-xs text-muted-foreground">{when(event.at)}</p>
                {event.note && <p className="mt-0.5 text-xs">“{event.note}”</p>}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
