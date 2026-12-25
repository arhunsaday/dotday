"use client"

import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { useLocale } from "./locale"
import { MOODS } from "@/lib/criteria"
import { formatDay, addDays } from "@/lib/day"
import { dayHref } from "@/lib/day-window"
import { intlLocale, MOOD_EN } from "@/lib/locale"
import type { monthRange, monthReport } from "@/lib/month"

type Props = {
  today: string
  range: ReturnType<typeof monthRange>
  report: ReturnType<typeof monthReport>
  ratings: Record<string, number | null>
}
export function MonthView({ today, range, ratings, report }: Props) {
  const { locale, t } = useLocale()
  const lang = intlLocale(locale)
  const title = new Intl.DateTimeFormat(lang, { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(range.first + "T12:00Z"),
  )
  const button = "grid size-11 place-items-center rounded-xl border hover:bg-secondary"
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:gap-9">
      <header className="flex items-center justify-between lg:col-span-2">
        <h1 className="text-xl font-semibold capitalize sm:text-2xl">{title}</h1>
        <div className="flex items-center gap-1">
          {range.next && (
            <Link href="/month" className="px-2 py-3 text-xs underline">
              {t("Ce mois", "This month")}
            </Link>
          )}
          {range.previous && (
            <Link
              prefetch={false}
              aria-label={t("Mois précédent", "Previous month")}
              href={"/month?month=" + range.previous}
              className={button}
            >
              <ChevronLeft />
            </Link>
          )}
          {range.next ? (
            <Link
              prefetch={false}
              aria-label={t("Mois suivant", "Next month")}
              href={"/month?month=" + range.next}
              className={button}
            >
              <ChevronRight />
            </Link>
          ) : (
            <span aria-hidden className={button + " opacity-30"}>
              <ChevronRight />
            </span>
          )}
        </div>
      </header>
      <section>
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} className="pb-2 text-center text-xs capitalize text-muted-foreground">
              {new Intl.DateTimeFormat(lang, { weekday: "short", timeZone: "UTC" }).format(
                Date.UTC(2024, 0, i + 1),
              )}
            </span>
          ))}
          {Array.from({ length: range.offset }, (_, i) => (
            <span key={"blank" + i} />
          ))}
          {Array.from({ length: range.count }, (_, i) => {
            const day = addDays(range.first, i),
              rating = ratings[day],
              mood = rating ? MOODS[rating - 1] : null
            const cell =
              "grid aspect-square place-items-center rounded-xl border bg-card text-sm font-medium sm:text-base"
            if (day > today)
              return (
                <span key={day} className={cell + " opacity-35"}>
                  {i + 1}
                </span>
              )
            const status = mood
              ? t(mood.label, MOOD_EN[mood.value - 1])
              : rating === null
                ? t("Sans note", "Unrated")
                : t("Vide", "Empty")
            return (
              <Link
                key={day}
                prefetch={false}
                href={dayHref(day, today)}
                aria-label={formatDay(day, lang) + " · " + status}
                aria-current={day === today ? "date" : undefined}
                className={
                  cell +
                  " hover:ring-2 hover:ring-foreground aria-[current=date]:ring-2 aria-[current=date]:ring-foreground aria-[current=date]:ring-offset-1 aria-[current=date]:ring-offset-background"
                }
                style={{ background: mood?.color, color: mood?.ink }}
              >
                <span className={rating === null ? "underline underline-offset-4" : ""}>{i + 1}</span>
              </Link>
            )
          })}
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          {t(
            "Choisis un jour pour ouvrir ton journal. Les jours soulignés ont une entrée sans couleur.",
            "Pick a day to open your journal. Underlined days have an entry without a color.",
          )}
        </p>
      </section>
      <section className="self-start rounded-3xl border bg-card p-5">
        <h2 className="text-lg font-semibold">{t("Bilan du mois", "Monthly recap")}</h2>
        <div className="my-5 grid grid-cols-2 gap-5">
          {[
            [t("Jours remplis", "Days logged"), report.logged + " / " + range.count],
            [
              t("Note moyenne", "Average rating"),
              report.average === null
                ? "—"
                : report.average.toLocaleString(lang, { maximumFractionDigits: 2 }) + " / 5",
            ],
            [t("Jours à 4 ou 5", "Days rated 4 or 5"), report.good],
            [t("Série record", "Longest streak"), report.best + t(" j", " d")],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="text-xl font-semibold tabular-nums">{value}</p>
            </div>
          ))}
        </div>
        {report.rated === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t(
              "Choisis une couleur dans ton journal pour voir la répartition.",
              "Rate a day to see your breakdown.",
            )}
          </p>
        ) : (
          MOODS.map(({ label, color, value }, i) => (
            <div key={value} className="grid grid-cols-[4rem_1fr_2rem] items-center gap-2 py-1 text-sm">
              <span>{t(label, MOOD_EN[i])}</span>
              <div className="h-2 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full"
                  style={{ width: (100 * report.counts[i]) / report.rated + "%", background: color }}
                />
              </div>
              <span className="text-right tabular-nums">{report.counts[i]}</span>
            </div>
          ))
        )}
      </section>
    </div>
  )
}
