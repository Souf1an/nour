"use client";

import { ChevronRightIcon } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { Order } from "@/domain/types";
import { Link } from "@/i18n/navigation";
import { localeConfig, type Locale } from "@/i18n/locales";
import { formatMoney } from "@/lib/pricing";
import { getApi } from "@/services";
import { StatusBadge } from "./order-view";

/** The signed-in customer's orders, newest first. */
export function OrderHistory() {
  const t = useTranslations("account");
  const locale = useLocale() as Locale;
  const [orders, setOrders] = useState<Order[] | null>(null);

  useEffect(() => {
    const api = getApi();
    let active = true;
    const load = () =>
      api.orders.listMine().then(
        (list) => active && setOrders(list),
        () => active && setOrders([]),
      );
    void load();
    const unsubscribe = api.subscribe(() => void load());
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  if (!orders) return <div aria-hidden className="mt-6 h-40 animate-pulse bg-sand/60" />;
  if (orders.length === 0) {
    return (
      <p className="mt-6 text-sm text-muted-foreground">
        {t("noOrders")}{" "}
        <Link href="/shop" className="link-underline text-foreground">
          {t("startShopping")}
        </Link>
      </p>
    );
  }

  const date = new Intl.DateTimeFormat(localeConfig[locale].intl, { dateStyle: "medium" });
  return (
    <ul className="mt-6 divide-y divide-line border-y border-line">
      {orders.map((order) => {
        const count = order.lines.reduce((sum, l) => sum + l.quantity, 0);
        return (
          <li key={order.number}>
            <Link
              href={`/orders/${order.number}`}
              className="group flex items-center gap-4 py-4 transition-colors hover:bg-sand/30"
            >
              <div className="flex [&>*+*]:-ms-3">
                {order.lines.slice(0, 3).map((line) => (
                  <div
                    key={line.variantId}
                    className="relative aspect-[4/5] w-11 overflow-hidden border-2 border-background bg-sand"
                  >
                    <Image src={line.image} alt="" fill sizes="44px" className="object-cover" />
                  </div>
                ))}
              </div>
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-medium">
                  <span className="sr-only">{t("orderLabel")} </span>
                  <span dir="ltr">{order.number}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {date.format(new Date(order.createdAt))} · {t("itemCount", { count })}
                </p>
              </div>
              <StatusBadge status={order.status} />
              <p className="w-24 text-end text-sm tabular-nums max-sm:hidden">
                {formatMoney(order.total, order.currency, locale)}
              </p>
              <ChevronRightIcon
                aria-hidden
                className="size-4 text-muted-foreground rtl:rotate-180"
                strokeWidth={1.5}
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
