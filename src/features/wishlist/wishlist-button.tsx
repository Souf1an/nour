"use client";

import { cn } from "cn";
import { HeartIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { signInPathHere } from "@/features/auth/sign-in-path";
import { toggleWishlist, useStore } from "@/features/store/store";
import { useRouter } from "@/i18n/navigation";

/**
 * Heart toggle. Saving needs an account (wishlists follow you across devices), so guests
 * are sent to sign in and brought back to this page.
 */
export function WishlistButton({
  slug,
  name,
  variant,
}: {
  slug: string;
  name: string;
  variant: "card" | "page";
}) {
  const t = useTranslations("wishlist");
  const router = useRouter();
  const { ready, user, wishlist } = useStore();
  const [error, setError] = useState(false);
  const saved = wishlist.includes(slug);

  function onClick() {
    if (!ready) return;
    if (!user) {
      router.push(signInPathHere());
      return;
    }
    setError(false);
    toggleWishlist(slug).catch(() => setError(true));
  }

  const label = saved ? t("remove", { name }) : t("add", { name });

  if (variant === "card") {
    return (
      <button
        type="button"
        aria-pressed={saved}
        aria-label={label}
        title={label}
        onClick={onClick}
        className="absolute end-1.5 top-1.5 inline-flex size-10 items-center justify-center text-ink"
      >
        <span className="inline-flex size-8 items-center justify-center rounded-full bg-paper/80 backdrop-blur-sm">
          <HeartIcon
            aria-hidden
            className={cn("size-4 transition-transform active:scale-90", saved && "fill-ink")}
            strokeWidth={1.5}
          />
        </span>
      </button>
    );
  }

  return (
    <div>
      <button
        type="button"
        aria-pressed={saved}
        onClick={onClick}
        className="inline-flex h-12 w-full items-center justify-center gap-2 border border-line label-caps transition-colors hover:border-ink"
      >
        <HeartIcon aria-hidden className={cn("size-4", saved && "fill-ink")} strokeWidth={1.5} />
        {saved ? t("saved") : t("save")}
      </button>
      <p role="status" className="mt-2 text-sm text-destructive empty:hidden">
        {error ? t("error") : null}
      </p>
    </div>
  );
}
