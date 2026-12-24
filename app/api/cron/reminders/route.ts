import { and, eq } from "drizzle-orm"
import { db } from "@/lib/db"
import { entries, userSettings } from "@/lib/db/schema"
import { dayInZone } from "@/lib/day"
import { sendPush } from "@/lib/push"
import { isReminderDue } from "@/lib/reminders"

/** Called every 15 minutes by Vercel Cron. */
export async function GET(request: Request) {
  if (!process.env.CRON_SECRET || request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 })
  }
  const now = new Date()
  const users = await db.select().from(userSettings).where(eq(userSettings.reminderEnabled, true))
  let reminded = 0
  for (const settings of users) {
    const today = dayInZone(now, settings.timezone)
    if (!isReminderDue({
      now,
      timezone: settings.timezone,
      reminderTime: settings.reminderTime,
      lastReminderOn: settings.lastReminderOn,
      loggedToday: false,
    })) continue
    const [logged] = await db
      .select({ id: entries.id })
      .from(entries)
      .where(and(eq(entries.userId, settings.userId), eq(entries.day, today)))
      .limit(1)
    if (logged) continue
    await db.update(userSettings).set({ lastReminderOn: today }).where(eq(userSettings.userId, settings.userId))
    await sendPush(settings.userId, { title: "Dotday", body: "Ta journée n'a pas encore sa couleur.", url: "/" })
    reminded++
  }
  return Response.json({ reminded })
}
