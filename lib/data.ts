import "server-only"
import { cache } from "react"
import { auth } from "@clerk/nextjs/server"
import { and, asc, desc, eq, gte, inArray, isNull, lte } from "drizzle-orm"
import { redirect } from "next/navigation"
import { db } from "./db"
import { criteria, entries, entryValues, userSettings } from "./db/schema"
import { DEFAULT_CRITERIA, type Criterion, type DayEntry } from "./criteria"
import { dayInZone } from "./day"

export async function requireUserId(): Promise<string> {
  const { userId } = await auth()
  if (!userId) redirect("/sign-in")
  return userId
}

export type Settings = typeof userSettings.$inferSelect

/** Creates the settings row and the starter criteria on a user's first visit. */
export async function getSettings(userId: string): Promise<Settings> {
  const [existing] = await db.select().from(userSettings).where(eq(userSettings.userId, userId))
  if (existing) return existing
  const [created] = await db.insert(userSettings).values({ userId }).onConflictDoNothing().returning()
  if (!created) return (await db.select().from(userSettings).where(eq(userSettings.userId, userId)))[0]
  await db.insert(criteria).values(DEFAULT_CRITERIA.map((c, position) => ({ ...c, userId, position })))
  return created
}

export const getContext = cache(async () => {
  const userId = await requireUserId()
  const settings = await getSettings(userId)
  return { userId, settings, today: dayInZone(new Date(), settings.timezone) }
})

export async function getCriteria(userId: string): Promise<Criterion[]> {
  return db
    .select({
      id: criteria.id,
      name: criteria.name,
      type: criteria.type,
      inverted: criteria.inverted,
      color: criteria.color,
      unit: criteria.unit,
      step: criteria.step,
    })
    .from(criteria)
    .where(and(eq(criteria.userId, userId), isNull(criteria.archivedAt)))
    .orderBy(asc(criteria.position), asc(criteria.createdAt))
}

export async function getEntries(userId: string, from: string, to: string): Promise<DayEntry[]> {
  const rows = await db
    .select()
    .from(entries)
    .where(and(eq(entries.userId, userId), gte(entries.day, from), lte(entries.day, to)))
    .orderBy(asc(entries.day))
  if (!rows.length) return []
  const values = await db
    .select()
    .from(entryValues)
    .where(
      inArray(
        entryValues.entryId,
        rows.map((r) => r.id),
      ),
    )
  const byEntry = new Map<string, Record<string, number>>()
  for (const v of values) {
    const map = byEntry.get(v.entryId) ?? {}
    map[v.criterionId] = v.value
    byEntry.set(v.entryId, map)
  }
  return rows.map((r) => ({
    day: r.day,
    rating: r.rating,
    note: r.note,
    tags: r.tags,
    values: byEntry.get(r.id) ?? {},
  }))
}

export async function getLoggedDays(userId: string, from: string): Promise<Set<string>> {
  const rows = await db
    .select({ day: entries.day })
    .from(entries)
    .where(and(eq(entries.userId, userId), gte(entries.day, from)))
  return new Set(rows.map((r) => r.day))
}

export async function getRecentTags(userId: string): Promise<string[]> {
  const rows = await db
    .select({ tags: entries.tags })
    .from(entries)
    .where(eq(entries.userId, userId))
    .orderBy(desc(entries.day))
    .limit(60)
  return [...new Set(rows.flatMap((r) => r.tags))].slice(0, 12)
}
