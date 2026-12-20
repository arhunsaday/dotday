import "server-only"
import { eq } from "drizzle-orm"
import { sendNotification, setVapidDetails } from "web-push"
import { db } from "./db"
import { pushSubscriptions } from "./db/schema"

export type PushMessage = { title: string; body: string; url: string }

/** Sends to every device of a user and forgets the ones the push service no longer knows. */
export async function sendPush(userId: string, message: PushMessage): Promise<number> {
  setVapidDetails("https://dotday.arhun.fr", process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!)
  const subs = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId))
  let sent = 0
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify(message),
          { TTL: 60 * 60 * 6 },
        )
        sent++
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode
        if (status === 404 || status === 410) {
          await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, sub.endpoint))
        } else {
          console.error("push failed", status)
        }
      }
    }),
  )
  return sent
}
