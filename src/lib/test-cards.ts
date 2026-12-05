/**
 * Simulated card payments. Only Stripe's published test card numbers are accepted:
 * the demo must never train people to type a real card into it, so anything else is
 * refused with a hint to use a test card.
 * https://docs.stripe.com/testing#cards
 */
export type CardFailure =
  "not_a_test_card" | "card_declined" | "insufficient_funds" | "expired_card" | "incorrect_cvc";

export type CardOutcome =
  { ok: true; brand: string; last4: string } | { ok: false; reason: CardFailure };

const testCards: Record<string, { brand: string; outcome: "success" | CardFailure }> = {
  "4242424242424242": { brand: "Visa", outcome: "success" },
  "4000056655665556": { brand: "Visa", outcome: "success" }, // Visa (debit)
  "5555555555554444": { brand: "Mastercard", outcome: "success" },
  "2223003122003222": { brand: "Mastercard", outcome: "success" },
  "378282246310005": { brand: "American Express", outcome: "success" },
  "4000000000000002": { brand: "Visa", outcome: "card_declined" },
  "4000000000009995": { brand: "Visa", outcome: "insufficient_funds" },
  "4000000000000069": { brand: "Visa", outcome: "expired_card" },
  "4000000000000127": { brand: "Visa", outcome: "incorrect_cvc" },
};

export const TEST_CARD_SUCCESS = "4242 4242 4242 4242";
export const TEST_CARD_DECLINE = "4000 0000 0000 0002";

export const normalizeCardNumber = (value: string) => value.replace(/[\s-]/g, "");

/** Charge a test card. `expiry` is "MM/YY"; `now` is injectable for tests. */
export function chargeTestCard(
  card: { number: string; expiry: string; cvc: string },
  now: Date = new Date(),
): CardOutcome {
  const number = normalizeCardNumber(card.number);
  const test = testCards[number];
  if (!test) return { ok: false, reason: "not_a_test_card" };

  const match = /^(\d{2})\s*\/\s*(\d{2})$/.exec(card.expiry.trim());
  const month = Number(match?.[1]);
  const year = 2000 + Number(match?.[2]);
  // A card is valid through the last day of its expiry month.
  if (!match || month < 1 || month > 12 || new Date(year, month, 1) <= now) {
    return { ok: false, reason: "expired_card" };
  }
  const cvcLength = test.brand === "American Express" ? 4 : 3;
  if (!new RegExp(`^\\d{${cvcLength}}$`).test(card.cvc.trim())) {
    return { ok: false, reason: "incorrect_cvc" };
  }
  if (test.outcome !== "success") return { ok: false, reason: test.outcome };
  return { ok: true, brand: test.brand, last4: number.slice(-4) };
}
