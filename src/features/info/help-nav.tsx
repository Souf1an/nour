"use client";

import { cn } from "cn";
import { useTranslations } from "next-intl";
import { helpTopics } from "@/content/pages";
import { Link, usePathname } from "@/i18n/navigation";

/** Side navigation between help topics; marks the current one. */
export function HelpNav() {
  const t = useTranslations("help");
  const pathname = usePathname();
  return (
    <nav aria-label={t("nav")}>
      <p className="label-caps text-muted-foreground">{t("title")}</p>
      <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm lg:flex-col">
        {helpTopics.map((topic) => {
          const href = `/help/${topic}`;
          const active = pathname === href;
          return (
            <li key={topic}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "link-underline",
                  active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t(`topics.${topic}`)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
