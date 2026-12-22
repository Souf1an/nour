"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { PrivacyNote } from "@/components/privacy-note";
import { Button } from "@/components/ui/button";
import { authActions, useStore } from "@/features/store/store";
import { Link, useRouter } from "@/i18n/navigation";
import { isApiError } from "@/services";
import { Field, invalidFields } from "@/components/form/field";

/** Where to go after signing in: `?next=` when it's a local path, else the account. */
function nextPath(): string {
  const next = new URLSearchParams(window.location.search).get("next");
  return next?.startsWith("/") && !next.startsWith("//") ? next : "/account";
}

/** Signed-in visitors don't need these pages: send them on. */
function useRedirectWhenSignedIn() {
  const router = useRouter();
  const { ready, user } = useStore();
  useEffect(() => {
    if (ready && user) router.replace(nextPath());
  }, [ready, user, router]);
}

type Errors = Partial<Record<"name" | "email" | "password" | "form", string>>;

export function SignInForm() {
  const t = useTranslations("auth");
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Errors>({});
  useRedirectWhenSignedIn();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = { email: String(form.get("email")), password: String(form.get("password")) };
    startTransition(async () => {
      try {
        await authActions.signIn(input);
        setErrors({});
      } catch (error) {
        if (isApiError(error) && error.code === "validation") {
          const fields = invalidFields(error.details);
          setErrors({
            email: fields.has("email") ? t("errorEmail") : undefined,
            password: fields.has("password") ? t("errorPasswordRequired") : undefined,
          });
        } else if (isApiError(error) && error.code === "unauthorized") {
          setErrors({ form: t("errorInvalid") });
        } else {
          setErrors({ form: t("errorGeneric") });
        }
      }
    });
  }

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-5">
      <Field
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        label={t("email")}
        error={errors.email}
        required
      />
      <Field
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        label={t("password")}
        error={errors.password}
        required
      />
      <FormError message={errors.form} />
      <Button type="submit" size="xl" className="w-full" disabled={pending}>
        {pending ? t("signingIn") : t("signIn")}
      </Button>
      <p className="text-sm text-muted-foreground">
        {t("noAccount")}{" "}
        <Link href="/sign-up" className="link-underline text-foreground">
          {t("createAccount")}
        </Link>
      </p>
    </form>
  );
}

export function SignUpForm() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Errors>({});
  useRedirectWhenSignedIn();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = {
      name: String(form.get("name")),
      email: String(form.get("email")),
      password: String(form.get("password")),
      locale,
    };
    startTransition(async () => {
      try {
        await authActions.signUp(input);
        setErrors({});
      } catch (error) {
        if (isApiError(error) && error.code === "validation") {
          const fields = invalidFields(error.details);
          setErrors({
            name: fields.has("name") ? t("errorName") : undefined,
            email: fields.has("email") ? t("errorEmail") : undefined,
            password: fields.has("password") ? t("errorPassword") : undefined,
          });
        } else if (isApiError(error) && error.code === "conflict") {
          setErrors({ email: t("errorEmailTaken") });
        } else {
          setErrors({ form: t("errorGeneric") });
        }
      }
    });
  }

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-5">
      <Field
        id="name"
        name="name"
        autoComplete="name"
        label={t("name")}
        error={errors.name}
        required
      />
      <Field
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        label={t("email")}
        error={errors.email}
        required
      />
      <Field
        id="password"
        name="password"
        type="password"
        autoComplete="new-password"
        label={t("password")}
        hint={t("passwordHint")}
        error={errors.password}
        minLength={8}
        required
      />
      <FormError message={errors.form} />
      <Button type="submit" size="xl" className="w-full" disabled={pending}>
        {pending ? t("creating") : t("createAccount")}
      </Button>
      <PrivacyNote className="text-xs leading-relaxed text-muted-foreground" />
      <p className="text-sm text-muted-foreground">
        {t("haveAccount")}{" "}
        <Link href="/sign-in" className="link-underline text-foreground">
          {t("signIn")}
        </Link>
      </p>
    </form>
  );
}

function FormError({ message }: { message?: string }) {
  return (
    <p role="alert" className="text-sm text-destructive empty:hidden">
      {message}
    </p>
  );
}

/** One-click access for people reviewing the demo. */
export function DemoAccounts() {
  const t = useTranslations("auth");
  const [pending, startTransition] = useTransition();
  const [active, setActive] = useState<"customer" | "admin" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const signIn = (role: "customer" | "admin") => {
    setActive(role);
    setError(null);
    startTransition(async () => {
      try {
        await authActions.signInAsDemo(role);
      } catch {
        setError(t("errorGeneric"));
      }
    });
  };

  return (
    <div className="bg-sand/50 p-6 lg:p-8">
      <p className="label-caps text-muted-foreground">{t("demoEyebrow")}</p>
      <h2 className="mt-3 text-display text-3xl">{t("demoTitle")}</h2>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t("demoBody")}</p>
      <div className="mt-6 space-y-3">
        {(["customer", "admin"] as const).map((role) => (
          <button
            key={role}
            type="button"
            disabled={pending}
            onClick={() => signIn(role)}
            className="flex w-full items-center justify-between gap-4 border border-ink/20 bg-background px-5 py-4 text-start transition-colors hover:border-ink disabled:opacity-60"
          >
            <span>
              <span className="block font-medium">{t(`demo.${role}`)}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {t(`demo.${role}Body`)}
              </span>
            </span>
            <span className="shrink-0 label-caps">
              {pending && active === role ? t("signingIn") : t("demoGo")}
            </span>
          </button>
        ))}
      </div>
      <FormError message={error ?? undefined} />
      <p className="mt-6 text-xs leading-relaxed text-muted-foreground">{t("demoNote")}</p>
    </div>
  );
}
