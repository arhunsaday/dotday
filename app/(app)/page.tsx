import { Suspense } from "react"
import { getOptionalUserId } from "@/lib/data"
import { DayView } from "@/components/day-view"
import { DaySkeleton } from "@/components/skeletons"
import { Welcome } from "@/components/welcome"

async function Home() {
  const userId = await getOptionalUserId()
  if (!userId) return <Welcome />

  return (
    <Suspense fallback={<DaySkeleton />}>
      <DayView />
    </Suspense>
  )
}

export default function TodayPage() {
  return (
    <Suspense fallback={null}>
      <Home />
    </Suspense>
  )
}
