import { Suspense } from "react"
import { Flame } from "lucide-react"
import { PageSkeleton } from "@/components/skeletons"
import { getContext, getCriteria, getEntries } from "@/lib/data"
import { addDays } from "@/lib/day"
import { formatNumber, MOODS, type Criterion } from "@/lib/criteria"
import { averageRating, goodDays, ratingLinks, streak } from "@/lib/stats"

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
    .filter((c) => c.type !== "number")
    .map((c) => ({ criterion: c, ...streak(goodDays(entries, c), today) }))
  const links = ratingLinks(entries, criteria).slice(0, 3)

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-semibold tracking-tight">Tendances</h1>

      <section className="grid grid-cols-2 gap-2.5">
        <StatCard
          label={
            <>
              <Flame className="size-3.5 text-orange-400" aria-hidden="true" />
              Série en cours
            </>
          }
          value={`${logging.current} j`}
        />
        <StatCard label="Meilleure série" value={`${logging.best} j`} />
        <StatCard
          label="Moyenne du mois"
          value={
            <>
              {monthAverage === null ? "—" : formatNumber(monthAverage)}
              {monthAverage !== null && (
                <span className="size-3.5 rounded" style={{ background: MOODS[Math.round(monthAverage) - 1].color }} />
              )}
            </>
          }
        />
        <StatCard
          label={`Jours remplis en ${today.slice(0, 4)}`}
          value={
            <>
              {yearEntries.length}
              <span className="text-[15px] text-muted-foreground">/{dayOfYear}</span>
            </>
          }
        />
      </section>

      {series.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-[13px] font-medium text-muted-foreground">Séries par critère</h2>
          <div className="divide-y rounded-2xl border bg-card px-3.5">
            {series.map(({ criterion, current, best }) => (
              <div key={criterion.id} className="flex h-13 items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2.5 text-[15px]">
                  <span className="size-2 shrink-0 rounded-full" style={{ background: criterion.color }} />
                  <span className="truncate">{goodLabel(criterion)}</span>
                </span>
                <span className="shrink-0 font-mono text-[13px]">
                  {current} j <span className="text-muted-foreground">· record {best} j</span>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-[13px] font-medium text-muted-foreground">Liens repérés</h2>
        {entries.length < MIN_DAYS_FOR_LINKS ? (
          <p className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
            Les liens entre tes critères et ta journée apparaissent après {MIN_DAYS_FOR_LINKS} jours remplis. Encore{" "}
            {MIN_DAYS_FOR_LINKS - entries.length}.
          </p>
        ) : links.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
            Aucun lien net pour l&apos;instant. Continue à remplir tes journées.
          </p>
        ) : (
          links.map((link) => {
            const better = link.diff > 0
            return (
              <div key={link.criterion.id} className="flex flex-col gap-2.5 rounded-2xl border bg-card p-3.5">
                <p className="text-[15px] leading-snug font-medium">
                  {goodLabel(link.criterion)} : ta journée est notée{" "}
                  <span className={better ? "font-mono text-emerald-400" : "font-mono text-rose-400"}>
                    {better ? "+" : "−"}
                    {formatNumber(Math.abs(link.diff))}
                  </span>
                </p>
                <div className="grid grid-cols-[72px_minmax(0,1fr)_32px] items-center gap-x-2 gap-y-1.5 text-xs text-muted-foreground">
                  <Bar label="Oui" value={link.withGood} color={link.criterion.color} />
                  <Bar label="Non" value={link.withoutGood} color="#71717a" />
                </div>
              </div>
            )
          })
        )}
      </section>
    </div>
  )
}

function goodLabel(criterion: Criterion): string {
  if (criterion.type === "scale") return `${criterion.name} ${criterion.inverted ? "≤ 2" : "≥ 4"}`
  return criterion.inverted ? `Sans ${criterion.name.toLowerCase()}` : criterion.name
}

function StatCard({ label, value }: { label: React.ReactNode; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-2xl border bg-card p-3.5">
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">{label}</span>
      <span className="flex items-center gap-2 font-mono text-[28px] font-semibold tracking-tight">{value}</span>
    </div>
  )
}

function Bar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <>
      <span>{label}</span>
      <span className="h-2 rounded bg-secondary">
        <span className="block h-2 rounded" style={{ width: `${(value / 5) * 100}%`, background: color }} />
      </span>
      <span className="text-right font-mono text-foreground">{formatNumber(value)}</span>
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
