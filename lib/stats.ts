import { addDays } from "./day"
import { isNumeric, isGood, valueOf, type Criterion, type DayEntry } from "./criteria"

export type Streak = { current: number; best: number }

/** Current counts back from today, or from yesterday while today is still open. */
export function streak(days: Set<string>, today: string): Streak {
  let current = 0
  let cursor = days.has(today) ? today : addDays(today, -1)
  while (days.has(cursor)) {
    current++
    cursor = addDays(cursor, -1)
  }
  let best = 0
  let run = 0
  let previous: string | null = null
  for (const day of [...days].sort()) {
    run = previous !== null && addDays(previous, 1) === day ? run + 1 : 1
    best = Math.max(best, run)
    previous = day
  }
  return { current, best }
}

export function goodDays(entries: DayEntry[], criterion: Criterion): Set<string> {
  return new Set(entries.filter((e) => isGood(criterion, valueOf(criterion, e))).map((e) => e.day))
}

export type RatingLink = {
  criterion: Criterion
  withGood: number
  withoutGood: number
  diff: number
  withCount: number
  withoutCount: number
}

const mean = (xs: number[]) => xs.reduce((sum, x) => sum + x, 0) / xs.length

/** How much higher the day's rating is when a criterion went well. */
export function ratingLinks(entries: DayEntry[], criteria: Criterion[], minSamples = 5): RatingLink[] {
  const links: RatingLink[] = []
  for (const criterion of criteria) {
    if (isNumeric(criterion.type) || criterion.type === "choice") continue
    const good: number[] = []
    const bad: number[] = []
    for (const entry of entries) {
      if (entry.rating === null) continue
      const verdict = isGood(criterion, valueOf(criterion, entry))
      if (verdict === true) good.push(entry.rating)
      if (verdict === false) bad.push(entry.rating)
    }
    if (good.length < minSamples || bad.length < minSamples) continue
    const withGood = mean(good)
    const withoutGood = mean(bad)
    links.push({ criterion, withGood, withoutGood, diff: withGood - withoutGood, withCount: good.length, withoutCount: bad.length })
  }
  return links.filter((l) => Math.abs(l.diff) >= 0.3).sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))
}

export function averageRating(entries: DayEntry[]): number | null {
  const ratings = entries.flatMap((e) => (e.rating === null ? [] : [e.rating]))
  return ratings.length ? mean(ratings) : null
}


/** A weekday average uses rated days only; missing days are never treated as bad ratings. */
export function weekdayRatings(entries: readonly DayEntry[], today: string, windowDays = 90) {
  const from = addDays(today, -(windowDays - 1))
  const groups = Array.from({ length: 7 }, () => [] as number[])
  for (const entry of entries) {
    if (entry.day < from || entry.day > today || entry.rating === null) continue
    const weekday = (new Date(`${entry.day}T12:00:00Z`).getUTCDay() + 6) % 7
    groups[weekday].push(entry.rating)
  }
  return groups.map((values, weekday) => ({ weekday, count: values.length, average: values.length ? mean(values) : null }))
}
