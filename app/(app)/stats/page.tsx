import { T, LocalNumber } from "@/components/locale"
import { Suspense } from "react"
import { Flame } from "lucide-react"
import { PageSkeleton } from "@/components/skeletons"
import { getContext, getCriteria, getEntries } from "@/lib/data"
import { addDays } from "@/lib/day"
import { goalAt, goalProgress } from "@/lib/goals"
import { MOODS, isNumeric, type Criterion } from "@/lib/criteria"
import { averageRating, goodDays, ratingLinks, streak, weekdayRatings } from "@/lib/stats"

const MIN_DAYS_FOR_LINKS = 14

async function StatsView() {
  const { userId, today } = await getContext()
  const [criteria, entries] = await Promise.all([getCriteria(userId), getEntries(userId, addDays(today, -365), today)])

  const logging = streak(new Set(entries.map((e) => e.day)), today)
  const month = entries.filter((e) => e.day.slice(0, 7) === today.slice(0, 7))
  const monthAverage = averageRating(month)
  const yearEntries = entries.filter((e) => e.day.slice(0, 4) === today.slice(0, 4))
  const dayOfYear = Math.round((Date.parse(today) - Date.parse(`${today.slice(0, 4)}-01-01`)) / 86_400_000) + 1
  const series = criteria
    .filter((c) => !isNumeric(c.type) && c.type !== "choice" && goalAt(c,today).kind==="daily")
    .map((c) => {const version=(c.goals??[]).filter(g=>g.effectiveOn<=today).sort((a,b)=>b.effectiveOn.localeCompare(a.effectiveOn))[0]; return {criterion:c,...streak(goodDays(version ? entries.filter(e=>e.day>=version.effectiveOn) : entries,c),today)}})
  const goals=criteria.flatMap(c=>{const progress=goalProgress(c,entries,today);return progress?[{criterion:c,...progress}]:[]})
  const links = ratingLinks(entries, criteria).slice(0, 3)
  const weekdays = weekdayRatings(entries, today)

  return (
    <div className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
      <h1 className="lg:col-span-2 text-2xl font-semibold tracking-tight"><T fr="Tendances" en="Trends" /></h1>

      <section className="grid grid-cols-2 gap-2.5 lg:col-span-2 lg:grid-cols-4 lg:gap-5">
        <StatCard
          label={
            <>
              <Flame className="size-3.5 text-orange-400" aria-hidden="true" />
              <T fr="Série en cours" en="Current streak" />
            </>
          }
          value={<>{logging.current} <T fr="j" en="d" /></>}
        />
        <StatCard label={<T fr="Meilleure série" en="Best streak" />} value={<>{logging.best} <T fr="j" en="d" /></>} />
        <StatCard
          label={<T fr="Moyenne du mois" en="Monthly average" />}
          value={
            <>
              {monthAverage === null ? "—" : <LocalNumber value={monthAverage} />}
              {monthAverage !== null && (
                <span className="size-3.5 rounded" style={{ background: MOODS[Math.round(monthAverage) - 1].color }} />
              )}
            </>
          }
        />
        <StatCard
          label={<T fr={`Jours remplis en ${today.slice(0, 4)}`} en={`Days logged in ${today.slice(0, 4)}`} />}
          value={
            <>
              {yearEntries.length}
              <span className="text-[15px] text-muted-foreground">/{dayOfYear}</span>
            </>
          }
        />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-[13px] font-medium text-muted-foreground"><T fr="Au fil de la semaine" en="Across the week" /></h2>
        <div className="rounded-2xl border bg-card p-4">
          <p className="mb-4 text-xs text-muted-foreground"><T fr="Moyenne des jours notés sur les 90 derniers jours." en="Average of rated days in the last 90 days." /></p>
          <div className="grid grid-cols-7 gap-1.5">
            {weekdays.map(({ weekday, count, average }) => {
              const labelsFr = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"]
              const labelsEn = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
              return <div key={weekday} className="flex min-w-0 flex-col items-center gap-1.5">
                <span className="font-mono text-xs font-medium">{average === null ? "—" : <LocalNumber value={average} />}</span>
                <div className="flex h-24 w-full max-w-9 items-end overflow-hidden rounded-md bg-secondary/60" aria-hidden="true">
                  {average !== null && <span className="w-full rounded-md" style={{ height: `${average / 5 * 100}%`, backgroundColor: MOODS[Math.round(average) - 1].color }} />}
                </div>
                <span className="text-[10px] font-medium text-muted-foreground"><T fr={labelsFr[weekday]} en={labelsEn[weekday]} /></span>
                <span className="text-[10px] text-muted-foreground"><T fr={`${count} j`} en={`${count} d`} /></span>
              </div>
            })}
          </div>
          {weekdays.every(d => d.count === 0) && <p className="mt-3 text-xs text-muted-foreground"><T fr="Note tes journées pour voir apparaître tes tendances." en="Rate your days to reveal your trends." /></p>}
        </div>
      </section>

      {goals.length>0&&<section className="flex flex-col gap-2">
        <h2 className="text-[13px] font-medium text-muted-foreground"><T fr="Objectifs de la semaine" en="Weekly goals"/></h2>
        <div className="divide-y rounded-2xl border bg-card px-3.5">{goals.map(({criterion,done,target})=><div key={criterion.id} className="flex flex-col gap-2 py-3">
          <div className="flex items-center justify-between gap-2 text-sm"><span>{criterion.name}</span><span className="font-mono">{done}/{target}</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full" style={{width:Math.min(100,done/target*100)+"%",background:criterion.color}}/></div>
        </div>)}</div>
      </section>}
      {series.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-[13px] font-medium text-muted-foreground"><T fr="Séries par critère" en="Criterion streaks" /></h2>
          <div className="divide-y rounded-2xl border bg-card px-3.5">
            {series.map(({ criterion, current, best }) => (
              <div key={criterion.id} className="flex h-13 items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2.5 text-[15px]">
                  <span className="size-2 shrink-0 rounded-full" style={{ background: criterion.color }} />
                  <span className="truncate">{goodLabel(criterion)}</span>
                </span>
                <span className="shrink-0 font-mono text-[13px]">
                  {current} <T fr="j" en="d" /> <span className="text-muted-foreground">· <T fr="record" en="best" /> {best} <T fr="j" en="d" /></span>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-[13px] font-medium text-muted-foreground"><T fr="Liens repérés" en="Patterns" /></h2>
        {entries.length < MIN_DAYS_FOR_LINKS ? (
          <p className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
            <T fr={`Les liens apparaissent après ${MIN_DAYS_FOR_LINKS} jours remplis. Encore ${MIN_DAYS_FOR_LINKS - entries.length}.`} en={`Patterns appear after ${MIN_DAYS_FOR_LINKS} logged days. ${MIN_DAYS_FOR_LINKS - entries.length} to go.`} />
          </p>
        ) : links.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
            <T fr="Aucun lien net pour l&apos;instant. Continue à remplir tes journées." en="No clear pattern yet. Keep logging your days." />
          </p>
        ) : (
          links.map((link) => {
            const better = link.diff > 0
            return (
              <div key={link.criterion.id} className="flex flex-col gap-2.5 rounded-2xl border bg-card p-3.5">
                <p className="text-[15px] leading-snug font-medium">
                  {goodLabel(link.criterion)} : <T fr="ta journée est notée" en="your day is rated" />{" "}
                  <span className={better ? "font-mono text-emerald-400" : "font-mono text-rose-400"}>
                    {better ? "+" : "−"}
                    <LocalNumber value={Math.abs(link.diff)} />
                  </span>
                </p>
                <div className="grid grid-cols-[72px_minmax(0,1fr)_32px] items-center gap-x-2 gap-y-1.5 text-xs text-muted-foreground">
                  <Bar label={<T fr={`Positif (${link.withCount})`} en={`Positive (${link.withCount})`} />} value={link.withGood} color={link.criterion.color} />
                  <Bar label={<T fr={`Sinon (${link.withoutCount})`} en={`Other (${link.withoutCount})`} />} value={link.withoutGood} color="#71717a" />
                </div>
                <p className="text-[11px] text-muted-foreground"><T fr="Une association observée, pas nécessairement une cause." en="An observed association, not necessarily a cause." /></p>
              </div>
            )
          })
        )}
      </section>
    </div>
  )
}

function goodLabel(criterion: Criterion): React.ReactNode {
  if (criterion.type === "scale") return `${criterion.name} ${criterion.inverted ? "≤ 2" : "≥ 4"}`
  return criterion.inverted ? <T fr={`Sans ${criterion.name.toLowerCase()}`} en={`Without ${criterion.name.toLowerCase()}`} /> : criterion.name
}

function StatCard({ label, value }: { label: React.ReactNode; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-2xl border bg-card p-3.5">
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">{label}</span>
      <span className="flex items-center gap-2 font-mono text-[28px] font-semibold tracking-tight">{value}</span>
    </div>
  )
}

function Bar({ label, value, color }: { label: React.ReactNode; value: number; color: string }) {
  return (
    <>
      <span>{label}</span>
      <span className="h-2 rounded bg-secondary">
        <span className="block h-2 rounded" style={{ width: `${(value / 5) * 100}%`, background: color }} />
      </span>
      <span className="text-right font-mono text-foreground"><LocalNumber value={value} /></span>
    </>
  )
}

export default function StatsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <StatsView />
    </Suspense>
  )
}
