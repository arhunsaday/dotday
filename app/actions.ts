"use server"

import { MAX_PHOTOS, isJournalPhoto } from "@/lib/photos"
import { and, eq, inArray, isNull, sql } from "drizzle-orm"
import { refresh } from "next/cache"
import { z } from "zod"
import { db } from "@/lib/db"
import { criteria, entries, entryValues, pushSubscriptions, userSettings } from "@/lib/db/schema"
import { getContext, requireUserId } from "@/lib/data"
import { addDays, isValidDay } from "@/lib/day"
import { nextMonday, type Goal } from "@/lib/goals"
import { MAX_CHOICE_OPTIONS, MAX_OPTION_LABEL, MIN_CHOICE_OPTIONS, PALETTE, type CriterionOption } from "@/lib/criteria"
import { sendPush } from "@/lib/push"

export async function renameTag(source: string, target: string) {
  const userId = await requireUserId()
  const name = z.string().trim().toLowerCase().min(1).max(24)
  const from = name.parse(source)
  const to = name.parse(target)
  if (from === to) return

  // Keep the first occurrence of each tag, including when merging two tags.
  await db.update(entries).set({
    tags: sql`array(
      select label from unnest(array_replace(${entries.tags}, ${from}::text, ${to}::text))
        with ordinality as renamed(label, pos)
      group by label order by min(pos)
    )`,
    updatedAt: sql`now()`,
  }).where(and(eq(entries.userId, userId), sql`${from}::text = any(${entries.tags})`))
  refresh()
}

const daySchema = z.string().refine(isValidDay)

const savePatch = z.object({
  day: daySchema,
  rating: z.number().int().min(1).max(5).nullable().optional(),
  city: z.string().trim().min(1).max(100).regex(/^[^\r\n]+$/).nullable().optional(),
  note: z.string().max(280).optional(),
  photos: z.array(z.string().refine(isJournalPhoto)).max(MAX_PHOTOS).optional(),
  tags: z.array(z.string().trim().toLowerCase().min(1).max(24)).max(20).optional(),
  values: z.record(z.uuid(), z.number().min(-1e6).max(1e6).nullable()).optional(),
})

export async function saveDay(input: z.input<typeof savePatch>) {
  const patch = savePatch.parse(input)
  const { userId, today } = await getContext()
  if (patch.day > today) throw new Error("Ce jour n'est pas encore arrivé.")

  const fields = {
    ...(patch.rating !== undefined && { rating: patch.rating }),
    ...(patch.city !== undefined && { city: patch.city }),
    ...(patch.note !== undefined && { note: patch.note }),
    ...(patch.photos !== undefined && { photos: patch.photos.length ? patch.photos : null }),
    ...(patch.tags !== undefined && { tags: [...new Set(patch.tags)] }),
  }
  // Copy on INSERT only. Edits to another field never overwrite an existing
  // location, including an explicit clear or a change from another device.
  const inheritedCity = sql<string | null>`(
    select ${entries.city} from ${entries}
    where ${entries.userId} = ${userId} and ${entries.day} = ${addDays(patch.day, -1)}
  )`
  const [entry] = await db
    .insert(entries)
    .values({ userId, day: patch.day, city: inheritedCity, ...fields })
    .onConflictDoUpdate({
      target: [entries.userId, entries.day],
      set: { ...fields, updatedAt: sql`now()` },
    })
    .returning({ id: entries.id, city: entries.city })

  const values = Object.entries(patch.values ?? {})
  if (!values.length) return entry.city

  const owned = await db
    .select({ id: criteria.id, type: criteria.type, options: criteria.options })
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
  const ownedById = new Map(owned.map((c) => [c.id, c]))
  for (const [criterionId, value] of values) {
    const criterion = ownedById.get(criterionId)
    if (!criterion) continue
    const type = criterion.type
    if (value !== null && ((type === "time" && (!Number.isInteger(value) || value < 0 || value > 1439)) || (type === "duration" && (!Number.isInteger(value) || value < 0 || value > 1440)))) continue
    if (value !== null && type === "choice" && (!Number.isInteger(value) || !criterion.options.some((option) => option.id === value))) continue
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
  return entry.city
}

/** Remove one authenticated user's day and its criterion values (FK cascade). */
export async function deleteDay(day: string) {
  const date = daySchema.parse(day)
  const { userId, today } = await getContext()
  if (date > today) throw new Error("Ce jour n'est pas encore arrivé.")
  await db.delete(entries).where(and(eq(entries.userId, userId), eq(entries.day, date)))
}

const goalSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("daily") }),
  z.object({ kind: z.literal("weekdays"), days: z.array(z.number().int().min(0).max(6)).min(1).max(7).transform(days => [...new Set(days)].sort()) }),
  z.object({ kind: z.literal("weekly"), count: z.number().int().min(1).max(7) }),
])

