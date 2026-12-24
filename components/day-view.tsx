import { notFound } from "next/navigation"
import { DayNavigator } from "@/components/day-navigator"
import { getContext, getCriteria, getEntries, getLoggedDays, getRecentTags } from "@/lib/data"
import { addDays, isValidDay } from "@/lib/day"
import { dayWindow } from "@/lib/day-window"

export async function DayView({ day: dayPromise }: { day?: Promise<string> }) {
  const { userId, today } = await getContext()
  const day = dayPromise ? await dayPromise : today
  if (!isValidDay(day) || day > today) notFound()

  const window = dayWindow(day, today)
  const [criteria, recent, recentTags, logged] = await Promise.all([
    getCriteria(userId),
    getEntries(userId, window.from, window.end),
    getRecentTags(userId),
    getLoggedDays(userId, addDays(today, -400)),
  ])
  return <DayNavigator key={`${userId}:${day}`} initialDay={day} today={today} criteria={criteria}
    initialEntries={recent} initialTags={recentTags} initialLoggedDays={[...logged]} />
}
