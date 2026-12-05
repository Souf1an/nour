import { cn } from "cn";

/**
 * NOUR brand mark: a ring with a crescent of light on one side, like light falling
 * across fabric. It doubles as the "O" in the wordmark.
 *
 * Geometry (100×100): the ring is a circle (r = 46). The lit crescent sits between
 * the ring's right half and a half-ellipse (rx = 23) inside it.
 */
export function CrescentMark({
  className,
  strokeWidth = 4,
  title,
}: {
  className?: string;
  strokeWidth?: number;
  /** Accessible name when the mark stands alone; omit when it's decorative. */
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={cn("shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <circle cx="50" cy="50" r={46} fill="none" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M50 4 A46 46 0 0 1 50 96 A23 46 0 0 0 50 4 Z" fill="currentColor" />
    </svg>
  );
}

/**
 * Wordmark: N · crescent · U R, set in Bodoni Moda. It's always Latin and left-to-right,
 * like most fashion logotypes, so it looks the same in every locale. The accessible name
 * comes from the surrounding link. The letters are drawn as generated content, not text,
 * so the logotype's "N·UR" spelling isn't read as the link's visible label (WCAG 2.5.3).
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      dir="ltr"
      className={cn(
        "inline-flex items-center font-[family-name:var(--font-bodoni)] text-[1.75rem] leading-none tracking-[0.3em] uppercase",
        className,
      )}
    >
      <span className="before:content-['N']" />
      <CrescentMark strokeWidth={5} className="me-[0.3em] size-[0.72em]" />
      <span className="before:content-['UR']" />
    </span>
  );
}
