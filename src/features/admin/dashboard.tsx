"use client";

import { cn } from "cn";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { variantById } from "@/data";
import type { Order } from "@/domain/types";
import { StatusBadge } from "@/features/orders/order-view";
import { useStore } from "@/features/store/store";
import { Link } from "@/i18n/navigation";
import { localeConfig, type Locale } from "@/i18n/locales";
import { change, dashboardStats, type DayPoint } from "@/lib/admin-stats";
import { formatMoney } from "@/lib/pricing";
import { AdminHeading } from "./admin-shell";
import { loadCustomers, loadOrders, loadReviews, useLive } from "./use-live";

export const LOW_STOCK = 3;

export function Dashboard() {
  const t = useTranslations("admin.dashboard");
  const locale = useLocale() as Locale;
  const orders = useLive(loadOrders);
  const reviews = useLive(loadReviews);
  const customers = useLive(loadCustomers);
  const { stock } = useStore();
  // "Now" is fixed per data load so the 30-day window doesn't shift while rendering.
  const stats = useMemo(() => (orders ? dashboardStats(orders, new Date()) : null), [orders]);

  const lowStock = [...variantById.values()].filter(
    (v) => (stock[v.id] ?? v.stock) <= LOW_STOCK,
  ).length;
  const pendingReviews = reviews?.filter((r) => r.status === "pending").length ?? 0;
  // Whole dirhams: revenue converted from euros and dollars would otherwise show centimes.
  const mad = (amount: number) => formatMoney(Math.round(amount / 100) * 100, "MAD", locale);

  if (!stats || !orders) {
    return (
      <div aria-hidden className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-32 animate-pulse bg-sand/60" />
        ))}
      </div>
    );
  }

  return (
    <>
      <AdminHeading title={t("title")} intro={t("intro")} />

      <dl className="grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          label={t("revenue")}
          value={mad(stats.revenue)}
          delta={change(stats.revenue, stats.previousRevenue)}
        />
        <Kpi
          label={t("orders")}
          value={String(stats.orders)}
          delta={change(stats.orders, stats.previousOrders)}
        />
        <Kpi label={t("averageOrder")} value={mad(stats.averageOrder)} />
        <Kpi label={t("customers")} value={customers ? String(customers.length) : "–"} />
      </dl>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <ActionTile href="/admin/orders?status=open" count={stats.toFulfil} label={t("toFulfil")} />
        <ActionTile href="/admin/products?filter=low" count={lowStock} label={t("lowStock")} />
        <ActionTile href="/admin/reviews" count={pendingReviews} label={t("pendingReviews")} />
      </div>

      <section aria-labelledby="revenue-title" className="mt-12 border border-line bg-paper p-6">
        <h2 id="revenue-title" className="label-caps">
          {t("revenueChart")}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">{t("revenueChartNote")}</p>
        <RevenueChart series={stats.series} locale={locale} />
      </section>

      <div className="mt-12 grid gap-12 lg:grid-cols-2">
        <section aria-labelledby="top-title" className="min-w-0">
          <h2 id="top-title" className="label-caps">
            {t("topProducts")}
          </h2>
          {stats.topProducts.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">{t("noSales")}</p>
          ) : (
            <ol className="mt-4 divide-y divide-line border-y border-line text-sm">
              {stats.topProducts.map((product, i) => (
                <li key={product.slug} className="flex items-center gap-4 py-3">
                  <span className="w-4 text-muted-foreground tabular-nums">{i + 1}</span>
                  <Link href={`/p/${product.slug}`} className="flex-1 hover:underline">
                    {product.name[locale]}
                  </Link>
                  <span className="text-muted-foreground tabular-nums">
                    {t("units", { count: product.units })}
                  </span>
                  <span className="w-28 text-end tabular-nums">{mad(product.revenue)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section aria-labelledby="recent-title" className="min-w-0">
          <div className="flex items-baseline justify-between">
            <h2 id="recent-title" className="label-caps">
              {t("recentOrders")}
            </h2>
            <Link href="/admin/orders" className="link-underline text-xs">
              {t("allOrders")}
            </Link>
          </div>
          <RecentOrders orders={orders.slice(0, 6)} locale={locale} />
        </section>
      </div>
    </>
  );
}

function Kpi({ label, value, delta }: { label: string; value: string; delta?: number | null }) {
  const t = useTranslations("admin.dashboard");
  return (
    <div className="bg-paper p-5">
      <dt className="label-caps text-muted-foreground">{label}</dt>
      <dd className="mt-3 text-display text-4xl tabular-nums">{value}</dd>
      {delta !== undefined && (
        <dd className="mt-2 text-xs text-muted-foreground">
          {delta === null ? (
            t("noComparison")
          ) : (
            <>
              <span
                className={cn("tabular-nums", delta < 0 ? "text-destructive" : "text-foreground")}
              >
                {delta >= 0 ? "▲" : "▼"} {Math.abs(Math.round(delta * 100))}%
              </span>{" "}
              {t("vsPrevious")}
            </>
          )}
        </dd>
      )}
    </div>
  );
}

function ActionTile({ href, count, label }: { href: string; count: number; label: string }) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-4 border border-line px-5 py-4 transition-colors hover:border-ink"
    >
      <span className="text-sm">{label}</span>
      <span
        className={cn(
          "min-w-8 px-2 py-0.5 text-center text-sm tabular-nums",
          count > 0 ? "bg-ink text-paper" : "bg-sand text-muted-foreground",
        )}
      >
        {count}
      </span>
    </Link>
  );
}

/** Rounded-top bar path anchored on the baseline. */
function barPath(x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.min(radius, width / 2, height);
  return `M${x},${y + height}V${y + r}Q${x},${y} ${x + r},${y}H${x + width - r}Q${x + width},${y} ${x + width},${y + r}V${y + height}Z`;
}

/** Round up to 1, 2 or 5 × 10ⁿ so gridlines land on readable values. */
function niceMax(value: number) {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 5, 10].find((m) => m * power >= value) ?? 10) * power;
}

