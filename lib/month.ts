import { addDays, daysInMonth, isValidDay } from "./day"
import { averageRating, streak } from "./stats"
import type { DayEntry } from "./criteria"

export function monthRange(requested: unknown, today: string) {
  const current = today.slice(0, 7)
  const month =
    typeof requested === "string" &&
    requested.length === 7 &&
    requested >= "1900-01" &&
    requested <= current &&
    isValidDay(requested + "-01")
      ? requested
      : current
  const first = month + "-01"
  const count = daysInMonth(Number(month.slice(0, 4)), Number(month.slice(5)) - 1)
  const last = addDays(first, count - 1)
  return {
    month,
    first,
    last,
    count,
    offset: (new Date(first + "T12:00Z").getUTCDay() + 6) % 7,
    previous: month > "1900-01" ? addDays(first, -1).slice(0, 7) : null,
    next: month < current ? addDays(last, 1).slice(0, 7) : null,
  }
}

export function monthReport(entries: DayEntry[], month: string) {
  const days = entries.filter((e) => e.day.slice(0, 7) === month)
  const rated = days.filter((e) => e.rating !== null)
  const counts = [1, 2, 3, 4, 5].map((value) => rated.filter((e) => e.rating === value).length)
  return {
    logged: days.length,
    rated: rated.length,
    counts,
    average: averageRating(rated),
    good: counts[3] + counts[4],
    best: days.length ? streak(new Set(days.map((e) => e.day)), days[0].day).best : 0,
  }
}
