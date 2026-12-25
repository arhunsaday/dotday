import { addDays } from "./day"
export function swipeTarget(day: string, today: string, dx: number, dy: number) {
  if (Math.abs(dx) < 64 || Math.abs(dx) < 2 * Math.abs(dy)) return null
  const target = addDays(day, dx < 0 ? 1 : -1)
  return target > today ? null : target
}
