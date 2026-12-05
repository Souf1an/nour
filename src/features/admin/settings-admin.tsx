"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { ExchangeRate } from "@/domain/types";
import { ResetDemo } from "@/features/auth/account-view";
import { syncRates } from "@/features/currency/actions";
import { useStore } from "@/features/store/store";
import { localeConfig, type Locale } from "@/i18n/locales";
import { convert, formatMoney } from "@/lib/pricing";
import { getApi } from "@/services";
import { AdminHeading } from "./admin-shell";

const SAMPLE_PRICE = 129_000; // MAD 1,290, a typical sweater
const ROUNDING = [
  { value: 1, key: "cent" },
  { value: 10, key: "tenth" },
  { value: 100, key: "whole" },
  { value: 500, key: "five" },
] as const;

/** Exchange rates (EUR/USD per dirham) and demo housekeeping. */
export function SettingsAdmin() {
  const t = useTranslations("admin.settings");
  const { rates } = useStore();
  const editable = rates.filter((r) => r.currency !== "MAD");

  return (
    <>
      <AdminHeading title={t("title")} intro={t("intro")} />
      <div className="grid gap-x-16 gap-y-14 lg:grid-cols-12">
        <section aria-labelledby="rates-title" className="lg:col-span-7">
          <h2 id="rates-title" className="text-display text-3xl">
            {t("rates")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("ratesBody")}</p>
          <div className="mt-6 space-y-4">
            {editable.map((rate) => (
              <RateForm key={`${rate.currency}-${rate.updatedAt}`} rate={rate} all={rates} />
            ))}
          </div>
        </section>
        <section aria-labelledby="demo-title" className="lg:col-span-5">
          <h2 id="demo-title" className="text-display text-3xl">
            {t("demo")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("demoBody")}</p>
          <ResetDemo />
        </section>
      </div>
    </>
  );
}

function RateForm({ rate, all }: { rate: ExchangeRate; all: ExchangeRate[] }) {
  const t = useTranslations("admin.settings");
  const locale = useLocale() as Locale;
  const [value, setValue] = useState(String(rate.rate));
  const [rounding, setRounding] = useState(rate.rounding);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [pending, startTransition] = useTransition();

  const parsed = Number(value);
  const valid = Number.isFinite(parsed) && parsed > 0 && parsed <= 1000;
  const preview = valid
    ? formatMoney(
        convert(SAMPLE_PRICE, rate.currency, [{ ...rate, rate: parsed, rounding }]),
        rate.currency,
        locale,
      )
    : "–";
  const updated = new Intl.DateTimeFormat(localeConfig[locale].intl, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(rate.updatedAt));

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid) {
      setStatus("error");
      return;
    }
    startTransition(async () => {
      try {
        const saved = await getApi().rates.update({
          currency: rate.currency,
          rate: parsed,
          rounding,
        });
        // Mirror to the server so catalogue prices rendered there use the same rate.
        await syncRates(
          all
            .filter((r) => r.currency !== "MAD")
            .map((r) => (r.currency === saved.currency ? saved : r))
            .map(({ currency, rate: value, rounding: step }) => ({
              currency,
              rate: value,
              rounding: step,
            })),
        );
        setStatus("saved");
      } catch {
        setStatus("error");
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="border border-line p-5">
      <div className="flex items-baseline justify-between">
        <h3 className="font-medium">{rate.currency}</h3>
        <p className="text-xs text-muted-foreground">{t("updated", { date: updated })}</p>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label-caps text-muted-foreground">
            {t("rate", { currency: rate.currency })}
          </span>
          <input
            inputMode="decimal"
            value={value}
            onChange={(event) => {
              setValue(event.target.value.replace(",", "."));
              setStatus("idle");
            }}
            aria-invalid={!valid || undefined}
            dir="ltr"
            className="mt-2 h-11 w-full border border-line bg-transparent px-3 tabular-nums outline-none focus:border-ink aria-invalid:border-destructive"
          />
        </label>
        <label className="block">
          <span className="label-caps text-muted-foreground">{t("rounding")}</span>
          <select
            value={rounding}
            onChange={(event) => {
              setRounding(Number(event.target.value));
              setStatus("idle");
            }}
            className="mt-2 h-11 w-full border border-line bg-transparent px-3 outline-none focus:border-ink"
          >
            {ROUNDING.map((option) => (
              <option key={option.value} value={option.value}>
                {t(`roundingOptions.${option.key}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="mt-4 text-sm">
        {t("preview", { price: formatMoney(SAMPLE_PRICE, "MAD", locale), converted: preview })}
      </p>
      <div className="mt-4 flex items-center gap-4">
        <Button type="submit" size="xl" className="h-10 px-5" disabled={pending}>
          {pending ? t("saving") : t("save")}
        </Button>
        <p role="status" className="text-sm">
          {status === "saved" ? t("saved") : status === "error" ? t("error") : null}
        </p>
      </div>
    </form>
  );
}
