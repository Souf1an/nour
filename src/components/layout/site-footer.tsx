import { cacheLife } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { Wordmark } from "@/components/brand/logo";
import { contactDetails } from "@/content/pages";
import { isLocale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import { CurrencySwitcherServer } from "./currency-switcher-server";
import { LocaleSwitcher } from "./locale-switcher";
import { primaryNav } from "./nav-items";

// Reading the clock during prerender is non-deterministic, so Cache Components asks
// us to cache it explicitly. A daily refresh is plenty for a copyright year.
async function getYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export async function SiteFooter() {
  const t = await getTranslations();
  const year = await getYear();
  const locale = await getLocale();
  const place = isLocale(locale) ? locale : "en";

  const columns = [
    {
      title: t("footer.shop"),
      links: [
        { label: t("nav.shopAll"), href: "/shop" },
        ...primaryNav.map((n) => ({ label: t(`nav.${n.key}`), href: n.href })),
      ],
    },
    {
      title: t("footer.help"),
      links: [
        { label: t("footer.shipping"), href: "/help/shipping" },
        { label: t("footer.returns"), href: "/help/returns" },
        { label: t("footer.sizeGuide"), href: "/help/size-guide" },
        { label: t("footer.contact"), href: "/help/contact" },
      ],
    },
    {
      title: t("footer.house"),
      links: [
        { label: t("footer.story"), href: "/about" },
        { label: t("footer.materials"), href: "/help/materials" },
      ],
    },
  ];

  return (
    <footer className="mt-24 border-t border-line bg-paper sm:mt-32">
      <div className="container-page grid gap-12 py-16 md:grid-cols-12 md:gap-8">
        <div className="md:col-span-4">
          <Wordmark />
          <p className="mt-5 max-w-xs text-sm text-muted-foreground">{t("footer.tagline")}</p>
          <address className="mt-6 space-y-1 text-sm not-italic">
            <span className="block text-muted-foreground">
              {contactDetails.city[place]}, {contactDetails.country[place]}
            </span>
            <a
              href={`mailto:${contactDetails.email}`}
              className="block w-fit link-underline"
              dir="ltr"
            >
              {contactDetails.email}
            </a>
            <a
              href={`tel:${contactDetails.phone.replace(/\s/g, "")}`}
              className="block w-fit link-underline"
              dir="ltr"
            >
              {contactDetails.phone}
            </a>
          </address>
        </div>
        <nav
          aria-label={t("a11y.footerNav")}
          className="grid grid-cols-2 gap-10 sm:grid-cols-3 md:col-span-8"
        >
          {columns.map((col) => (
            <div key={col.title}>
              <h2 className="label-caps text-muted-foreground">{col.title}</h2>
              <ul className="mt-5 space-y-3 text-sm">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="link-underline">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="border-t border-line">
        <div className="container-page flex flex-col gap-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-6">
            <span className="label-caps">{t("footer.preferences")}</span>
            <LocaleSwitcher />
            <span aria-hidden className="h-3 w-px bg-line" />
            <CurrencySwitcherServer align="start" className="text-foreground" />
          </div>
          <p>{t("footer.rights", { year })}</p>
        </div>
      </div>
    </footer>
  );
}
