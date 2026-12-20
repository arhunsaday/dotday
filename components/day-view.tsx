import { notFound } from "next/navigation"
import { DayEditor } from "@/components/day-editor"
import { getContext, getCriteria, getEntries, getLoggedDays, getRecentTags } from "@/lib/data"
import { addDays, isValidDay } from "@/lib/day"
import { streak } from "@/lib/stats"

export async function DayView({ day: dayPromise }: { day?: Promise<string> }) {
  const { userId, today } = await getContext()
  const day = dayPromise ? await dayPromise : today
  if (!isValidDay(day) || day > today) notFound()

  const [criteria, recent, recentTags, logged] = await Promise.all([
    getCriteria(userId),
    getEntries(userId, addDays(day, -60), day),
    getRecentTags(userId),
    getLoggedDays(userId, addDays(today, -400)),
  ])
  const entry = recent.find((e) => e.day === day) ?? null

  const lastValues: Record<string, number> = {}
  for (const e of recent.filter((e) => e.day < day).reverse()) {
    for (const [id, value] of Object.entries(e.values)) lastValues[id] ??= value
  }

  return (
    <DayEditor
      key={day}
      day={day}
      today={today}
      criteria={criteria}
      entry={entry}
      recentTags={recentTags}
      lastValues={lastValues}
      streak={streak(logged, today).current}
    />
  )
}
