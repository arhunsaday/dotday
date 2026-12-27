import "server-only"
import { and, eq } from "drizzle-orm"
import { db } from "./db"
import { sinceLists } from "./db/schema"
import type { List } from "./since"

export async function readSince(owner: string) {
  const [record] = await db
    .select({ data: sinceLists.data, revision: sinceLists.revision })
    .from(sinceLists)
    .where(eq(sinceLists.userId, owner))
  return record ?? { data: { items: [], oldest: false }, revision: 0 }
}

export async function writeSince(owner: string, revision: number, data: List) {
  const fields = { revision: revision + 1, data }
  const returning = { revision: sinceLists.revision }
  const rows =
    revision === 0
      ? await db
          .insert(sinceLists)
          .values({ userId: owner, ...fields })
          .onConflictDoNothing()
          .returning(returning)
      : await db
          .update(sinceLists)
          .set(fields)
          .where(and(eq(sinceLists.userId, owner), eq(sinceLists.revision, revision)))
          .returning(returning)
  return rows.length === 1
}
