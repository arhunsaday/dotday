import { Suspense } from "react"
import { auth } from "@clerk/nextjs/server"
import { DayView } from "@/components/day-view"
import { DaySkeleton } from "@/components/skeletons"
import JournalShell from "@/components/journal-shell"
import { Welcome } from "@/components/welcome"

async function Home() {
  const { userId } = await auth()
  if (!userId) return <Welcome />

  return (
    <JournalShell>
      <Suspense fallback={<DaySkeleton />}>
        <DayView />
      </Suspense>
    </JournalShell>
  )
}

export default function TodayPage() {
  return (
    <Suspense fallback={null}>
      <Home />
    </Suspense>
  )
}
