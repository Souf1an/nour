"use client";

import { cn } from "cn";
import { useTranslations } from "next-intl";
import { useEffect, type ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { useStore } from "@/features/store/store";
import { Link, usePathname, useRouter } from "@/i18n/navigation";

const sections = [
  { key: "dashboard", href: "/admin" },
  { key: "orders", href: "/admin/orders" },
  { key: "products", href: "/admin/products" },
  { key: "reviews", href: "/admin/reviews" },
  { key: "settings", href: "/admin/settings" },
] as const;

/**
 * Back-office frame: the section navigation. Access is checked by <AdminGate> in each page.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const t = useTranslations("admin");
  const pathname = usePathname();

  return (
    <div className="pb-24 lg:pb-36">
      <div className="border-b border-line bg-ink text-paper">
        <div className="container-page flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-3">
          <p className="label-caps text-paper/70">{t("title")}</p>
          <nav aria-label={t("nav")} className="-mx-2 [scrollbar-width:none] overflow-x-auto">
            <ul className="flex gap-1 text-sm whitespace-nowrap">
              {sections.map((section) => {
                const active =
                  section.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(section.href);
                return (
                  <li key={section.key}>
                    <Link
                      href={section.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "inline-block px-3 py-1.5 transition-colors",
                        active ? "bg-paper text-ink" : "text-paper/80 hover:text-paper",
                      )}
                    >
                      {t(`sections.${section.key}`)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </div>

      <div className="container-page pt-10 lg:pt-14">{children}</div>
    </div>
  );
}

/**
 * Access check, inside each page so the layout always renders its children (Next.js can
 * then validate instant navigation for every admin segment). The API enforces the admin
 * role on every call regardless, exactly as a server would.
 */
export function AdminGate({ children }: { children: ReactNode }) {
  const t = useTranslations("admin");
  const router = useRouter();
  const pathname = usePathname();
  const { ready, user } = useStore();

  useEffect(() => {
    if (ready && !user) router.replace(`/sign-in?next=${encodeURIComponent(pathname)}`);
  }, [ready, user, router, pathname]);

  if (!ready || !user) {
    return (
      <div aria-hidden className="space-y-6">
        <div className="h-14 w-1/2 animate-pulse bg-sand/60" />
        <div className="h-64 animate-pulse bg-sand/60" />
      </div>
    );
  }
  if (user.role !== "admin") {
    return (
      <div className="max-w-xl">
        <h1 className="text-display text-[clamp(2.5rem,5vw,4rem)]">{t("forbiddenTitle")}</h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{t("forbiddenBody")}</p>
        <Link href="/account" className={cn(buttonVariants({ size: "xl" }), "mt-8")}>
          {t("backToAccount")}
        </Link>
      </div>
    );
  }
  return children;
}

/** Page heading shared by the admin screens. */
export function AdminHeading({
  title,
  intro,
  aside,
}: {
  title: string;
  intro?: string;
  aside?: ReactNode;
}) {
  return (
    <header className="mb-10 flex flex-wrap items-end justify-between gap-6">
      <div>
        <h1 className="text-display text-[clamp(2.5rem,5vw,4rem)]">{title}</h1>
        {intro && (
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">{intro}</p>
        )}
      </div>
      {aside}
    </header>
  );
}
