"use client";

import { cn } from "cn";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useOptimistic, useTransition } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { setCurrency } from "@/features/currency/actions";
import { currencies, type Currency } from "@/lib/currency";

/**
 * Currency picker. The label flips instantly (useOptimistic) while the Server Action
 * writes the cookie and Next re-renders prices on the server.
 */
export function CurrencySwitcher({
  current,
  className,
  align = "end",
}: {
  current: Currency;
  className?: string;
  align?: "start" | "end";
}) {
  const t = useTranslations("switchers");
  const [optimistic, setOptimistic] = useOptimistic(current);
  const [pending, startTransition] = useTransition();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        // The name includes the visible code (WCAG 2.5.3, label in name).
        aria-label={`${t("currency")}: ${optimistic}, ${t(`currencyNames.${optimistic}`)}`}
        className={cn(
          "inline-flex items-center gap-1 py-1 transition-opacity hover:text-foreground",
          pending && "opacity-60",
          className,
        )}
      >
        {optimistic}
        <ChevronDownIcon aria-hidden className="size-3" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="w-52 border border-line p-1 shadow-none ring-0">
        {currencies.map((code) => (
          <DropdownMenuItem
            key={code}
            onClick={() =>
              startTransition(async () => {
                setOptimistic(code);
                await setCurrency(code);
              })
            }
            className="flex items-center justify-between gap-4 px-3 py-2 text-sm"
          >
            <span>
              <span className="font-medium">{code}</span>
              <span className="ms-2 text-muted-foreground">{t(`currencyNames.${code}`)}</span>
            </span>
            {code === optimistic && <CheckIcon aria-hidden className="size-3.5" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
