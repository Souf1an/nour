"use client";

import { cn } from "cn";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { SizeGuideKind } from "@/content/size-guide";
import { getApi, isApiError } from "@/services";
import { SizeGuide } from "./size-guide";

export type ProductViewData = {
  slug: string;
  images: { id: string; src: string; alt: string; color: string | null }[];
  colors: { code: string; hex: string; name: string }[];
  sizes: string[];
  variants: { id: string; sku: string; color: string; size: string; stock: number }[];
  sizeGuide: SizeGuideKind | null;
};

type Status =
  { kind: "idle" } | { kind: "adding" } | { kind: "added" } | { kind: "error"; message: string };

const LOW_STOCK = 3;

const subscribeToHistory = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};
const readColorParam = () => new URLSearchParams(window.location.search).get("color");

/**
 * Product page body: gallery + purchase panel. Colour lives in the URL (?color=sand) so a
 * shared link opens the right colourway. Stock starts from the catalogue snapshot and is
 * refreshed from the API after hydration (orders placed in this browser reduce it).
 * `header` and `details` are server-rendered slots (title, price, accordions).
 */
export function ProductView({
  data,
  header,
  details,
}: {
  data: ProductViewData;
  header: ReactNode;
  details: ReactNode;
}) {
  const t = useTranslations("product");
  const [stock, setStock] = useState(() =>
    Object.fromEntries(data.variants.map((v) => [v.id, v.stock])),
  );
  const stockFor = (color: string, size: string) => {
    const variant = data.variants.find((v) => v.color === color && v.size === size);
    return variant ? (stock[variant.id] ?? 0) : 0;
  };
  const colorInStock = (color: string) => data.sizes.some((s) => stockFor(color, s) > 0);

  // Colour: the shopper's pick, else ?color= from a shared link, else the first in stock.
  // The URL is read as an external store: null on the server, so hydration matches.
  const urlColor = useSyncExternalStore(subscribeToHistory, readColorParam, () => null);
  const [picked, setPicked] = useState<string | null>(null);
  const color =
    [picked, urlColor].find((c) => c && data.colors.some((x) => x.code === c)) ??
    data.colors.find((c) => colorInStock(c.code))?.code ??
    data.colors[0]!.code;

  const [size, setSize] = useState<string | null>(data.sizes.length === 1 ? data.sizes[0]! : null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const gallery = useRef<HTMLUListElement>(null);

  // Live stock from the API (orders placed in this browser reduce it).
  useEffect(() => {
    let cancelled = false;
    getApi()
      .catalog.stock()
      .then((live) => !cancelled && setStock((prev) => ({ ...prev, ...live })))
      .catch(() => {}); // keep the catalogue snapshot
    return () => {
      cancelled = true;
    };
  }, []);

  const selectColor = (code: string) => {
    setPicked(code);
    setStatus({ kind: "idle" });
    gallery.current?.scrollTo({ left: 0 });
    const url = new URL(window.location.href);
    url.searchParams.set("color", code);
    window.history.replaceState(null, "", url);
  };

  const images = (() => {
    const forColor = data.images.filter((img) => img.color === null || img.color === color);
    return forColor.length ? forColor : data.images;
  })();
  const colorName = data.colors.find((c) => c.code === color)?.name ?? "";
  const selected = size ? data.variants.find((v) => v.color === color && v.size === size) : null;
  const selectedStock = size ? stockFor(color, size) : null;
  const soldOutColour = !colorInStock(color);

  async function addToBag() {
    if (!selected || !selectedStock) {
      setStatus({ kind: "error", message: t("selectSize") });
      return;
    }
    setStatus({ kind: "adding" });
    try {
      await getApi().cart.add(selected.id);
      setStatus({ kind: "added" });
    } catch (error) {
      const available =
        isApiError(error) && error.code === "out_of_stock" ? error.details?.available : null;
      setStatus({
        kind: "error",
        message:
          typeof available === "number" ? t("errorStock", { count: available }) : t("errorGeneric"),
      });
    }
  }

  return (
    <div className="grid gap-x-10 gap-y-8 lg:grid-cols-12">
      {/* Gallery: swipe on mobile, two-up grid on larger screens */}
      <section aria-label={t("gallery")} className="-mx-4 sm:-mx-6 lg:col-span-7 lg:mx-0">
        <ul
          ref={gallery}
          className={cn(
            "flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto md:grid md:gap-1 md:overflow-visible",
            images.length > 1 ? "md:grid-cols-2" : "md:grid-cols-1",
          )}
        >
          {images.map((image, i) => (
            <li key={image.id} className="relative aspect-[4/5] w-full shrink-0 snap-start bg-sand">
              <Image
                src={image.src}
                alt={image.alt}
                fill
                priority={i === 0}
                sizes={
                  images.length > 1
                    ? "(min-width: 768px) 30vw, 100vw"
                    : "(min-width: 1024px) 58vw, 100vw"
                }
                className="object-cover"
              />
              {images.length > 1 && (
                <span
                  aria-hidden
                  className="absolute end-3 bottom-3 bg-paper/85 px-2 py-0.5 text-xs tabular-nums md:hidden"
                >
                  {t("imageCount", { index: i + 1, total: images.length })}
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* Purchase panel */}
      <div className="lg:col-span-5">
        <div className="lg:sticky lg:top-[calc(var(--header-height)+2rem)]">
          {header}

          {/* Colour */}
          <fieldset className="mt-8">
            <legend className="text-sm">
              <span className="label-caps text-muted-foreground">{t("colour")}</span>
              <span className="ms-3">{colorName}</span>
            </legend>
            <div role="radiogroup" aria-label={t("colour")} className="mt-3 flex flex-wrap gap-3">
              {data.colors.map((c) => {
                const available = colorInStock(c.code);
                return (
                  <button
                    key={c.code}
                    type="button"
                    role="radio"
                    aria-checked={c.code === color}
                    aria-label={available ? c.name : `${c.name}, ${t("soldOut")}`}
                    title={c.name}
                    onClick={() => selectColor(c.code)}
                    className="relative size-9 rounded-full border border-ink/15 ring-offset-3 ring-offset-background transition-shadow aria-checked:ring-1 aria-checked:ring-ink"
                    style={{ backgroundColor: c.hex }}
                  >
                    {!available && (
                      <span
                        aria-hidden
                        className="absolute inset-0 m-auto h-px w-full rotate-45 bg-ink/60"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Size */}
          {!(data.sizes.length === 1 && data.sizes[0] === "ONE") && (
            <fieldset className="mt-7">
              <legend className="flex w-full items-baseline justify-between">
                <span className="label-caps text-muted-foreground">{t("size")}</span>
                {data.sizeGuide && <SizeGuide kind={data.sizeGuide} />}
              </legend>
              <div role="radiogroup" aria-label={t("size")} className="mt-3 grid grid-cols-5 gap-2">
                {data.sizes.map((s) => {
                  const available = stockFor(color, s) > 0;
                  return (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={s === size}
                      aria-label={available ? s : t("sizeUnavailable", { size: s })}
                      disabled={!available}
                      onClick={() => {
                        setSize(s);
                        setStatus({ kind: "idle" });
                      }}
                      className="h-12 border border-line text-sm transition-colors hover:border-ink disabled:cursor-not-allowed disabled:text-muted-foreground/60 disabled:line-through disabled:hover:border-line aria-checked:border-ink aria-checked:bg-ink aria-checked:text-paper"
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          <p className="mt-4 min-h-5 text-sm text-clay" aria-live="polite">
            {soldOutColour
              ? t("soldOutColour")
              : selectedStock !== null && selectedStock > 0 && selectedStock <= LOW_STOCK
                ? t("lowStock", { count: selectedStock })
                : null}
          </p>

          <Button
            size="xl"
            className="mt-3 w-full"
            disabled={soldOutColour || status.kind === "adding"}
            onClick={addToBag}
          >
            {soldOutColour ? t("soldOut") : status.kind === "adding" ? t("adding") : t("addToBag")}
          </Button>
          <p
            role="status"
            className={cn(
              "mt-3 min-h-5 text-sm",
              status.kind === "error" ? "text-destructive" : "text-foreground",
            )}
          >
            {status.kind === "added" ? t("added") : status.kind === "error" ? status.message : null}
          </p>

          {selected && (
            <p className="mt-2 text-xs text-muted-foreground">
              {t("reference", { sku: selected.sku })}
            </p>
          )}

          <div className="mt-8">{details}</div>
        </div>
      </div>
    </div>
  );
}
