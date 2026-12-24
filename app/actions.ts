"use server"

import { and, eq, inArray, isNull, sql } from "drizzle-orm"
import { refresh } from "next/cache"
import { z } from "zod"
import { db } from "@/lib/db"
import { criteria, entries, entryValues, pushSubscriptions, userSettings } from "@/lib/db/schema"
import { getContext, requireUserId } from "@/lib/data"
import { isValidDay } from "@/lib/day"
import { PALETTE } from "@/lib/criteria"
import { sendPush } from "@/lib/push"

const daySchema = z.string().refine(isValidDay)

const savePatch = z.object({
  day: daySchema,
  rating: z.number().int().min(1).max(5).nullable().optional(),
  note: z.string().max(280).optional(),
  tags: z.array(z.string().trim().toLowerCase().min(1).max(24)).max(20).optional(),
  values: z.record(z.uuid(), z.number().min(-1e6).max(1e6).nullable()).optional(),
})

export async function saveDay(input: z.input<typeof savePatch>) {
  const patch = savePatch.parse(input)
  const { userId, today } = await getContext()
  if (patch.day > today) throw new Error("Ce jour n'est pas encore arrivé.")

  const fields = {
    ...(patch.rating !== undefined && { rating: patch.rating }),
    ...(patch.note !== undefined && { note: patch.note }),
    ...(patch.tags !== undefined && { tags: [...new Set(patch.tags)] }),
  }
  const [entry] = await db
    .insert(entries)
    .values({ userId, day: patch.day, ...fields })
    .onConflictDoUpdate({
      target: [entries.userId, entries.day],
      set: { ...fields, updatedAt: sql`now()` },
    })
    .returning({ id: entries.id })

  const values = Object.entries(patch.values ?? {})
  if (!values.length) return

  const owned = await db
    .select({ id: criteria.id })
    .from(criteria)
    .where(
      and(
        eq(criteria.userId, userId),
        inArray(
          criteria.id,
          values.map(([id]) => id),
        ),
      ),
    )
  const ownedIds = new Set(owned.map((c) => c.id))
  for (const [criterionId, value] of values) {
    if (!ownedIds.has(criterionId)) continue
    if (value === null) {
      await db
        .delete(entryValues)
        .where(and(eq(entryValues.entryId, entry.id), eq(entryValues.criterionId, criterionId)))
    } else {
      await db
        .insert(entryValues)
        .values({ entryId: entry.id, criterionId, value })
        .onConflictDoUpdate({ target: [entryValues.entryId, entryValues.criterionId], set: { value } })
    }
  }
}

/** Remove one authenticated user's day and its criterion values (FK cascade). */
export async function deleteDay(day: string) {
  const date = daySchema.parse(day)
  const { userId, today } = await getContext()
  if (date > today) throw new Error("Ce jour n'est pas encore arrivé.")
  await db.delete(entries).where(and(eq(entries.userId, userId), eq(entries.day, date)))
}

const criterionFields = z.object({
  name: z.string().trim().min(1).max(40),
  color: z.string().refine((c) => PALETTE.includes(c)),
  inverted: z.boolean(),
  unit: z.string().trim().max(8).nullable(),
  step: z.number().positive().max(1000),
})

export async function createCriterion(input: z.input<typeof criterionFields> & { type: string }) {
  const userId = await requireUserId()
  const fields = criterionFields.parse(input)
  const type = z.enum(["scale", "boolean", "number"]).parse(input.type)
  const [{ max }] = await db
    .select({ max: sql<number>`coalesce(max(${criteria.position}), -1)` })
    .from(criteria)
    .where(eq(criteria.userId, userId))
  await db.insert(criteria).values({ ...fields, type, userId, position: Number(max) + 1 })
  refresh()
}

export async function updateCriterion(id: string, input: z.input<typeof criterionFields>) {
  const userId = await requireUserId()
  const fields = criterionFields.parse(input)
  await db
    .update(criteria)
    .set(fields)
    .where(and(eq(criteria.id, z.uuid().parse(id)), eq(criteria.userId, userId)))
  refresh()
}

export async function archiveCriterion(id: string) {
  const userId = await requireUserId()
  await db
    .update(criteria)
    .set({ archivedAt: sql`now()` })
    .where(and(eq(criteria.id, z.uuid().parse(id)), eq(criteria.userId, userId)))
  refresh()
}

export async function reorderCriteria(ids: string[]) {
  const userId = await requireUserId()
  const parsed = z.array(z.uuid()).max(100).parse(ids)
  for (const [position, id] of parsed.entries()) {
    await db
      .update(criteria)
      .set({ position })
      .where(and(eq(criteria.id, id), eq(criteria.userId, userId), isNull(criteria.archivedAt)))
  }
  refresh()
}

export async function updateReminder(input: { enabled: boolean; time: string }) {
  const { userId } = await getContext()
  const parsed = z
    .object({ enabled: z.boolean(), time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/) })
    .parse(input)
  await db
    .update(userSettings)
    .set({ reminderEnabled: parsed.enabled, reminderTime: parsed.time })
    .where(eq(userSettings.userId, userId))
}

export async function setTimezone(timezone: string) {
  const { userId } = await getContext()
  const valid = Intl.supportedValuesOf("timeZone").includes(timezone)
  if (!valid) return
  await db.update(userSettings).set({ timezone }).where(eq(userSettings.userId, userId))
  refresh()
}

const subscriptionSchema = z.object({
  endpoint: z.url(),
  keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }),
})

export async function savePushSubscription(input: unknown) {
  const userId = await requireUserId()
  const sub = subscriptionSchema.parse(input)
  await db
    .insert(pushSubscriptions)
    .values({ endpoint: sub.endpoint, userId, p256dh: sub.keys.p256dh, auth: sub.keys.auth })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: { userId, p256dh: sub.keys.p256dh, auth: sub.keys.auth },
    })
}

export async function deletePushSubscription(endpoint: string) {
  const userId = await requireUserId()
  await db
    .delete(pushSubscriptions)
    .where(and(eq(pushSubscriptions.endpoint, endpoint), eq(pushSubscriptions.userId, userId)))
}

export async function sendTestNotification() {
  const userId = await requireUserId()
  const sent = await sendPush(userId, { title: "Dotday", body: "Les rappels fonctionnent.", url: "/" })
  return { sent }
}
