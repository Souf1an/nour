"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition, type FormEvent } from "react";
import { Field } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import { authActions } from "@/features/store/store";
import { Link } from "@/i18n/navigation";
import { isApiError } from "@/services";

/** Permanent, so it asks for the password again. */
export function DeleteAccount() {
  const t = useTranslations("account.delete");
  const tAccount = useTranslations("account");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password"));
    if (!password) {
      setError(t("wrongPassword"));
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        // Signed out from here on: the account page sends guests to sign in.
        await authActions.deleteAccount(password);
      } catch (cause) {
        const wrong = isApiError(cause) && cause.code === "unauthorized";
        setError(wrong ? t("wrongPassword") : t("error"));
      }
    });
  }

  return (
    <section aria-labelledby="delete-title" className="lg:col-span-5">
      <h2 id="delete-title" className="text-display text-3xl">
        {t("title")}
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        {t.rich("body", {
          link: (chunks) => (
            <Link href="/privacy" className="text-foreground underline underline-offset-4">
              {chunks}
            </Link>
          ),
        })}
      </p>
      {confirming ? (
        <form
          noValidate
          onSubmit={onSubmit}
          className="mt-6 space-y-5 border border-destructive/40 p-5"
        >
          <p className="text-sm">{t("confirm")}</p>
          <Field
            id="delete-password"
            name="password"
            type="password"
            autoComplete="current-password"
            label={t("password")}
            error={error}
            autoFocus
            required
          />
          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="destructive" size="xl" disabled={pending}>
              {pending ? t("deleting") : t("yes")}
            </Button>
            <Button
              variant="ghost"
              size="xl"
              disabled={pending}
              onClick={() => {
                setConfirming(false);
                setError(null);
              }}
            >
              {tAccount("cancel")}
            </Button>
          </div>
        </form>
      ) : (
        <Button variant="outline" size="xl" className="mt-6" onClick={() => setConfirming(true)}>
          {t("start")}
        </Button>
      )}
    </section>
  );
}
