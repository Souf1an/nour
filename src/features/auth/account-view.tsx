"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import type { User } from "@/domain/types";
import { OrderHistory } from "@/features/orders/order-history";
import { authActions, useStore } from "@/features/store/store";
import { Link, useRouter } from "@/i18n/navigation";
import { localeConfig, locales, type Locale } from "@/i18n/locales";
import { isApiError } from "@/services";
import { Field, invalidFields } from "@/components/form/field";
import { DeleteAccount } from "./delete-account";

/**
 * The signed-in area. The page is a static shell and
 * this component fills it in (or sends guests to sign in) once the session is known.
 */
export function AccountView() {
  const router = useRouter();
  const { ready, user } = useStore();

  useEffect(() => {
    if (ready && !user) router.replace("/sign-in?next=/account");
  }, [ready, user, router]);

  if (!user) {
    return (
      <div aria-hidden className="space-y-6">
        <div className="h-3 w-24 animate-pulse bg-sand/60" />
        <div className="h-16 w-2/3 animate-pulse bg-sand/60" />
        <div className="h-40 w-full animate-pulse bg-sand/60" />
      </div>
    );
  }

  return <SignedIn user={user} />;
}

function SignedIn({ user }: { user: User }) {
  const t = useTranslations("account");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [signingOut, startSignOut] = useTransition();
  const firstName = user.name.split(" ")[0] ?? user.name;
  const since = new Intl.DateTimeFormat(localeConfig[locale].intl, {
    month: "long",
    year: "numeric",
  }).format(new Date(user.createdAt));

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-10">
        <div>
          <p className="label-caps text-muted-foreground">
            {t("eyebrow")}
            {user.role === "admin" && (
              <span className="ms-3 bg-ink px-2 py-0.5 text-paper">{t("admin")}</span>
            )}
          </p>
          <h1 className="mt-4 text-display text-[clamp(2.75rem,6vw,5rem)]">
            {t("hello", { name: firstName })}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {user.email} · {t("memberSince", { date: since })}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {user.role === "admin" && (
            <Link href="/admin" className={buttonVariants({ size: "xl" })}>
              {t("backOffice")}
            </Link>
          )}
          <Button
            variant="outline"
            size="xl"
            disabled={signingOut}
            onClick={() =>
              startSignOut(async () => {
                await authActions.signOut();
                router.push("/");
              })
            }
          >
            {signingOut ? t("signingOut") : t("signOut")}
          </Button>
        </div>
      </header>

      <section aria-labelledby="orders-title" className="pt-12">
        <h2 id="orders-title" className="text-display text-3xl">
          {t("orders")}
        </h2>
        <OrderHistory />
      </section>

      <div className="grid gap-x-16 gap-y-14 pt-16 lg:grid-cols-12">
        <section aria-labelledby="profile-title" className="lg:col-span-7">
          <h2 id="profile-title" className="text-display text-3xl">
            {t("profile")}
          </h2>
          <ProfileForm key={user.id} user={user} />
        </section>

        {user.demo && (
          <section aria-labelledby="demo-title" className="lg:col-span-5">
            <h2 id="demo-title" className="text-display text-3xl">
              {t("demoData")}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {t("demoDataBody")}
            </p>
            <ResetDemo />
          </section>
        )}
        {!user.demo && user.role === "customer" && <DeleteAccount />}
      </div>
    </>
  );
}

function ProfileForm({ user }: { user: User }) {
  const t = useTranslations("account");
  const tAuth = useTranslations("auth");
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [nameError, setNameError] = useState<string | null>(null);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = { name: String(form.get("name")), locale: String(form.get("locale")) as Locale };
    setStatus("idle");
    startTransition(async () => {
      try {
        await authActions.updateProfile(input);
        setNameError(null);
        setStatus("saved");
      } catch (error) {
        if (isApiError(error) && invalidFields(error.details).has("name")) {
          setNameError(tAuth("errorName"));
        } else {
          setStatus("error");
        }
      }
    });
  }

  return (
    <form noValidate onSubmit={onSubmit} className="mt-6 space-y-5">
      <Field
        id="name"
        name="name"
        autoComplete="name"
        label={tAuth("name")}
        defaultValue={user.name}
        error={nameError}
        required
      />
      <Field id="email" label={tAuth("email")} value={user.email} readOnly disabled />
      <div>
        <label htmlFor="locale" className="label-caps text-muted-foreground">
          {t("language")}
        </label>
        <select
          id="locale"
          name="locale"
          defaultValue={user.locale}
          className="mt-2 h-12 w-full border border-line bg-transparent px-4 text-base outline-none focus:border-ink"
        >
          {locales.map((code) => (
            <option key={code} value={code}>
              {localeConfig[code].label}
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-xs text-muted-foreground">{t("languageHint")}</p>
      </div>
      <div className="flex items-center gap-5">
        <Button type="submit" size="xl" disabled={pending}>
          {pending ? t("saving") : t("save")}
        </Button>
        <p role="status" className="text-sm">
          {status === "saved" ? t("saved") : status === "error" ? t("saveError") : null}
        </p>
      </div>
    </form>
  );
}

/** Two-step button: a destructive action deserves a confirmation. */
export function ResetDemo() {
  const t = useTranslations("account");
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!confirming) {
    return (
      <Button variant="outline" size="xl" className="mt-6" onClick={() => setConfirming(true)}>
        {t("reset")}
      </Button>
    );
  }
  return (
    <div className="mt-6 border border-destructive/40 p-5">
      <p className="text-sm">{t("resetConfirm")}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button
          variant="destructive"
          size="xl"
          disabled={pending}
          onClick={() => startTransition(() => authActions.resetDemo())}
        >
          {pending ? t("resetting") : t("resetYes")}
        </Button>
        <Button variant="ghost" size="xl" onClick={() => setConfirming(false)}>
          {t("cancel")}
        </Button>
      </div>
    </div>
  );
}
