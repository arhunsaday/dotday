import { Suspense } from "react"
import { YearGrid } from "@/components/year-grid"
import { PageSkeleton } from "@/components/skeletons"
import { getContext, getCriteria, getEntries } from "@/lib/data"

async function YearView({ searchParams }: { searchParams: PageProps<"/year">["searchParams"] }) {
  const { userId, today } = await getContext()
  const currentYear = Number(today.slice(0, 4))
  const requested = Number((await searchParams).year)
  const year = Number.isInteger(requested) && requested >= 2000 && requested <= currentYear ? requested : currentYear
  const [criteria, entries] = await Promise.all([
    getCriteria(userId),
    getEntries(userId, `${year}-01-01`, `${year}-12-31`),
  ])
  return <YearGrid key={year} year={year} today={today} criteria={criteria} entries={entries} />
}

export default function YearPage({ searchParams }: PageProps<"/year">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <YearView searchParams={searchParams} />
    </Suspense>
  )
}
