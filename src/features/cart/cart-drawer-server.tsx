import { ShoppingBagIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { getCurrency } from "@/features/currency/get-currency";
import { Link } from "@/i18n/navigation";
import { CartDrawer } from "./cart-drawer";

async function Resolved() {
  return <CartDrawer currency={await getCurrency()} />;
}

/** The drawer prices lines in the visitor's currency (a cookie), so it streams in behind
 *  Suspense; the static shell shows a plain link to the bag page meanwhile. */
export async function CartDrawerServer() {
  const t = await getTranslations("header");
  return (
    <Suspense
      fallback={
        <Link
          href="/cart"
          aria-label={t("bag")}
          className="-me-2 inline-flex size-11 items-center justify-center sm:me-0 sm:size-auto"
        >
          <ShoppingBagIcon aria-hidden className="size-5 sm:hidden" strokeWidth={1.5} />
          <span className="hidden link-underline py-1 sm:inline">{t("bag")}</span>
        </Link>
      }
    >
      <Resolved />
    </Suspense>
  );
}
