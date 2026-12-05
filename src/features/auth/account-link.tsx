"use client";

import { useTranslations } from "next-intl";
import { useStore } from "@/features/store/store";
import { Link } from "@/i18n/navigation";

/** "Sign in" for guests, "Account" once signed in. */
export function AccountLink({ className, onClick }: { className?: string; onClick?: () => void }) {
  const t = useTranslations("header");
  const { ready, user } = useStore();
  const signedOut = ready && !user;
  return (
    <Link href={signedOut ? "/sign-in" : "/account"} onClick={onClick} className={className}>
      {signedOut ? t("signIn") : t("account")}
    </Link>
  );
}