/**
 * Daily revenue, one bar per day. Single series, so no legend (the title names it);
 * hovering or focusing a day shows its figures; a table carries the data for screen
 * readers. Time runs left to right in every language.
 */
function RevenueChart({ series, locale }: { series: DayPoint[]; locale: Locale }) {
  const t = useTranslations("admin.dashboard");
  const [active, setActive] = useState<number | null>(null);
  const W = 720;
  const H = 220;
  const pad = { top: 12, right: 0, bottom: 24, left: 56 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;
  const max = niceMax(Math.max(...series.map((p) => p.revenue)));
  const step = plotW / series.length;
  const barW = Math.max(2, step - 2); // 2px gap between bars
  const ticks = [0, max / 2, max];

  const dayLabel = (day: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(localeConfig[locale].intl, options).format(new Date(`${day}T12:00`));
  const short = (amount: number) =>
    new Intl.NumberFormat(localeConfig[locale].intl, { notation: "compact" }).format(amount / 100);
  // Whole dirhams: revenue converted from euros and dollars would otherwise show centimes.
  const mad = (amount: number) => formatMoney(Math.round(amount / 100) * 100, "MAD", locale);
  const point = active === null ? null : series[active]!;

  return (
    <div dir="ltr" className="relative mt-6">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label={t("revenueChart")}
        onMouseLeave={() => setActive(null)}
      >
        {ticks.map((tick) => {
          const y = pad.top + plotH - (tick / max) * plotH;
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={W - pad.right}
                y1={y}
                y2={y}
                className="stroke-line"
                strokeWidth={1}
              />
              <text
                x={pad.left - 8}
                y={y}
                dy="0.32em"
                textAnchor="end"
                className="fill-muted-foreground text-[11px] tabular-nums"
              >
                {short(tick)}
              </text>
            </g>
          );
        })}

        {series.map((p, i) => {
          const h = (p.revenue / max) * plotH;
          const x = pad.left + i * step + 1;
          return (
            <g key={p.day}>
              {h > 0 && (
                <path
                  d={barPath(x, pad.top + plotH - h, barW, h, 4)}
                  className={cn(
                    "fill-chart transition-opacity",
                    active !== null && active !== i && "opacity-40",
                  )}
                />
              )}
              {/* Hit target: the whole column, taller and wider than the bar. */}
              <rect
                x={pad.left + i * step}
                y={pad.top}
                width={step}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setActive(i)}
              />
              {i % 7 === 0 && (
                <text
                  x={x + barW / 2}
                  y={H - 6}
                  textAnchor="middle"
                  className="fill-muted-foreground text-[11px]"
                >
                  {dayLabel(p.day, { day: "numeric", month: "short" })}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {point && (
        <div
          role="status"
          className="pointer-events-none absolute top-0 border border-line bg-paper px-3 py-2 text-xs shadow-sm"
          style={{
            left: `${((pad.left + active! * step + step / 2) / W) * 100}%`,
            transform: `translateX(${active! > series.length / 2 ? "-105%" : "5%"})`,
          }}
        >
          <p className="font-medium">{dayLabel(point.day, { dateStyle: "medium" })}</p>
          <p className="mt-0.5 tabular-nums">{mad(point.revenue)}</p>
          <p className="text-muted-foreground">{t("ordersCount", { count: point.orders })}</p>
        </div>
      )}

      <details className="mt-4 text-xs">
        <summary className="cursor-pointer text-muted-foreground">{t("showTable")}</summary>
        <table className="mt-3 w-full max-w-md tabular-nums">
          <thead>
            <tr className="border-b border-line text-start">
              <th scope="col" className="py-1 text-start font-medium">
                {t("day")}
              </th>
              <th scope="col" className="py-1 text-end font-medium">
                {t("orders")}
              </th>
              <th scope="col" className="py-1 text-end font-medium">
                {t("revenue")}
              </th>
            </tr>
          </thead>
          <tbody>
            {series.map((p) => (
              <tr key={p.day} className="border-b border-line/60">
                <th scope="row" className="py-1 text-start font-normal">
                  {dayLabel(p.day, { dateStyle: "medium" })}
                </th>
                <td className="py-1 text-end">{p.orders}</td>
                <td className="py-1 text-end">{mad(p.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

function RecentOrders({ orders, locale }: { orders: Order[]; locale: Locale }) {
  const date = new Intl.DateTimeFormat(localeConfig[locale].intl, { dateStyle: "medium" });
  return (
    <ul className="mt-4 divide-y divide-line border-y border-line text-sm">
      {orders.map((order) => (
        <li key={order.number}>
          <Link
            href={`/admin/orders?order=${order.number}`}
            className="flex items-center gap-4 py-3 hover:bg-sand/30"
          >
            <span className="w-20 font-medium" dir="ltr">
              {order.number}
            </span>
            <span className="min-w-0 flex-1 truncate text-muted-foreground">
              {order.address.fullName} · {date.format(new Date(order.createdAt))}
            </span>
            <StatusBadge status={order.status} />
            <span className="w-24 text-end tabular-nums">
              {formatMoney(order.total, order.currency, locale)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
