"use server"
import { z } from "zod"
import { requireUserId } from "@/lib/data"
import { calendarDate, isValidDay } from "@/lib/day"
import { icons, changeList, type Change } from "@/lib/since"
import { readSince, writeSince } from "@/lib/since-store"

const id = z.uuid()
const day = z.string().refine(isValidDay)
const schema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("save"),
    item: z.object({
      id,
      name: z.string().trim().min(1).max(64),
      group: z.string().trim().max(32),
      icon: z.enum(icons),
      dates: z.array(day).max(40000),
    }),
  }),
  z.object({ kind: z.literal("done"), id, day }),
  z.object({ kind: z.literal("undo"), id, day }),
  z.object({ kind: z.literal("delete"), id }),
  z.object({ kind: z.literal("move"), id, delta: z.union([z.literal(-1), z.literal(1)]) }),
  z.object({ kind: z.literal("sort"), oldest: z.boolean() }),
])

export async function commitSince(expectedOwner: string, revision: number, zone: string, input: Change) {
  const owner = await requireUserId()
  // Reject a pending edit from a tab that belonged to a different session.
  if (owner !== expectedOwner) return false
  const change = schema.parse(input)
  const today = calendarDate(new Date(), z.string().max(100).parse(zone))
  const state = await readSince(owner)
  if (state.revision !== revision) return false
  const next = changeList(state.data, change, today)
  if (next === state.data) return false
  return writeSince(owner, revision, next)
}
