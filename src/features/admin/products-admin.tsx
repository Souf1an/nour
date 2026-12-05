"use client";

import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { categoryBySlug, colorByCode, products } from "@/data";
import type { Product, Variant } from "@/domain/types";
import { useStore } from "@/features/store/store";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import { formatMoney } from "@/lib/pricing";
import { getApi } from "@/services";
import { AdminHeading } from "./admin-shell";
import { LOW_STOCK } from "./dashboard";

/**
 * Catalogue and stock. Product content (copy, photography, prices) is published with the
 * catalogue; stock levels are live and editable here, and the storefront and checkout
 * use them immediately.
 */
export function ProductsAdmin() {
  const t = useTranslations("admin.products");
  const locale = useLocale() as Locale;
  const { stock } = useStore();
  const [query, setQuery] = useState("");
  const linkedToLow = useSearchParams().get("filter") === "low";
  const [lowOnly, setLowOnly] = useState(linkedToLow);
  const [expanded, setExpanded] = useState<string | null>(null);

  const level = (v: Variant) => stock[v.id] ?? v.stock;
  const q = query.trim().toLowerCase();
  const visible = products.filter(
    (p) =>
      (!q ||
        p.name[locale].toLowerCase().includes(q) ||
        p.variants.some((v) => v.sku.toLowerCase().includes(q))) &&
      (!lowOnly || p.variants.some((v) => level(v) <= LOW_STOCK)),
  );

  return (
    <>
      <AdminHeading title={t("title")} intro={t("intro")} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={lowOnly}
            onChange={(event) => setLowOnly(event.target.checked)}
            className="size-4 accent-ink"
          />
          {t("lowOnly", { count: LOW_STOCK })}
        </label>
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

      <ul className="mt-6 divide-y divide-line border-y border-line">
        {visible.map((product) => {
          const total = product.variants.reduce((sum, v) => sum + level(v), 0);
          const low = product.variants.filter((v) => level(v) <= LOW_STOCK).length;
          const isOpen = expanded === product.slug;
          return (
            <li key={product.slug}>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`stock-${product.slug}`}
                onClick={() => setExpanded(isOpen ? null : product.slug)}
                className="flex w-full items-center gap-4 py-3 text-start text-sm hover:bg-sand/30"
              >
                <span className="relative aspect-[4/5] w-11 shrink-0 bg-sand">
                  {product.images[0] && (
                    <Image
                      src={product.images[0].src}
                      alt=""
                      fill
                      sizes="44px"
                      className="object-cover"
                    />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{product.name[locale]}</span>
                  <span className="block text-xs text-muted-foreground">
                    {categoryBySlug.get(product.category)?.name[locale]} ·{" "}
                    {t("variants", { count: product.variants.length })}
                  </span>
                </span>
                {low > 0 && (
                  <span className="bg-clay/10 px-2 py-0.5 text-xs text-clay">
                    {t("lowCount", { count: low })}
                  </span>
                )}
                <span className="w-24 text-end tabular-nums max-sm:hidden">
                  {formatMoney(product.basePrice, "MAD", locale)}
                </span>
                <span className="w-20 text-end text-muted-foreground tabular-nums">
                  {t("units", { count: total })}
                </span>
                <ChevronDownIcon
                  aria-hidden
                  className={cn("size-4 shrink-0 transition-transform", isOpen && "rotate-180")}
                />
              </button>
              {isOpen && (
                <div id={`stock-${product.slug}`} className="pb-6">
                  <StockGrid product={product} level={level} />
                  <Link
                    href={`/p/${product.slug}`}
                    className="mt-3 inline-block link-underline text-xs"
                  >
                    {t("viewInStore")}
                  </Link>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {visible.length === 0 && (
        <p className="py-10 text-center text-sm text-muted-foreground">{t("none")}</p>
      )}
    </>
  );
}

/** Colour × size grid of stock inputs; each cell saves on blur or Enter. */
function StockGrid({ product, level }: { product: Product; level: (v: Variant) => number }) {
  const t = useTranslations("admin.products");
  const locale = useLocale() as Locale;
  return (
    <div className="overflow-x-auto">
      <table className="text-sm">
        <thead>
          <tr>
            <th
              scope="col"
              className="pe-4 pb-2 text-start text-xs font-normal text-muted-foreground"
            >
              {t("colour")}
            </th>
            {product.sizes.map((size) => (
              <th
                key={size}
                scope="col"
                className="px-1 pb-2 text-xs font-normal text-muted-foreground"
              >
                {size}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {product.colors.map((code) => {
            const color = colorByCode.get(code)!;
            return (
              <tr key={code}>
                <th scope="row" className="py-1 pe-4 text-start font-normal whitespace-nowrap">
                  <span
                    aria-hidden
                    className="me-2 inline-block size-3 rounded-full border border-ink/15 align-middle"
                    style={{ backgroundColor: color.hex }}
                  />
                  {color.name[locale]}
                </th>
                {product.sizes.map((size) => {
                  const variant = product.variants.find((v) => v.color === code && v.size === size);
                  return (
                    <td key={size} className="px-1 py-1">
                      {variant ? (
                        <StockInput
                          key={level(variant)}
                          variant={variant}
                          value={level(variant)}
                          label={t("stockFor", { sku: variant.sku })}
                        />
                      ) : (
                        <span className="block w-16 text-center text-muted-foreground">–</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function StockInput({ variant, value, label }: { variant: Variant; value: number; label: string }) {
  const [draft, setDraft] = useState(String(value));
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");

  async function save() {
    const next = Number(draft);
    if (draft === String(value)) return;
    if (!Number.isInteger(next) || next < 0 || next > 9999) {
      setState("error");
      return;
    }
    setState("saving");
    try {
      await getApi().admin.setStock(variant.id, next);
      setState("idle"); // the store reloads and re-keys this input with the new value
    } catch {
      setState("error");
    }
  }

  return (
    <input
      type="number"
      inputMode="numeric"
      min={0}
      max={9999}
      aria-label={label}
      aria-invalid={state === "error" || undefined}
      value={draft}
      onChange={(event) => {
        setDraft(event.target.value);
        setState("idle");
      }}
      onBlur={save}
      onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
      className={cn(
        "h-9 w-16 border bg-transparent text-center tabular-nums outline-none focus:border-ink aria-invalid:border-destructive",
        value <= LOW_STOCK ? "border-clay/50 text-clay" : "border-line",
        state === "saving" && "opacity-50",
      )}
    />
  );
}
