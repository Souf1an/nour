import { cn } from "cn";

/**
 * NOUR wordmark. Always set in Latin, like most fashion logotypes, so it stays
 * identical across locales. The accessible name comes from the surrounding link.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      dir="ltr"
      className={cn(
        "font-[family-name:var(--font-instrument)] text-[1.75rem] leading-none tracking-[0.32em] uppercase",
        className,
      )}
    >
      Nour
    </span>
  );
}
