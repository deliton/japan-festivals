interface Kept<Value> {
  read: () => Value;
  write: (raw: string | null, value: Value) => void;
  subscribe: (listener: () => void) => () => void;
}

export function keep<Value>(area: () => Storage, key: string, parse: (raw: string | null) => Value): Kept<Value> {
  const listeners = new Set<() => void>();
  let known: { raw: string | null; value: Value } = { raw: null, value: parse(null) };

  const stored = (): string | null => {
    try {
      return area().getItem(key);
    } catch {
      return known.raw;
    }
  };

  const read = (): Value => {
    const raw = stored();
    if (raw !== known.raw) known = { raw, value: parse(raw) };
    return known.value;
  };

  const write = (raw: string | null, value: Value) => {
    known = { raw, value };
    try {
      if (raw) area().setItem(key, raw);
      else area().removeItem(key);
    } catch {
      known = { raw: null, value };
    }
    for (const listener of listeners) listener();
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    window.addEventListener("storage", listener);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", listener);
    };
  };

  return { read, write, subscribe };
}
