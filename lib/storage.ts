// Safe localStorage helpers. Storage can be full, blocked or hold old data,
// so every read is validated and every failure falls back quietly.

export const STORAGE_KEYS = {
  chat: "fitness-coach-chat-v1",
  progress: "fitness-coach-progress-v1",
  plans: "fitness-coach-plans-v1",
} as const;

export function load<T>(key: string, parse: (value: unknown) => T | null, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = parse(JSON.parse(raw));
      if (parsed !== null) return parsed;
    }
  } catch {
    // Corrupt or unavailable storage: start fresh.
  }
  return fallback();
}

export function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: everything still works for this visit.
  }
}
