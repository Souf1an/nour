"use client";

import { XIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { SizeGuideKind } from "@/content/size-guide";
import { localeConfig } from "@/i18n/locales";
import { SizeTable } from "./size-table";

/** Size guide drawer: the measurement table for this product's kind of garment. */
export function SizeGuide({ kind }: { kind: SizeGuideKind }) {
  const t = useTranslations("sizeGuide");
  const locale = useLocale();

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
          <div className="mt-8">
            <SizeTable kind={kind} />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
