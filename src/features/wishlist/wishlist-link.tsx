"use client";

import { HeartIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useStore } from "@/features/store/store";
import { Link } from "@/i18n/navigation";

/** Header heart with the number of saved pieces. */
export function WishlistLink() {
  const t = useTranslations("wishlist");
  const { wishlist } = useStore();
  const count = wishlist.length;
  return (
    <Link
      href="/wishlist"
      aria-label={t("linkLabel", { count })}
      className="relative inline-flex size-11 items-center justify-center sm:size-auto"
    >
      <HeartIcon aria-hidden className="size-5 sm:size-4" strokeWidth={1.5} />
      {count > 0 && (
        <span
          aria-hidden
          className="absolute end-1 top-1.5 flex size-4 items-center justify-center rounded-full bg-ink text-[0.625rem] text-paper tabular-nums sm:-end-2.5 sm:-top-2"
        >
          {count}
        </span>
      )}
    </Link>
  );
}
