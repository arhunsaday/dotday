import { DAY_START_HOUR, dayInZone, minutesInZone } from "./day"

const sinceDayStart = (minutes: number) => (minutes - DAY_START_HOUR * 60 + 1440) % 1440

export function parseTime(time: string): number {
  const [h, m] = time.split(":").map(Number)
  return h * 60 + m
}

/** A reminder is due once its time has passed in the user's day, at most once a day, and only while that day is empty. */
export function isReminderDue(input: {
  now: Date
  timezone: string
  reminderTime: string
  lastReminderOn: string | null
  loggedToday: boolean
}): boolean {
  const today = dayInZone(input.now, input.timezone)
  if (input.loggedToday || input.lastReminderOn === today) return false
  return sinceDayStart(minutesInZone(input.now, input.timezone)) >= sinceDayStart(parseTime(input.reminderTime))
}
