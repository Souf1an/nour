"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("error");
  useEffect(() => console.error(error), [error]);

  return (
    <section
      role="alert"
      className="container-page flex min-h-[60vh] flex-col items-start justify-center py-24"
    >
      <h1 className="max-w-2xl text-display text-5xl">{t("title")}</h1>
      <p className="mt-6 max-w-md text-muted-foreground">{t("body")}</p>
      <Button size="xl" variant="outline" className="mt-10" onClick={reset}>
        {t("retry")}
      </Button>
    </section>
  );
}
