import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <section className="container-page flex min-h-[60vh] flex-col items-start justify-center py-24">
      <p className="label-caps text-muted-foreground">{t("eyebrow")}</p>
      <h1 className="mt-6 max-w-2xl text-display text-5xl sm:text-6xl">{t("title")}</h1>
      <p className="mt-6 max-w-md text-muted-foreground">{t("body")}</p>
      <Link
        href="/"
        className={buttonVariants({ size: "xl", variant: "outline", className: "mt-10" })}
      >
        {t("cta")}
      </Link>
    </section>
  );
}
