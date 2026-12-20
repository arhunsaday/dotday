import { Suspense } from "react"
import { DayView } from "@/components/day-view"
import { DaySkeleton } from "@/components/skeletons"

export default function DayPage({ params }: PageProps<"/day/[date]">) {
  return (
    <Suspense fallback={<DaySkeleton />}>
      <DayView day={params.then((p) => p.date)} />
    </Suspense>
  )
}
