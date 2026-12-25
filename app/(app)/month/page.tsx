import { Suspense } from "react"
import { getContext, getEntries } from "@/lib/data"
import { monthRange, monthReport } from "@/lib/month"
import { MonthView } from "@/components/month-view"
import { PageSkeleton } from "@/components/skeletons"

async function Month({ searchParams }: PageProps<"/month">) {
  const { today, userId } = await getContext()
  const range = monthRange((await searchParams).month, today)
  const entries = await getEntries(userId, range.first, range.last > today ? today : range.last)
  return (
    <MonthView
      today={today}
      range={range}
      report={monthReport(entries, range.month)}
      ratings={Object.fromEntries(entries.map((e) => [e.day, e.rating]))}
    />
  )
}
export default function Page(props: PageProps<"/month">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Month {...props} />
    </Suspense>
  )
}
