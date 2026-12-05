/**
 * Where the mock database is persisted. The browser driver uses localStorage and falls
 * back to memory when it's unavailable (server render, private mode, quota exceeded),
 * so the store never crashes the page.
 */
export type StorageDriver = {
  read(key: string): string | null;
  write(key: string, value: string): void;
  remove(key: string): void;
  /** Notifies when another tab changes the key. Returns an unsubscribe function. */
  watch?(key: string, onChange: () => void): () => void;
};

export function memoryDriver(initial: Record<string, string> = {}): StorageDriver {
  const data = new Map(Object.entries(initial));
  return {
    read: (key) => data.get(key) ?? null,
    write: (key, value) => void data.set(key, value),
    remove: (key) => void data.delete(key),
  };
}

export function browserDriver(): StorageDriver {
  const fallback = memoryDriver();
  const local = (): Storage | null => {
    try {
      return typeof window === "undefined" ? null : window.localStorage;
    } catch {
      return null; // access denied (e.g. cookies blocked)
    }
  };

  return {
    read(key) {
      try {
        return local()?.getItem(key) ?? fallback.read(key);
      } catch {
        return fallback.read(key);
      }
    },
    write(key, value) {
      try {
        const storage = local();
        if (storage) storage.setItem(key, value);
        else fallback.write(key, value);
      } catch {
        fallback.write(key, value); // quota exceeded: keep working for this session
      }
    },
    remove(key) {
      try {
        local()?.removeItem(key);
      } catch {
        // ignore
      }
      fallback.remove(key);
    },
    watch(key, onChange) {
      if (typeof window === "undefined") return () => {};
      const listener = (event: StorageEvent) => {
        if (event.key === key) onChange();
      };
      window.addEventListener("storage", listener);
      return () => window.removeEventListener("storage", listener);
    },
  };
}
