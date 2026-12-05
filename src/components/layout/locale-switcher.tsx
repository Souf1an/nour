"use client";

import { cn } from "cn";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { localeConfig, locales } from "@/i18n/locales";

/**
 * Language links (real <a> tags: crawlable and usable without JS).
 * With JS, we also carry over the query string so shared filter URLs survive a switch.
 */
export function LocaleSwitcher({
  className,
  tone = "default",
}: {
  className?: string;
  /** "inverted" for use on the dark utility bar. */
  tone?: "default" | "inverted";
}) {
  const t = useTranslations("switchers");
  const current = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  return (
    <nav aria-label={t("language")} className={cn("flex items-center gap-3", className)}>
      {locales.map((locale) => {
        const active = locale === current;
        return (
          <Link
            key={locale}
            href={pathname}
            locale={locale}
            lang={locale}
            hrefLang={locale}
            aria-current={active ? "true" : undefined}
            onClick={(e) => {
              if (active) return e.preventDefault();
              if (!window.location.search) return;
              e.preventDefault();
              router.replace(`${pathname}${window.location.search}`, { locale });
            }}
            className={cn(
              "link-underline py-1 transition-colors",
              tone === "inverted"
                ? active
                  ? "text-paper"
                  : "text-paper/65 hover:text-paper"
                : active
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground",
            )}
          >
            {localeConfig[locale].label}
          </Link>
        );
      })}
    </nav>
  );
}
