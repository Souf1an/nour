import { cn } from "cn";
import { StarIcon } from "lucide-react";

/**
 * Five stars filled to `value` (0–5, fractions allowed): an outlined row with a filled
 * row on top, clipped from the reading-start edge (so it fills right-to-left in Arabic).
 * Decorative: always pair it with text for screen readers.
 */
export function Stars({ value, small = false }: { value: number; small?: boolean }) {
  const row = (filled: boolean) => (
    <span className="flex w-max gap-0.5">
      {Array.from({ length: 5 }, (_, i) => (
        <StarIcon
          key={i}
          aria-hidden
          strokeWidth={1.25}
          className={cn(
            "shrink-0",
            small ? "size-3" : "size-3.5",
            filled ? "fill-ink text-ink" : "text-ink/30",
          )}
        />
      ))}
    </span>
  );
  const percent = (Math.max(0, Math.min(5, value)) / 5) * 100;
  return (
    <span aria-hidden className="relative inline-flex">
      {row(false)}
      <span className="absolute inset-y-0 start-0 overflow-hidden" style={{ width: `${percent}%` }}>
        {row(true)}
      </span>
    </span>
  );
}
