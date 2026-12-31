"use client"

import { YearShare } from "@/components/year-share"
import { useLocale } from "@/components/locale"
import { MOOD_EN, type Translate, type Locale } from "@/lib/locale"
import Link from "next/link"
import { Fragment, useLayoutEffect, useMemo, useRef, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { hasFlexibleHistory } from "@/lib/goals"
import { dayKey, daysInMonth } from "@/lib/day"
import {
  cellColor,
  EMPTY_CELL,
  formatNumber,
  formatCriterionValue,
  isNumeric,
  REST_CELL,
  isGood,
  optionOf,
  MOODS,
  OFF_CELL,
  shade,
  valueOf,
  type Criterion,
  type DayEntry,
  type Lens,
} from "@/lib/criteria"

const MONTHS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"]

type Props = { year: number; today: string; criteria: Criterion[]; entries: DayEntry[] }

export function YearGrid({ year, today, criteria, entries }: Props) {
  const { t, locale } = useLocale()
  const [lens, setLens] = useState<Lens>("day")
  const scroller = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const row = scroller.current
    if (!row) return

    function fadeWidth(distance: number) {
      return Math.min(32, Math.max(0, distance - 1)) + "px"
    }

    const update = () => {
      const remaining = row.scrollWidth - row.clientWidth - row.scrollLeft
      row.style.setProperty("--fade-left", fadeWidth(row.scrollLeft))
      row.style.setProperty("--fade-right", fadeWidth(remaining))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(row)
    if (row.firstElementChild) observer.observe(row.firstElementChild)
    row.addEventListener("scroll", update, { passive: true })
    return () => {
      observer.disconnect()
      row.removeEventListener("scroll", update)
    }
  }, [])

  const byDay = useMemo(() => new Map(entries.map((e) => [e.day, e])), [entries])
  const criterion = criteria.find((c) => c.id === lens)

  const numberRange = useMemo<[number, number] | undefined>(() => {
    if (!criterion || !isNumeric(criterion.type)) return undefined
    const values = entries.flatMap((e) => (e.values[criterion.id] === undefined ? [] : [e.values[criterion.id]]))
    return values.length ? [Math.min(...values), Math.max(...values)] : undefined
  }, [criterion, entries])

  const lenses = [{ id: "day", name: t("Journée", "Day"), color: `conic-gradient(${MOODS.map((m) => m.color).join(", ")})` }, ...criteria.map((c) => ({
    ...c,
    color: c.type === "choice" && c.options?.length ? `conic-gradient(${c.options.map((option) => option.color).join(", ")})` : c.color,
  }))]
  const currentYear = Number(today.slice(0, 4))

  return (
    <div className="flex flex-col gap-3.5">
      <header className="flex items-center justify-between">
        <h1 className="font-mono text-[28px] font-bold tracking-tight">{year}</h1>
        <div className="flex gap-1.5">
          <YearShare year={year} today={today} entries={entries} />
          <Link
            href={`/year?year=${year - 1}`}
            aria-label={t("Année précédente", "Previous year")}
            className="flex size-11 items-center justify-center rounded-lg border hover:bg-secondary"
          >
            <ChevronLeft className="size-4" />
          </Link>
          {year < currentYear ? (
            <Link
              href={`/year?year=${year + 1}`}
              aria-label={t("Année suivante", "Next year")}
              className="flex size-11 items-center justify-center rounded-lg border hover:bg-secondary"
            >
              <ChevronRight className="size-4" />
            </Link>
          ) : (
            <span aria-hidden="true" className="flex size-11 items-center justify-center rounded-lg border opacity-30">
              <ChevronRight className="size-4" />
            </span>
          )}
        </div>
      </header>

      <div
        ref={scroller}
        className="-mx-4 overflow-x-auto scroll-px-4 [scrollbar-width:none]"
        style={{
          maskImage: "linear-gradient(to right, transparent, black var(--fade-left, 0px), black calc(100% - var(--fade-right, 0px)), transparent)",
        }}
      >
        <div role="tablist" aria-label={t("Vue", "View")} className="flex w-max gap-1.5 px-4">
          {lenses.map((l) => {
            const selected = l.id === lens
            return (
              <button
                key={l.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setLens(l.id)}
                className={cn(
                  "flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors",
                  selected ? "border-foreground bg-foreground text-background" : "border-input text-foreground/80",
                )}
              >
                <span className="size-2 rounded-full" style={{ background: l.color }} />
                {l.name}
              </button>
            )
          })}
        </div>
      </div>

      <p className="font-mono text-[13px] text-muted-foreground">{summary(lens, criterion, entries, t, locale, today, year)}</p>

      <div className="flex flex-col gap-1.5 lg:flex-row lg:gap-2">
        <div
          aria-hidden="true"
          className="grid grid-cols-[18px_repeat(12,minmax(0,1fr))] gap-x-[3px] lg:flex lg:flex-col lg:gap-1 lg:text-left lg:text-xs lg:[&>span]:h-6 lg:[&>span]:leading-6 text-center text-[10px] font-semibold text-muted-foreground"
        >
          <span />
          {MONTHS.map((m, i) => (
            <span key={i}>
              <span className="lg:hidden">{m}</span>
              <span className="hidden lg:inline">{new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" }).format(Date.UTC(year, i))}</span>
            </span>
          ))}
        </div>
        <div className="grid grid-cols-[18px_repeat(12,minmax(0,1fr))] gap-[3px] lg:flex-1 lg:grid-flow-col lg:grid-cols-none lg:grid-rows-[repeat(13,1.5rem)] lg:auto-cols-fr lg:gap-1 lg:[&>*]:h-6 lg:[&>*]:text-center lg:[&>*]:text-xs lg:[&>*]:leading-6">
          {Array.from({ length: 31 }, (_, d) => d + 1).map((date) => (
            <Fragment key={date}>{row(date)}</Fragment>
          ))}
        </div>
      </div>

      <Legend lens={lens} criterion={criterion} numberRange={numberRange} />
    </div>
  )

  function row(date: number) {
    return (
      <>
        <span className="font-mono text-[9px] leading-[14px] text-muted-foreground">
          {date === 1 || date % 5 === 0 ? date : ""}
        </span>
        {MONTHS.map((_, month) => {
          if (date > daysInMonth(year, month)) return <span key={month} />
          const day = dayKey(year, month, date)
          const entry = byDay.get(day)
          const isToday = day === today
          const color = cellColor(lens, criteria, entry, numberRange)
          const style = {
            background: color === EMPTY_CELL ? "var(--secondary)" : color,
            boxShadow: isToday ? "0 0 0 1.5px var(--background), 0 0 0 3px var(--foreground)" : entry && color !== EMPTY_CELL ? "inset 0 0 0 1px color-mix(in oklab, var(--foreground) 28%, transparent)" : "inset 0 0 0 1px var(--border)",
          }
          if (day > today) return <span key={month} className="h-3.5 rounded-[3px] opacity-40" style={style} />
          return (
            <Link
              key={month}
              href={isToday ? "/" : `/day/${day}`}
              prefetch={false}
              aria-label={`${day} · ${lens === "day" ? entry?.rating ? t(MOODS[entry.rating - 1].label, MOOD_EN[entry.rating - 1]) : t("Non noté", "Not rated") : criterion ? (valueOf(criterion, entry) === undefined || (criterion.type === "choice" && !formatCriterionValue(criterion, valueOf(criterion, entry)!, locale)) ? t("Vide", "Empty") : formatCriterionValue(criterion, valueOf(criterion, entry)!, locale)) : t("Vide", "Empty")}`}
              className="h-3.5 rounded-[3px] transition-transform hover:scale-125"
              style={style}
            />
          )
        })}
      </>
    )
  }
}

const days = (n: number, t: Translate) => t(`${n} jour${n > 1 ? "s" : ""}`, `${n} day${n !== 1 ? "s" : ""}`)

function summary(lens: Lens, criterion: Criterion | undefined, entries: DayEntry[], t: Translate, locale: Locale, today: string, year: number): string {
  if (!entries.length) return t("Aucun jour rempli cette année", "No days logged this year")
  const percent = (n: number) => `${Math.round((n / entries.length) * 100)} %`
  if (lens === "day") {
    const ratings = entries.flatMap((e) => (e.rating ? [e.rating] : []))
    const avg = ratings.length ? formatNumber(ratings.reduce((a, b) => a + b, 0) / ratings.length, locale) : "—"
    return t(`Moyenne ${avg} · ${days(entries.length, t)} rempli${entries.length > 1 ? "s" : ""}`, `Average ${avg} · ${days(entries.length, t)} logged`)
  }
  if (!criterion) return ""
  const values = entries.flatMap((e) => {
    const v = valueOf(criterion, e)
    return v === undefined ? [] : [v]
  })
  if (criterion.type === "boolean") {
    const good = entries.filter((e) => isGood(criterion, valueOf(criterion, e))).length
    return hasFlexibleHistory(criterion, today < `${year}-12-31` ? today : `${year}-12-31`) ? days(good, t) : `${days(good, t)} · ${percent(good)}`
  }
  if (criterion.type === "choice") {
    const filled = entries.filter((e) => valueOf(criterion, e) !== undefined && optionOf(criterion, valueOf(criterion, e))).length
    return filled ? days(filled, t) : t("Pas encore de valeur", "No values yet")
  }
  if (!values.length) return t("Pas encore de valeur", "No values yet")
  if (criterion.type === "time") return t("Dernière heure : ", "Latest time: ") + formatCriterionValue(criterion, values[values.length-1], locale)
  const avg = formatCriterionValue(criterion, values.reduce((a, b) => a + b, 0) / values.length, locale)
  return `${t("Moyenne", "Average")} ${avg}${criterion.type === "scale" ? " / 5" : criterion.unit ? ` ${criterion.unit}` : ""}`
}

function Legend({
  lens,
  criterion,
  numberRange,
}: {
  lens: Lens
  criterion: Criterion | undefined
  numberRange: [number, number] | undefined
}) {
  const { t, locale } = useLocale()
  let items: { color: string; label: string }[] = []
  if (lens === "day") items = MOODS.map((m) => ({ color: m.color, label: t(m.label, MOOD_EN[m.value - 1]) }))
  else if (criterion?.type === "choice")
    items = (criterion.options ?? []).map((option) => ({ color: option.color, label: option.label }))
  else if (criterion?.type === "boolean")
    items = [
      { color: criterion.color, label: criterion.inverted ? t("Sans", "Without") : t("Oui", "Yes") },
      { color: OFF_CELL, label: criterion.inverted ? t("Avec", "With") : t("Non", "No") },
      ...((criterion.goals??[]).some(g=>g.kind!=="daily") ? [{color:REST_CELL,label:t("Repos / flexible","Rest / flexible")}] : []),
    ]
  else if (criterion?.type === "scale")
    items = [1, 2, 3, 4, 5].map((n) => ({ color: shade(criterion.color, criterion.inverted ? 6 - n : n), label: String(n) }))
  else if (criterion && numberRange)
    items = [1, 3, 5].map((level, i) => ({
      color: shade(criterion.color, level),
      label: formatCriterionValue(criterion, numberRange[0] + ((numberRange[1] - numberRange[0]) * i) / 2, locale),
    }))

  return (
    <div className="flex flex-wrap gap-x-3.5 gap-y-1.5 pt-0.5">
      {[...items, { color: EMPTY_CELL, label: t("Vide", "Empty") }].map((item) => (
        <span key={item.label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="size-3 rounded-[3px] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_28%,transparent)]" style={{ background: item.color === EMPTY_CELL ? "var(--secondary)" : item.color }} />
          {item.label}
        </span>
      ))}
    </div>
  )
}
