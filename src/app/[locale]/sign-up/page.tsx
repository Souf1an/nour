import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { DemoAccounts, SignUpForm } from "@/features/auth/auth-forms";
import { isLocale } from "@/i18n/locales";
import { initLocale } from "@/i18n/server";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/sign-up">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "auth" });
  return { title: t("signUpTitle"), robots: { index: false } };
}

export default async function SignUpPage({ params }: PageProps<"/[locale]/sign-up">) {
  await initLocale(params);
  const t = await getTranslations("auth");

  return (
    <div className="container-page grid gap-x-20 gap-y-14 pt-10 pb-24 lg:grid-cols-12 lg:pt-16 lg:pb-36">
      <div className="lg:col-span-6 xl:col-span-5">
        <h1 className="text-display text-[clamp(2.75rem,6vw,5rem)]">{t("signUpTitle")}</h1>
        <p className="mt-4 mb-10 text-sm leading-relaxed text-muted-foreground">
          {t("signUpIntro")}
        </p>
        <SignUpForm />
      </div>
      <div className="lg:col-span-5 lg:col-start-8">
        <DemoAccounts />
      </div>
    </div>
  );
}
