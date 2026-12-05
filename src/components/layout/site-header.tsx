import { SearchIcon } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Wordmark } from "@/components/brand/logo";
import { shippingZones } from "@/data";
import { AccountLink } from "@/features/auth/account-link";
import { CartDrawerServer } from "@/features/cart/cart-drawer-server";
import { WishlistLink } from "@/features/wishlist/wishlist-link";
import { formatMoney } from "@/lib/pricing";
import { Link } from "@/i18n/navigation";
import { CurrencySwitcherServer } from "./currency-switcher-server";
import { LocaleSwitcher } from "./locale-switcher";
import { MobileMenu } from "./mobile-menu";
import { primaryNav } from "./nav-items";

export async function SiteHeader() {
  const t = await getTranslations();
  const locale = await getLocale();
  // Free-shipping threshold for Morocco, always shown in dirhams (it applies to MA orders).
  const freeOver = shippingZones.find((z) => z.code === "MA")?.freeOver ?? 0;
  const threshold = formatMoney(freeOver, "MAD", locale);

  return (
    <>
      {/* Utility bar */}
      <div className="bg-ink text-paper">
        <div className="container-page flex h-9 items-center justify-center text-xs lg:justify-between">
          <p className="text-center">{t("header.announcement", { amount: threshold })}</p>
          <div className="hidden items-center gap-6 lg:flex">
            <LocaleSwitcher tone="inverted" />
            <span aria-hidden className="h-3 w-px bg-paper/30" />
            <CurrencySwitcherServer className="text-paper/90 hover:text-paper" />
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-line bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/80">
        <div className="container-page grid h-(--header-height) grid-cols-[1fr_auto_1fr] items-center gap-4">
          {/* Start: navigation */}
          <div className="flex items-center">
            <MobileMenu currencySlot={<CurrencySwitcherServer align="end" />} />
            <nav aria-label={t("a11y.primaryNav")} className="hidden lg:block">
              <ul className="flex items-center gap-7 label-caps">
                {primaryNav.map((item, i) => (
                  <li key={item.key} className={i >= 4 ? "hidden xl:block" : undefined}>
                    <Link href={item.href} className="link-underline py-1">
                      {t(`nav.${item.key}`)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {/* Center: wordmark */}
          <Link href="/" aria-label={t("a11y.home")} className="justify-self-center">
            <Wordmark className="text-[1.5rem] sm:text-[1.75rem]" />
          </Link>

          {/* End: utilities */}
          <div className="flex items-center justify-end gap-1 label-caps sm:gap-6">
            <Link
              href="/search"
              aria-label={t("header.search")}
              className="inline-flex size-11 items-center justify-center sm:size-auto"
            >
              <SearchIcon aria-hidden className="size-5 sm:hidden" strokeWidth={1.5} />
              <span className="hidden link-underline py-1 sm:inline">{t("header.search")}</span>
            </Link>
            <AccountLink className="hidden link-underline py-1 lg:inline" />
            <WishlistLink />
            <CartDrawerServer />
          </div>
        </div>
      </header>
    </>
  );
}