const optionSchema = z.object({
  id: z.number().int().positive().max(1000),
  label: z.string().trim().min(1).max(MAX_OPTION_LABEL),
  color: z.string().refine((c) => PALETTE.includes(c)),
})

const optionsSchema = z.array(optionSchema).min(MIN_CHOICE_OPTIONS).max(MAX_CHOICE_OPTIONS).superRefine((options, ctx) => {
  const ids = new Set<number>()
  for (const option of options) {
    if (ids.has(option.id)) ctx.addIssue({ code: "custom", message: "Duplicate option" })
    ids.add(option.id)
  }
})

const criterionFields = z.object({
  name: z.string().trim().min(1).max(40),
  color: z.string().refine((c) => PALETTE.includes(c)),
  inverted: z.boolean(),
  unit: z.string().trim().max(8).nullable(),
  step: z.number().positive().max(1000),
  goal: goalSchema.optional(),
  options: optionsSchema.optional(),
})

function choiceOptions(type: string, options: CriterionOption[] | undefined): CriterionOption[] {
  if (type !== "choice") return []
  return optionsSchema.parse(options)
}

function goalVersion(goal: Goal, today: string) { return { ...goal, effectiveOn: nextMonday(today) } }

export async function createCriterion(input: z.input<typeof criterionFields> & { type: string }) {
  const { userId, today } = await getContext()
  const { goal, options, ...fields } = criterionFields.parse(input)
  const type = z.enum(["scale", "boolean", "number", "duration", "time", "choice"]).parse(input.type)
  const [{ max }] = await db
    .select({ max: sql<number>`coalesce(max(${criteria.position}), -1)` })
    .from(criteria)
    .where(eq(criteria.userId, userId))
  const choice = choiceOptions(type, options)
  await db.insert(criteria).values({
    ...fields,
    color: type === "choice" ? choice[0].color : fields.color,
    type,
    userId,
    position: Number(max) + 1,
    goals: type === "boolean" && goal && goal.kind !== "daily" ? [goalVersion(goal, today)] : [],
    options: choice,
  })
  refresh()
}

export async function updateCriterion(id: string, input: z.input<typeof criterionFields>) {
  const { userId, today } = await getContext()
  const { goal, options, ...fields } = criterionFields.parse(input)
  const idValue = z.uuid().parse(id)
  const [existing] = await db
    .select({ type: criteria.type })
    .from(criteria)
    .where(and(eq(criteria.id, idValue), eq(criteria.userId, userId), isNull(criteria.archivedAt)))
  if (!existing) return
  const choice = existing.type === "choice" ? choiceOptions("choice", options) : undefined
  const next = {
    ...fields,
    ...(choice && { color: choice[0].color, options: choice }),
  }
  if (goal) {
    // Replace only the upcoming version; all prior versions stay immutable.
    const version = goalVersion(goal, today)
    const serialized = JSON.stringify([version])
    await db.update(criteria).set({ ...next, goals: sql`coalesce((select jsonb_agg(g) from jsonb_array_elements(${criteria.goals}) g where g->>'effectiveOn' < ${version.effectiveOn}), '[]'::jsonb) || ${serialized}::jsonb` })
      .where(and(eq(criteria.id, idValue), eq(criteria.userId, userId), eq(criteria.type, "boolean"), isNull(criteria.archivedAt)))
  } else {
    await db.update(criteria).set(next).where(and(eq(criteria.id, idValue), eq(criteria.userId, userId), isNull(criteria.archivedAt)))
  }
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
