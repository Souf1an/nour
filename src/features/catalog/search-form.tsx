"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";

/**
 * Large search field. Submitting navigates to /search?q=… (a fresh search drops any
 * filters from the previous one). Works without JavaScript too: it's a GET form.
 */
export function SearchForm({ autoFocus = false }: { autoFocus?: boolean }) {
  const t = useTranslations("search");
  const router = useRouter();
  const initial = useSearchParams().get("q") ?? "";
  const [value, setValue] = useState(initial);
  // Follow the URL when it changes underneath us (e.g. a suggestion link).
  const [synced, setSynced] = useState(initial);
  if (initial !== synced) {
    setSynced(initial);
    setValue(initial);
  }
  const input = useRef<HTMLInputElement>(null);

  return (
    <SearchFormView
      value={value}
      autoFocus={autoFocus}
      inputRef={input}
      labels={{
        label: t("label"),
        placeholder: t("placeholder"),
        submit: t("submit"),
        clear: t("clear"),
      }}
      onChange={setValue}
      onClear={() => {
        setValue("");
        input.current?.focus();
      }}
      onSubmit={(event) => {
        event.preventDefault();
        const q = value.trim();
        router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
      }}
    />
  );
}

/** Static version for the prerendered shell (before the URL is known). */
export function SearchFormFallback() {
  const t = useTranslations("search");
  return (
    <SearchFormView
      value=""
      labels={{
        label: t("label"),
        placeholder: t("placeholder"),
        submit: t("submit"),
        clear: t("clear"),
      }}
    />
  );
}

function SearchFormView({
  value,
  labels,
  autoFocus,
  inputRef,
  onChange,
  onClear,
  onSubmit,
}: {
  value: string;
  labels: { label: string; placeholder: string; submit: string; clear: string };
  autoFocus?: boolean;
  inputRef?: React.Ref<HTMLInputElement>;
  onChange?: (value: string) => void;
  onClear?: () => void;
  onSubmit?: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form role="search" action="/search" onSubmit={onSubmit} className="relative">
      <label htmlFor="site-search" className="sr-only">
        {labels.label}
      </label>
      <SearchIcon
        aria-hidden
        className="pointer-events-none absolute start-0 top-1/2 size-6 -translate-y-1/2 text-muted-foreground"
        strokeWidth={1.25}
      />
      <input
        ref={inputRef}
        id="site-search"
        name="q"
        type="search"
        autoComplete="off"
        enterKeyHint="search"
        autoFocus={autoFocus}
        placeholder={labels.placeholder}
        value={onChange ? value : undefined}
        defaultValue={onChange ? undefined : value}
        onChange={onChange && ((event) => onChange(event.target.value))}
        className="h-16 w-full border-b border-ink bg-transparent ps-10 pe-24 font-display text-[clamp(1.75rem,3.5vw,2.75rem)] outline-none placeholder:text-muted-foreground/60 [&::-webkit-search-cancel-button]:hidden"
      />
      <div className="absolute end-0 top-1/2 flex -translate-y-1/2 items-center gap-1">
        {value && onClear && (
          <button
            type="button"
            onClick={onClear}
            aria-label={labels.clear}
            className="inline-flex size-11 items-center justify-center"
          >
            <XIcon aria-hidden className="size-5" strokeWidth={1.5} />
          </button>
        )}
        <button type="submit" className="link-underline py-1 label-caps">
          {labels.submit}
        </button>
      </div>
    </form>
  );
}
