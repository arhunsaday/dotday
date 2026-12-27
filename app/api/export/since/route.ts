import { auth } from "@clerk/nextjs/server"
import { readSince } from "@/lib/since-store"

export async function GET() {
  const { userId } = await auth()
  if (!userId) return new Response(null, { status: 401 })
  const { data } = await readSince(userId)
  return Response.json(data, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition": 'attachment; filename="dotday-since.json"',
    },
  })
}
