import { auth } from "@clerk/nextjs/server"
import { and, eq } from "drizzle-orm"
import { db } from "@/lib/db"
import { entries } from "@/lib/db/schema"
import { isValidDay } from "@/lib/day"

export async function GET(_request: Request, { params }: RouteContext<"/api/photos/[day]">) {
  const { userId } = await auth()
  if (!userId) return new Response(null, { status: 401 })
  const { day } = await params
  if (!isValidDay(day)) return new Response(null, { status: 400 })
  const [entry] = await db
    .select({ photos: entries.photos })
    .from(entries)
    .where(and(eq(entries.day, day), eq(entries.userId, userId)))
  return Response.json(entry?.photos ?? [], { headers: { "Cache-Control": "private, no-store" } })
}
