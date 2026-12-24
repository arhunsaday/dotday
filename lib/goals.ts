import { addDays } from "./day"
import type { Criterion, DayEntry } from "./criteria"

export type Goal =
  | { kind: "daily" }
  | { kind: "weekdays"; days: number[] }
  | { kind: "weekly"; count: number }
export type GoalVersion = Goal & { effectiveOn: string }
export const DAILY: Goal = { kind: "daily" }

export function weekday(day: string) {
  return (new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7
}
export const monday = (day: string) => addDays(day, -weekday(day))
export const nextMonday = (day: string) => addDays(monday(day), 7)

export function goalAt(criterion: Pick<Criterion, "goals">, day: string): Goal {
  return (criterion.goals ?? []).filter(g => g.effectiveOn <= day).sort((a,b) => b.effectiveOn.localeCompare(a.effectiveOn))[0] ?? DAILY
}
export function latestGoal(criterion: Pick<Criterion,"goals">, day: string): Goal {
  return goalAt(criterion, nextMonday(day))
}
// Only scheduled days are obligations; flexible weekly goals are evaluated as a week.
export function isRestDay(criterion: Pick<Criterion,"goals">, day: string) {
  const goal = goalAt(criterion, day)
  return goal.kind === "weekdays" && !goal.days.includes(weekday(day))
}
export function goalProgress(criterion: Criterion, entries: readonly DayEntry[], day: string) {
  const goal = goalAt(criterion, day)
  if (criterion.type !== "boolean" || goal.kind === "daily") return null
  const start = monday(day)
  const target = goal.kind === "weekly" ? goal.count : goal.days.length
  const done = new Set(entries.filter(e => e.day >= start && e.day <= day
    && (goal.kind !== "weekdays" || goal.days.includes(weekday(e.day)))
    && (criterion.inverted ? (e.values[criterion.id] ?? 0) === 0 : e.values[criterion.id] === 1)).map(e => e.day)).size
  return { done, target }
}
export function hasFlexibleHistory(criterion: Criterion, through: string) {
  return (criterion.goals ?? []).some(g => g.effectiveOn <= through && g.kind !== "daily")
}
