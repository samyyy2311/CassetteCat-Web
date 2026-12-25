// A browser can refuse storage or hold a damaged value, and neither may stop the app or the music.
// What the browser wouldn't take is held here until a later write succeeds.
const held = new Map<string, unknown>()

export const unsaved = (key: string) => held.has(key)

export function load<T>(key: string, fallback: T): T {
  if (held.has(key)) return (held.get(key) ?? fallback) as T
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}

// Null removes the value. Returns whether the change was kept.
export function store(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
    held.delete(key)
    return true
  } catch {
    held.set(key, value)
    return false
  }
}
