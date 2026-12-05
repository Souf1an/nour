import { Suspense } from "react";
import { getCurrency } from "@/features/currency/get-currency";
import { CurrencySwitcher } from "./currency-switcher";

async function Resolved(props: { className?: string; align?: "start" | "end" }) {
  return <CurrencySwitcher current={await getCurrency()} {...props} />;
}

/**
 * Reads the currency cookie (request data), so it streams in behind Suspense while the
 * rest of the header is served from the prerendered static shell.
 */
export function CurrencySwitcherServer(props: { className?: string; align?: "start" | "end" }) {
  return (
    <Suspense
      fallback={<span aria-hidden className="inline-block h-6 w-10 animate-pulse bg-sand" />}
    >
      <Resolved {...props} />
    </Suspense>
  );
}
