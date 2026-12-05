"use client";

import { MenuIcon, XIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { AccountLink } from "@/features/auth/account-link";
import { Link } from "@/i18n/navigation";
import { localeConfig } from "@/i18n/locales";
import { LocaleSwitcher } from "./locale-switcher";
import { primaryNav } from "./nav-items";

/**
 * Mobile navigation drawer. It opens from the reading-start edge: left in EN/FR,
 * right in Arabic. `currencySlot` is a Server Component passed through as a child,
 * so the cookie-reading part stays on the server.
 */
export function MobileMenu({ currencySlot }: { currencySlot: ReactNode }) {
  const t = useTranslations();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const side = localeConfig[locale].dir === "rtl" ? "right" : "left";
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label={t("header.menu")}
        className="-ms-2 inline-flex size-11 items-center justify-center lg:hidden"
      >
        <MenuIcon aria-hidden className="size-5" strokeWidth={1.5} />
      </SheetTrigger>
      <SheetContent
        side={side}
        showCloseButton={false}
        className="w-[88vw] max-w-sm gap-0 border-line bg-background p-0"
      >
        <div className="flex items-center justify-between ps-6 pe-3 pt-3">
          <SheetTitle className="label-caps text-muted-foreground">{t("header.menu")}</SheetTitle>
          <SheetClose
            aria-label={t("header.closeMenu")}
            className="inline-flex size-11 items-center justify-center"
          >
            <XIcon aria-hidden className="size-5" strokeWidth={1.5} />
          </SheetClose>
        </div>
        <nav aria-label={t("a11y.primaryNav")} className="px-6 pt-6">
          <ul className="space-y-1">
            {[{ key: "shopAll" as const, href: "/shop" }, ...primaryNav].map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  onClick={close}
                  className="block py-1.5 text-display text-[2rem] transition-colors hover:text-clay"
                >
                  {t(`nav.${item.key}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-auto space-y-5 border-t border-line px-6 py-6 text-sm">
          <div className="flex gap-6">
            <AccountLink onClick={close} className="link-underline" />
            <Link href="/wishlist" onClick={close} className="link-underline">
              {t("wishlist.title")}
            </Link>
            <Link href="/search" onClick={close} className="link-underline">
              {t("header.search")}
            </Link>
          </div>
          <div className="flex items-center justify-between gap-4">
            <LocaleSwitcher />
            {currencySlot}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
