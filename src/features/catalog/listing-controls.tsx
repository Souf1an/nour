"use client";

import { cn } from "cn";
import { ChevronDownIcon, SlidersHorizontalIcon, XIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useOptimistic, useState, useTransition, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { localeConfig } from "@/i18n/locales";
import { usePathname, useRouter } from "@/i18n/navigation";
import {
  activeFilterCount,
  sortOptions,
  toSearchParams,
  type CatalogQuery,
  type PriceBandId,
  type SortOption,
} from "@/lib/catalog-query";

export type FacetOption = { value: string; label: string; count: number; hex?: string };
export type FacetOptions = {
  colors: FacetOption[];
  sizes: FacetOption[];
  prices: FacetOption[];
  inStock: number;
};

const toggle = (list: string[], value: string) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

/**
 * Filter + sort controls for a listing. Every change rewrites the URL (the single source
 * of truth); the server re-renders the grid and the transition keeps the old results
 * visible, dimmed, until the new ones arrive.
 */
export function ListingControls({
  query,
  facets,
  total,
  children,
}: {
  query: CatalogQuery;
  facets: FacetOptions;
  total: number;
  children: ReactNode;
}) {
  const t = useTranslations("catalog");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [current, setCurrent] = useOptimistic(query);
  const [open, setOpen] = useState(false);
  const filterCount = activeFilterCount(current);

  function update(patch: Partial<CatalogQuery>) {
    const next = { ...current, ...patch };
    startTransition(() => {
      setCurrent(next);
      const search = toSearchParams(next).toString();
      router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
    });
  }

  const clearFilters = () => update({ colors: [], sizes: [], price: null, inStock: false });

  const label = (options: FacetOption[], value: string) =>
    options.find((o) => o.value === value)?.label ?? value;

  const chips = [
    ...current.colors.map((v) => ({
      key: `c-${v}`,
      label: label(facets.colors, v),
      remove: () => update({ colors: toggle(current.colors, v) }),
    })),
    ...current.sizes.map((v) => ({
      key: `s-${v}`,
      label: v,
      remove: () => update({ sizes: toggle(current.sizes, v) }),
    })),
    ...(current.price
      ? [
          {
            key: "p",
            label: label(facets.prices, current.price),
            remove: () => update({ price: null }),
          },
        ]
      : []),
    ...(current.inStock
      ? [{ key: "st", label: t("inStockOnly"), remove: () => update({ inStock: false }) }]
      : []),
  ];

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-y border-line py-3">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className="inline-flex h-10 items-center gap-2 label-caps">
            <SlidersHorizontalIcon aria-hidden className="size-4" strokeWidth={1.5} />
            {filterCount ? t("filterWithCount", { count: filterCount }) : t("filter")}
          </SheetTrigger>
          <SheetContent
            side={localeConfig[locale].dir === "rtl" ? "left" : "right"}
            showCloseButton={false}
            className="w-[92vw] max-w-md gap-0 border-line bg-background p-0"
          >
            <div className="flex items-center justify-between border-b border-line py-2 ps-6 pe-3">
              <SheetTitle className="label-caps">{t("filtersTitle")}</SheetTitle>
              <SheetClose
                aria-label={t("closeFilters")}
                className="inline-flex size-11 items-center justify-center"
              >
                <XIcon aria-hidden className="size-5" strokeWidth={1.5} />
              </SheetClose>
            </div>

            <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
              {facets.colors.length > 0 && (
                <fieldset>
                  <legend className="label-caps text-muted-foreground">{t("colour")}</legend>
                  <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1">
                    {facets.colors.map((option) => (
                      <label
                        key={option.value}
                        className="flex cursor-pointer items-center gap-3 py-1.5 text-sm"
                      >
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={current.colors.includes(option.value)}
                          onChange={() => update({ colors: toggle(current.colors, option.value) })}
                        />
                        <span
                          aria-hidden
                          className="size-5 shrink-0 rounded-full border border-ink/15 ring-offset-2 ring-offset-background peer-checked:ring-1 peer-checked:ring-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ink"
                          style={{ backgroundColor: option.hex }}
                        />
                        <span className="peer-checked:font-medium">{option.label}</span>
                        <span className="ms-auto text-xs text-muted-foreground tabular-nums">
                          {option.count}
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              {facets.sizes.length > 0 && (
                <fieldset>
                  <legend className="label-caps text-muted-foreground">{t("size")}</legend>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {facets.sizes.map((option) => (
                      <label key={option.value} className="cursor-pointer">
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={current.sizes.includes(option.value)}
                          onChange={() => update({ sizes: toggle(current.sizes, option.value) })}
                        />
                        <span className="flex h-11 min-w-14 items-center justify-center border border-line px-3 text-sm transition-colors peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink hover:border-ink">
                          {option.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              {facets.prices.length > 0 && (
                <fieldset>
                  <legend className="label-caps text-muted-foreground">{t("price")}</legend>
                  <div className="mt-4 space-y-1">
                    {facets.prices.map((option) => (
                      <label
                        key={option.value}
                        className="flex cursor-pointer items-center gap-3 py-1.5 text-sm"
                      >
                        <input
                          type="checkbox"
                          className="size-4 accent-ink"
                          checked={current.price === option.value}
                          onChange={() =>
                            update({
                              price:
                                current.price === option.value
                                  ? null
                                  : (option.value as PriceBandId),
                            })
                          }
                        />
                        <span className="tabular-nums">{option.label}</span>
                        <span className="ms-auto text-xs text-muted-foreground tabular-nums">
                          {option.count}
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              <fieldset>
                <legend className="label-caps text-muted-foreground">{t("availability")}</legend>
                <label className="mt-4 flex cursor-pointer items-center gap-3 py-1.5 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-ink"
                    checked={current.inStock}
                    onChange={() => update({ inStock: !current.inStock })}
                  />
                  {t("inStockOnly")}
                  <span className="ms-auto text-xs text-muted-foreground tabular-nums">
                    {facets.inStock}
                  </span>
                </label>
              </fieldset>
            </div>

            <div className="flex gap-3 border-t border-line p-4">
              <Button
                variant="outline"
                size="xl"
                className="flex-1 border-line"
                disabled={filterCount === 0}
                onClick={clearFilters}
              >
                {t("clearAll")}
              </Button>
              <SheetClose render={<Button size="xl" className="flex-[2]" />} aria-live="polite">
                {t("showResults", { count: total })}
              </SheetClose>
            </div>
          </SheetContent>
        </Sheet>

        {chips.length > 0 && (
          <ul className="flex flex-wrap items-center gap-2 max-md:order-last max-md:w-full">
            {chips.map((chip) => (
              <li key={chip.key}>
                <button
                  type="button"
                  onClick={chip.remove}
                  aria-label={t("removeFilter", { label: chip.label })}
                  className="inline-flex h-8 items-center gap-1.5 border border-line ps-3 pe-2 text-xs transition-colors hover:border-ink"
                >
                  {chip.label}
                  <XIcon aria-hidden className="size-3" />
                </button>
              </li>
            ))}
            <li>
              <button type="button" onClick={clearFilters} className="link-underline py-1 text-xs">
                {t("clearAll")}
              </button>
            </li>
          </ul>
        )}

        <div className="ms-auto flex items-center gap-6">
          <p aria-live="polite" className="text-xs text-muted-foreground tabular-nums">
            {t("results", { count: total })}
          </p>
          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex h-10 items-center gap-1.5 label-caps">
              <span className="max-sm:sr-only">{t("sortBy")}:</span>
              <span className="tracking-normal normal-case sm:text-foreground">
                {t(`sortOptions.${current.sort}`)}
              </span>
              <ChevronDownIcon aria-hidden className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-60 border border-line p-1 shadow-none ring-0"
            >
              <DropdownMenuRadioGroup
                value={current.sort}
                onValueChange={(value) => update({ sort: value as SortOption })}
              >
                {sortOptions.map((option) => (
                  <DropdownMenuRadioItem key={option} value={option} className="px-3 py-2 text-sm">
                    {t(`sortOptions.${option}`)}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div
        aria-busy={pending}
        className={cn("mt-8 transition-opacity duration-300 lg:mt-10", pending && "opacity-40")}
      >
        {children}
      </div>
    </>
  );
}
