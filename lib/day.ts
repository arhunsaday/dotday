/** A day is a local calendar date written YYYY-MM-DD. It starts at 4 am, so a late-night entry counts for the evening before. */
export const DAY_START_HOUR = 4

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

export function isValidDay(day: string): boolean {
  if (!DAY_RE.test(day)) return false
  const [y, m, d] = day.split("-").map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
}

export function calendarDate(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant)
}

export function dayInZone(instant: Date, timeZone: string): string {
  const local = calendarDate(instant, timeZone)
  return minutesInZone(instant, timeZone) < DAY_START_HOUR * 60 ? addDays(local, -1) : local
}

export function minutesInZone(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instant)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0)
  return get("hour") * 60 + get("minute")
}

function toUtcDate(day: string): Date {
  const [y, m, d] = day.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

export function addDays(day: string, amount: number): string {
  const date = toUtcDate(day)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()
}

export function dayKey(year: number, monthIndex: number, date: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(date).padStart(2, "0")}`
}

export function formatDay(day: string, locale = "fr-FR"): string {
  const label = new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "short",
  }).format(toUtcDate(day))
  return label.charAt(0).toUpperCase() + label.slice(1)
}
