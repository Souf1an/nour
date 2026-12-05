"use client";

import { ShoppingBagIcon, XIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cartActions, cartCount, useStore } from "@/features/store/store";
import { localeConfig } from "@/i18n/locales";
import type { Currency } from "@/lib/currency";
import { CartView } from "./cart-view";

/**
 * Header bag button + slide-out cart. It opens from the reading-end edge (right in EN/FR,
 * left in Arabic), from the header or automatically after "Add to bag".
 */
export function CartDrawer({ currency }: { currency: Currency }) {
  const t = useTranslations();
  const locale = useLocale();
  const { ready, cart, cartOpen } = useStore();
  const count = cartCount(cart);
  const side = localeConfig[locale].dir === "rtl" ? "left" : "right";
  const close = () => cartActions.setOpen(false);

  return (
    <Sheet open={cartOpen} onOpenChange={cartActions.setOpen}>
      <SheetTrigger
        aria-label={ready ? t("header.bagCount", { count }) : t("header.bag")}
        className="-me-2 inline-flex size-11 items-center justify-center label-caps sm:me-0 sm:size-auto"
      >
        <span className="relative sm:hidden">
          <ShoppingBagIcon aria-hidden className="size-5" strokeWidth={1.5} />
          {count > 0 && (
            <span
              aria-hidden
              className="absolute -end-2 -top-1.5 flex size-4 items-center justify-center rounded-full bg-ink text-[0.625rem] text-paper tabular-nums"
            >
              {count}
            </span>
          )}
        </span>
        <span aria-hidden className="hidden link-underline py-1 sm:inline">
          {t("header.bag")}{" "}
          <span className="inline-block min-w-[2ch] tabular-nums">{ready ? `(${count})` : ""}</span>
        </span>
      </SheetTrigger>
      <SheetContent
        side={side}
        showCloseButton={false}
        className="gap-0 border-line bg-background p-0 data-[side=left]:w-[92vw] data-[side=left]:max-w-md data-[side=right]:w-[92vw] data-[side=right]:max-w-md data-[side=left]:sm:max-w-md data-[side=right]:sm:max-w-md"
      >
        <div className="flex items-center justify-between border-b border-line py-2 ps-6 pe-3">
          <SheetTitle className="font-sans label-caps">
            {t("cart.title")}
            {count > 0 && (
              <span className="ms-2 text-muted-foreground tabular-nums">({count})</span>
            )}
          </SheetTitle>
          <SheetClose
            aria-label={t("cart.close")}
            className="inline-flex size-11 items-center justify-center"
          >
            <XIcon aria-hidden className="size-5" strokeWidth={1.5} />
          </SheetClose>
        </div>
        <CartView currency={currency} layout="drawer" onNavigate={close} />
      </SheetContent>
    </Sheet>
  );
}
