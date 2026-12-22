"use client";

import { cn } from "cn";
import { LockIcon } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition, type FormEvent } from "react";
import { Field, invalidFields } from "@/components/form/field";
import { PrivacyNote } from "@/components/privacy-note";
import { Button, buttonVariants } from "@/components/ui/button";
import { shippingZones } from "@/data";
import type { Address, User } from "@/domain/types";
import { resolveLines } from "@/features/cart/cart-view";
import { setCurrency } from "@/features/currency/actions";
import { getApi, isApiError, type CheckoutInput } from "@/services";
import { useStore } from "@/features/store/store";
import { Link, useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/locales";
import type { Currency } from "@/lib/currency";
import { canPayCashOnDelivery, computeTotals, formatMoney, zoneForCountry } from "@/lib/pricing";
import { TEST_CARD_DECLINE, TEST_CARD_SUCCESS } from "@/lib/test-cards";
import { countryName, countryOptions } from "./countries";

type Errors = Record<string, string | undefined>;
const NEW_ADDRESS = "new";

/** "4242424242424242" → "4242 4242 4242 4242" (Amex: 4-6-5). */
function formatCardNumber(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  if (/^3[47]/.test(digits)) {
    return [digits.slice(0, 4), digits.slice(4, 10), digits.slice(10, 15)]
      .filter(Boolean)
      .join(" ");
  }
  return digits.replace(/(.{4})(?=.)/g, "$1 ");
}

/** "1230" → "12/30" */
function formatExpiry(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

/**
 * Checkout: contact, delivery address, payment and a live order summary. Totals shown here
 * are a preview; the API recomputes them from catalogue prices when the order is placed,
 * exactly as a server would, and re-checks stock before charging.
 */
export function CheckoutForm({ currency }: { currency: Currency }) {
  const { ready, user, cart } = useStore();
  // Placing an order empties the bag: keep the form up until the confirmation page loads.
  const [placed, setPlaced] = useState(false);

  if (!ready) return <CheckoutSkeleton />;
  if (cart.length === 0 && !placed) return <EmptyCheckout />;
  return (
    <Checkout
      key={user?.id ?? "guest"}
      user={user}
      currency={currency}
      onPlaced={() => setPlaced(true)}
    />
  );
}

function Checkout({
  user,
  currency,
  onPlaced,
}: {
  user: User | null;
  currency: Currency;
  onPlaced: () => void;
}) {
  const t = useTranslations("checkout");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const { cart, stock, rates } = useStore();

  const saved = user?.addresses ?? [];
  const [addressId, setAddressId] = useState<string>(
    user?.defaultAddressId ?? saved[0]?.id ?? NEW_ADDRESS,
  );
  const savedAddress = saved.find((a) => a.id === addressId) ?? null;
  const [newCountry, setNewCountry] = useState("MA");
  const country = savedAddress?.country ?? newCountry;

  const zone = zoneForCountry(shippingZones, country);
  const codAvailable = canPayCashOnDelivery(zone, currency);
  const [method, setMethod] = useState<"card" | "cod">("card");
  const payment = method === "cod" && !codAvailable ? "card" : method;

  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [pending, startTransition] = useTransition();
  const [switching, startSwitch] = useTransition();

  const items = resolveLines(cart, stock, locale);
  const totals = computeTotals({ lines: items, currency, rates, zone });
  const money = (amount: number) => formatMoney(amount, currency, locale);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "");
    const address: CheckoutInput["address"] = savedAddress
      ? stripId(savedAddress)
      : {
          fullName: text("fullName"),
          phone: text("phone"),
          line1: text("line1"),
          line2: text("line2"),
          city: text("city"),
          region: text("region"),
          postalCode: text("postalCode"),
          country: newCountry,
        };
    const input: CheckoutInput = {
      email: text("email"),
      address,
      currency,
      locale,
      payment:
        payment === "cod"
          ? { method: "cod" }
          : { method: "card", name: text("cardName"), number: cardNumber, expiry, cvc },
    };
    const saveAddress = user && !savedAddress && form.get("saveAddress") === "on";

    setErrors({});
    startTransition(async () => {
      try {
        const order = await getApi().orders.place(input);
        onPlaced();
        if (saveAddress) {
          await getApi()
            .auth.saveAddress(address, { makeDefault: saved.length === 0 })
            .catch(() => {}); // the order is placed either way
        }
        router.replace(`/orders/${order.number}?placed=1`);
      } catch (error) {
        setErrors(errorsFor(error, t));
        requestAnimationFrame(() =>
          document.querySelector<HTMLElement>("[aria-invalid=true], #checkout-error")?.focus(),
        );
      }
    });
  }

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-x-16 gap-y-12 lg:grid-cols-12">
      <div className="space-y-12 lg:col-span-7">
        {/* Contact */}
        <Section index={1} title={t("contact")}>
          {!user && (
            <p className="mb-5 text-sm text-muted-foreground">
              {t("guestNote")}{" "}
              <Link href="/sign-in?next=/checkout" className="link-underline text-foreground">
                {t("signIn")}
              </Link>
            </p>
          )}
          <Field
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            label={t("email")}
            hint={t("emailHint")}
            defaultValue={user?.email}
            error={errors.email}
            required
          />
        </Section>

        {/* Delivery */}
        <Section index={2} title={t("delivery")}>
          {saved.length > 0 && (
            <fieldset className="mb-6">
              <legend className="sr-only">{t("savedAddresses")}</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {saved.map((a) => (
                  <ChoiceCard
                    key={a.id}
                    name="addressId"
                    value={a.id}
                    checked={addressId === a.id}
                    onChange={setAddressId}
                  >
                    <span className="block font-medium">{a.label ?? a.fullName}</span>
                    <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                      {a.line1}, {a.city}
                      <br />
                      {countryName(a.country, locale)}
                    </span>
                  </ChoiceCard>
                ))}
                <ChoiceCard
                  name="addressId"
                  value={NEW_ADDRESS}
                  checked={addressId === NEW_ADDRESS}
                  onChange={setAddressId}
                >
                  <span className="block font-medium">{t("newAddress")}</span>
                </ChoiceCard>
              </div>
            </fieldset>
          )}

          {!savedAddress && (
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                id="fullName"
                name="fullName"
                autoComplete="name"
                label={t("fullName")}
                defaultValue={user?.name}
                error={errors.fullName}
                className="sm:col-span-2"
                required
              />
              <Field
                id="line1"
                name="line1"
                autoComplete="address-line1"
                label={t("line1")}
                error={errors.line1}
                className="sm:col-span-2"
                required
              />
              <Field
                id="line2"
                name="line2"
                autoComplete="address-line2"
                label={t("line2")}
                className="sm:col-span-2"
              />
              <Field
                id="city"
                name="city"
                autoComplete="address-level2"
                label={t("city")}
                error={errors.city}
                required
              />
              <Field
                id="postalCode"
                name="postalCode"
                autoComplete="postal-code"
                label={t("postalCode")}
                error={errors.postalCode}
              />
              <Field id="region" name="region" autoComplete="address-level1" label={t("region")} />
              <div>
                <label htmlFor="country" className="label-caps text-muted-foreground">
                  {t("country")}
                </label>
                <select
                  id="country"
                  name="country"
                  autoComplete="country"
                  value={newCountry}
                  onChange={(event) => setNewCountry(event.target.value)}
                  className="mt-2 h-12 w-full border border-line bg-transparent px-4 text-base outline-none focus:border-ink"
                >
                  {countryOptions(locale).map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <Field
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                label={t("phone")}
                hint={t("phoneHint")}
                error={errors.phone}
                className="sm:col-span-2"
                dir="ltr"
                required
              />
              {user && (
                <label className="flex items-center gap-3 text-sm sm:col-span-2">
                  <input
                    type="checkbox"
                    name="saveAddress"
                    defaultChecked
                    className="size-4 accent-ink"
                  />
                  {t("saveAddress")}
                </label>
              )}
            </div>
          )}

          <p className="mt-6 border-t border-line pt-4 text-sm text-muted-foreground">
            {t(zone.code === "MA" ? "zoneMorocco" : "zoneInternational")}
            {" · "}
            {totals.shipping === 0 ? t("free") : money(totals.shipping)}
          </p>
        </Section>

        {/* Payment */}
        <Section index={3} title={t("payment")}>
          <fieldset>
            <legend className="sr-only">{t("paymentMethod")}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <ChoiceCard
                name="method"
                value="card"
                checked={payment === "card"}
                onChange={() => setMethod("card")}
              >
                <span className="block font-medium">{t("card")}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{t("cardBody")}</span>
              </ChoiceCard>
              <ChoiceCard
                name="method"
                value="cod"
                checked={payment === "cod"}
                disabled={!codAvailable}
                onChange={() => setMethod("cod")}
              >
                <span className="block font-medium">{t("cod")}</span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {codAvailable
                    ? t("codBody")
                    : zone.code === "MA"
                      ? t("codNeedsMad")
                      : t("codMoroccoOnly")}
                </span>
              </ChoiceCard>
            </div>
            {!codAvailable && zone.code === "MA" && (
              <button
                type="button"
                disabled={switching}
                onClick={() => startSwitch(() => setCurrency("MAD"))}
                className="mt-3 link-underline text-sm disabled:opacity-60"
              >
                {t("switchToMad")}
              </button>
            )}
          </fieldset>

          {payment === "card" ? (
            <div className="mt-6 space-y-5">
              <div className="border border-dashed border-ink/30 bg-sand/40 p-4 text-sm">
                <p className="font-medium">{t("testMode")}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {t.rich("testModeBody", {
                    success: () => (
                      <span dir="ltr" className="font-mono text-foreground">
                        {TEST_CARD_SUCCESS}
                      </span>
                    ),
                    decline: () => (
                      <span dir="ltr" className="font-mono text-foreground">
                        {TEST_CARD_DECLINE}
                      </span>
                    ),
                  })}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCardNumber(TEST_CARD_SUCCESS);
                    setExpiry(`12/${String(new Date().getFullYear() + 3).slice(-2)}`);
                    setCvc("123");
                  }}
                  className="mt-3 link-underline label-caps text-xs"
                >
                  {t("fillTestCard")}
                </button>
              </div>
              <Field
                id="cardName"
                name="cardName"
                autoComplete="cc-name"
                label={t("cardName")}
                defaultValue={user?.name}
                error={errors.cardName}
                required
              />
              <Field
                id="cardNumber"
                inputMode="numeric"
                autoComplete="cc-number"
                label={t("cardNumber")}
                placeholder="1234 1234 1234 1234"
                value={cardNumber}
                onChange={(event) => setCardNumber(formatCardNumber(event.target.value))}
                error={errors.cardNumber}
                dir="ltr"
                required
              />
              <div className="grid grid-cols-2 gap-5">
                <Field
                  id="cardExpiry"
                  inputMode="numeric"
                  autoComplete="cc-exp"
                  label={t("expiry")}
                  placeholder={t("expiryPlaceholder")}
                  value={expiry}
                  onChange={(event) => setExpiry(formatExpiry(event.target.value))}
                  error={errors.cardExpiry}
                  dir="ltr"
                  required
                />
                <Field
                  id="cardCvc"
                  inputMode="numeric"
                  autoComplete="cc-csc"
                  label={t("cvc")}
                  placeholder="123"
                  maxLength={4}
                  value={cvc}
                  onChange={(event) => setCvc(event.target.value.replace(/\D/g, ""))}
                  error={errors.cardCvc}
                  dir="ltr"
                  required
                />
              </div>
            </div>
          ) : (
            <p className="mt-6 text-sm leading-relaxed text-muted-foreground">{t("codNote")}</p>
          )}
        </Section>
      </div>

      {/* Summary */}
      <aside
        aria-labelledby="summary-title"
        className="lg:sticky lg:top-[calc(var(--header-height)+2rem)] lg:col-span-5 lg:self-start"
      >
        <div className="bg-sand/40 p-6 lg:p-8">
          <div className="flex items-baseline justify-between">
            <h2 id="summary-title" className="label-caps">
              {t("summary")}
            </h2>
            <Link href="/cart" className="link-underline text-xs">
              {t("editBag")}
            </Link>
          </div>
          <ul className="mt-6 space-y-4">
            {items.map((item, i) => (
              <li key={item.variantId} className="flex gap-4">
                <div className="relative aspect-[4/5] w-16 shrink-0 bg-sand">
                  {item.image && (
                    <Image src={item.image.src} alt="" fill sizes="64px" className="object-cover" />
                  )}
                  <span className="absolute -end-2 -top-2 flex size-5 items-center justify-center rounded-full bg-ink text-[0.625rem] text-paper tabular-nums">
                    {item.quantity}
                  </span>
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-medium">{item.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.colorName} · {item.variant.size}
                  </p>
                </div>
                <p className="text-sm tabular-nums">
                  {money(totals.unitPrices[i]! * item.quantity)}
                </p>
              </li>
            ))}
          </ul>
          <dl className="mt-6 space-y-2 border-t border-line pt-5 text-sm">
            <div className="flex justify-between">
              <dt>{t("subtotal")}</dt>
              <dd className="tabular-nums">{money(totals.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>{t("shipping")}</dt>
              <dd className="tabular-nums">
                {totals.shipping === 0 ? t("free") : money(totals.shipping)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-line pt-3">
              <dt className="label-caps">{t("total")}</dt>
              <dd className="text-xl tabular-nums">{money(totals.total)}</dd>
            </div>
          </dl>
          <p className="mt-2 text-xs text-muted-foreground">{t("taxNote")}</p>

          <p
            id="checkout-error"
            tabIndex={-1}
            role="alert"
            className="mt-5 text-sm text-destructive outline-none empty:hidden"
          >
            {errors.form}
          </p>
          {errors.formLink && (
            <Link href="/cart" className="mt-2 inline-block link-underline text-sm">
              {t("reviewBag")}
            </Link>
          )}

          <Button type="submit" size="xl" className="mt-5 w-full" disabled={pending}>
            <LockIcon aria-hidden className="size-3.5" />
            {pending
              ? t("placing")
              : payment === "cod"
                ? t("placeOrder")
                : t("pay", { amount: money(totals.total) })}
          </Button>
          <p className="mt-3 text-center text-xs text-muted-foreground">{t("simulated")}</p>
          <PrivacyNote className="mt-2 text-center text-xs text-muted-foreground" />
        </div>
      </aside>
    </form>
  );
}

/** An order snapshots the address itself, without the address-book id and label. */
function stripId({ id, label, ...address }: Address) {
  void id;
  void label;
  return address;
}

/** Map an API error to field and form messages. */
function errorsFor(error: unknown, t: ReturnType<typeof useTranslations<"checkout">>): Errors {
  if (!isApiError(error)) return { form: t("errors.generic") };
  switch (error.code) {
    case "validation": {
      const fields = invalidFields(error.details);
      const has = (path: string) => fields.has(path);
      return {
        email: has("email") ? t("errors.email") : undefined,
        fullName: has("address.fullName") ? t("errors.fullName") : undefined,
        line1: has("address.line1") ? t("errors.line1") : undefined,
        city: has("address.city") ? t("errors.city") : undefined,
        postalCode: has("address.postalCode") ? t("errors.postalCode") : undefined,
        phone: has("address.phone") ? t("errors.phone") : undefined,
        cardName: has("payment.name") ? t("errors.cardName") : undefined,
        form: t("errors.fix"),
      };
    }
    case "payment_declined": {
      const reason = String(error.details?.reason ?? "card_declined");
      const field =
        reason === "expired_card"
          ? "cardExpiry"
          : reason === "incorrect_cvc"
            ? "cardCvc"
            : "cardNumber";
      const known = [
        "not_a_test_card",
        "card_declined",
        "insufficient_funds",
        "expired_card",
        "incorrect_cvc",
      ];
      const message = t(
        `errors.${known.includes(reason) ? reason : "card_declined"}` as "errors.card_declined",
      );
      return { [field]: message, form: t("errors.paymentFailed") };
    }
    case "out_of_stock":
      return { form: t("errors.outOfStock"), formLink: "cart" };
    case "cart_empty":
      return { form: t("errors.cartEmpty"), formLink: "cart" };
    case "payment_method_unavailable":
      return { form: t("errors.codUnavailable") };
    default:
      return { form: t("errors.generic") };
  }
}

function Section({
  index,
  title,
  children,
}: {
  index: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={`step-${index}`}>
      <h2 id={`step-${index}`} className="mb-6 flex items-baseline gap-4 text-display text-3xl">
        <span className="font-sans text-xs tracking-widest text-muted-foreground tabular-nums">
          0{index}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** A radio styled as a selectable card. */
function ChoiceCard({
  name,
  value,
  checked,
  disabled,
  onChange,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer gap-3 border p-4 transition-colors",
        checked ? "border-ink" : "border-line hover:border-ink/50",
        disabled && "cursor-not-allowed opacity-50 hover:border-line",
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={() => onChange(value)}
        className="mt-1 size-4 shrink-0 accent-ink"
      />
      <span className="min-w-0 text-sm">{children}</span>
    </label>
  );
}

function EmptyCheckout() {
  const t = useTranslations("checkout");
  return (
    <div className="flex flex-col items-start gap-6 border-t border-line py-16">
      <p className="text-display text-3xl">{t("empty")}</p>
      <Link href="/shop" className={buttonVariants({ size: "xl" })}>
        {t("shop")}
      </Link>
    </div>
  );
}

function CheckoutSkeleton() {
  return (
    <div aria-hidden className="grid gap-16 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-40 animate-pulse bg-sand/60" />
        ))}
      </div>
      <div className="h-96 animate-pulse bg-sand/60 lg:col-span-5" />
    </div>
  );
}
