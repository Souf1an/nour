import { cn } from "cn";
import type { ComponentProps } from "react";

/** Labelled text input with an inline error (wired up with aria-invalid/-describedby). */
export function Field({
  id,
  label,
  error,
  hint,
  className,
  ...input
}: ComponentProps<"input"> & { id: string; label: string; error?: string | null; hint?: string }) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ");
  return (
    <div className={className}>
      <label htmlFor={id} className="label-caps text-muted-foreground">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className="mt-2 h-12 w-full border border-line bg-transparent px-4 text-base transition-colors outline-none focus:border-ink disabled:bg-sand/30 disabled:text-muted-foreground aria-invalid:border-destructive"
        {...input}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className={cn("mt-1.5 text-xs text-destructive")}>
          {error}
        </p>
      )}
    </div>
  );
}

/** Field paths that failed validation, from a `validation` ApiError's details. */
export function invalidFields(details: Record<string, unknown> | undefined): Set<string> {
  const fields = Array.isArray(details?.fields) ? details.fields : [];
  return new Set(
    fields.flatMap((f: unknown) =>
      f && typeof f === "object" && "path" in f && typeof f.path === "string" ? [f.path] : [],
    ),
  );
}
