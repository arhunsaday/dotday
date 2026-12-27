import { Suspense } from "react"
import { getContext } from "@/lib/data"
import { calendarDate } from "@/lib/day"
import { readSince } from "@/lib/since-store"
import { Since } from "@/components/since"

async function Content() {
  const { userId, settings } = await getContext()
  const initial = await readSince(userId)
  return (
    <Since
      key={userId}
      owner={userId}
      initial={initial}
      initialDay={calendarDate(new Date(), settings.timezone)}
    />
  )
}
export default function Page() {
  return (
    <Suspense fallback={null}>
      <Content />
    </Suspense>
  )
}
