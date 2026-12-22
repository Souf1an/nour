"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

/** Shown wherever visitors type personal details. */
export function PrivacyNote({ className }: { className?: string }) {
  const t = useTranslations("privacy");
  return (
    <p className={className}>
      {t.rich("note", {
        link: (chunks) => (
          <Link href="/privacy" className="text-foreground underline underline-offset-4">
            {chunks}
          </Link>
        ),
      })}
    </p>
  );
}
