import { addDays, isValidDay } from "./day"
import type { DayEntry } from "./criteria"
import type { DayPatch } from "./day-patch"

export const DAY_WINDOW_RADIUS = 7
export const DAY_WINDOW_TTL = 120_000
export const LAST_VALUE_DAYS = 60

export function dayWindow(center: string, today: string) {
  const end = addDays(center, DAY_WINDOW_RADIUS)
  return {
    from: addDays(center, -(DAY_WINDOW_RADIUS + LAST_VALUE_DAYS)),
    start: addDays(center, -DAY_WINDOW_RADIUS),
    end: end > today ? today : end,
  }
}

export function dayFromPath(path: string | null, today: string, fallback: string) {
  if (path === "/") return today
  const day = path?.match(/^\/day\/(\d{4}-\d{2}-\d{2})$/)?.[1]
  return day && isValidDay(day) && day <= today ? day : fallback
}

export function dayHref(day: string, today: string) {
  return day === today ? "/" : `/day/${day}`
}

export function lastValuesBefore(entries: readonly DayEntry[], day: string) {
  const from = addDays(day, -LAST_VALUE_DAYS)
  const result: Record<string, number> = {}
  for (const entry of [...entries].filter(e => e.day >= from && e.day < day).sort((a, b) => b.day.localeCompare(a.day))) {
    for (const [id, value] of Object.entries(entry.values)) result[id] ??= value
  }
  return result
}

/** Apply only a server-confirmed patch. An explicit null removes the criterion value. */
export function applySavedPatch(previous: readonly DayEntry[], day: string, patch: DayPatch): DayEntry[] {
  const entry = previous.find(e => e.day === day)
  const next: DayEntry = entry ? { ...entry, values: { ...entry.values } } : { day, rating: null, note: "", tags: [], values: {} }
  if (patch.rating !== undefined) next.rating = patch.rating
  if (patch.city !== undefined) next.city = patch.city
  if (patch.note !== undefined) next.note = patch.note
  if (patch.tags !== undefined) next.tags = [...new Set(patch.tags)]
  for (const [id, value] of Object.entries(patch.values ?? {})) {
    if (value === null) delete next.values[id]
    else next.values[id] = value
  }
  return [...previous.filter(e => e.day !== day), next]
}


export function weekForDay(day: string) {
  const offset = (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7
  const monday = addDays(day, -offset)
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index))
}

export function removeSavedDay(entries: readonly DayEntry[], day: string) {
  return entries.filter(entry => entry.day !== day)
}

/** Only unsaved days inherit. A saved blank city is deliberate, including after clearing. */
export function cityForDay(entries: readonly DayEntry[], day: string) {
  const saved = entries.find(entry => entry.day === day)
  if (saved) return saved.city ?? null
  const yesterday = addDays(day, -1)
  return entries.find(entry => entry.day === yesterday)?.city ?? null
}
