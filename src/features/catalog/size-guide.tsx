"use client";

import { XIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { sizeGuide, type SizeGuideKind } from "@/content/size-guide";
import { localeConfig } from "@/i18n/locales";

/** Size guide drawer: the measurement table for this product's kind of garment. */
export function SizeGuide({ kind }: { kind: SizeGuideKind }) {
  const t = useTranslations("sizeGuide");
  const locale = useLocale();
  const table = sizeGuide[kind];

  return (
    <Sheet>
      <SheetTrigger className="link-underline py-1 text-xs">{t("title")}</SheetTrigger>
      <SheetContent
        side={localeConfig[locale].dir === "rtl" ? "left" : "right"}
        showCloseButton={false}
        className="w-[92vw] max-w-md gap-0 border-line bg-background p-0"
      >
        <div className="flex items-center justify-between border-b border-line py-2 ps-6 pe-3">
          <SheetTitle className="label-caps">{t("title")}</SheetTitle>
          <SheetClose
            aria-label={t("close")}
            className="inline-flex size-11 items-center justify-center"
          >
            <XIcon aria-hidden className="size-5" strokeWidth={1.5} />
          </SheetClose>
        </div>
        <div className="overflow-y-auto px-6 py-6">
          <h3 className="text-display text-3xl">{t(kind)}</h3>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t("intro")}</p>
          <table className="mt-8 w-full text-sm tabular-nums">
            <thead>
              <tr className="border-b border-ink text-start">
                <th scope="col" className="py-2 text-start label-caps">
                  {t("size")}
                </th>
                {table.columns.map((column) => (
                  <th key={column} scope="col" className="py-2 text-end label-caps">
                    {t(column)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row) => (
                <tr key={row.size} className="border-b border-line">
                  <th scope="row" className="py-3 text-start font-medium">
                    {row.size}
                  </th>
                  {table.columns.map((column) => (
                    <td key={column} className="py-3 text-end" dir="ltr">
                      {(row as Record<string, string>)[column]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SheetContent>
    </Sheet>
  );
}
