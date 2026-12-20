import { Suspense } from "react"
import { DayView } from "@/components/day-view"
import { DaySkeleton } from "@/components/skeletons"

export default function TodayPage() {
  return (
    <Suspense fallback={<DaySkeleton />}>
      <DayView />
    </Suspense>
  )
}
