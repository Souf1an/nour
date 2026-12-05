import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderRoute, OrderSkeleton } from "@/features/orders/order-view";

/**
 * Orders live in the visitor's browser, so there's nothing to prerender per order: one
 * shell (built from a sample number) serves every order and the client fills it in.
 */
export function generateStaticParams() {
  return [{ number: "NR-10001" }];
}

/** Static: reading the order number here would block prefetching. The client renders the
 *  title (React hoists <title>) once the order is known. */
export const metadata: Metadata = { robots: { index: false } };

/** Synchronous on purpose: the order number is read on the client, inside Suspense. */
export default function OrderPage() {
  return (
    <div className="container-page pt-10 pb-24 lg:pt-16 lg:pb-36">
      <Suspense fallback={<OrderSkeleton />}>
        <OrderRoute />
      </Suspense>
    </div>
  );
}
