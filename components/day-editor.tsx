"use client"

import { useLocale } from "@/components/locale"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { Check, ChevronLeft, ChevronRight, Flame, Loader2, Minus, Plus } from "lucide-react"
import { toast } from "sonner"
import { saveDay } from "@/app/actions"
import { cn } from "@/lib/utils"
import { intlLocale, MOOD_EN } from "@/lib/locale"
import { mergeDayPatch } from "@/lib/day-patch"
import { addDays, formatDay } from "@/lib/day"
import { formatNumber, MOODS, type Criterion, type DayEntry } from "@/lib/criteria"

type Status = "idle" | "saving" | "saved" | "error"
type Patch = Omit<Parameters<typeof saveDay>[0], "day">

type Props = {
  day: string
  today: string
  criteria: Criterion[]
  entry: DayEntry | null
  recentTags: string[]
  lastValues: Record<string, number>
  streak: number
}

export function DayEditor({ day, today, criteria, entry, recentTags, lastValues, streak }: Props) {
  const { t, locale } = useLocale()
  const [rating, setRating] = useState(entry?.rating ?? null)
  const [values, setValues] = useState<Record<string, number>>(entry?.values ?? {})
  const [tags, setTags] = useState<string[]>(entry?.tags ?? [])
  const [note, setNote] = useState(entry?.note ?? "")
  const [status, setStatus] = useState<Status>("idle")
  const pending = useRef(0)
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const queue = useRef(Promise.resolve())
  const failed = useRef<Patch | null>(null)

  function save(patch: Patch) {
    pending.current++
    setStatus("saving")
    queue.current = queue.current.then(async () => {
      const merged = mergeDayPatch(failed.current ?? {}, patch)
      try {
        await saveDay({ day, ...merged })
        failed.current = null
      } catch {
        failed.current = merged
        toast.error(t("Impossible d'enregistrer. Réessaie.", "Could not save. Try again."))
      } finally {
        pending.current--
        if (pending.current === 0 && !noteTimer.current) setStatus(failed.current ? "error" : "saved")
      }
    })
    return queue.current
  }

  function setValue(id: string, value: number | null) {
    setValues((current) => {
      const next = { ...current }
      if (value === null) delete next[id]
      else next[id] = value
      return next
    })
    void save({ values: { [id]: value } })
  }

  function changeNote(text: string) {
    setNote(text)
    setStatus("saving")
    if (noteTimer.current) clearTimeout(noteTimer.current)
    noteTimer.current = setTimeout(() => {
      noteTimer.current = null
      void save({ note: text })
    }, 700)
  }

  function flushNote() {
    if (!noteTimer.current) return
    clearTimeout(noteTimer.current)
    noteTimer.current = null
    void save({ note })
  }

  useEffect(() => () => {
    if (noteTimer.current) clearTimeout(noteTimer.current)
  }, [])

  function toggleTag(tag: string) {
    if (!tags.includes(tag) && tags.length >= 20) {
      toast.error(t("20 tags maximum.", "20 tags maximum."))
      return
    }
    const next = tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag]
    setTags(next)
    void save({ tags: next })
  }

  const isToday = day === today
  const allTags = [...new Set([...tags, ...recentTags])]

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <div role="status" aria-live="polite"><StatusLine status={status} day={day} today={today} retry={() => void save({})} /></div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">{formatDay(day, intlLocale(locale))}</h1>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {streak > 0 && (
            <span
              className="mr-1 flex h-8 items-center gap-1 rounded-full border px-2.5 font-mono text-[13px] font-semibold"
              aria-label={t(`Série de ${streak} jours`, `${streak}-day streak`)}
            >
              <Flame className="size-3.5 text-orange-400" aria-hidden="true" />
              {streak} {t("j", "d")}
            </span>
          )}
          <Link
            href={`/day/${addDays(day, -1)}`}
            aria-label={t("Jour précédent", "Previous day")}
            className="flex size-11 items-center justify-center rounded-lg border hover:bg-secondary"
          >
            <ChevronLeft className="size-4" />
          </Link>
          {isToday ? (
            <span aria-hidden="true" className="flex size-11 items-center justify-center rounded-lg border opacity-30">
              <ChevronRight className="size-4" />
            </span>
          ) : (
            <Link
              href={addDays(day, 1) === today ? "/" : `/day/${addDays(day, 1)}`}
              aria-label={t("Jour suivant", "Next day")}
              className="flex size-11 items-center justify-center rounded-lg border hover:bg-secondary"
            >
              <ChevronRight className="size-4" />
            </Link>
          )}
        </div>
      </header>

      <section className="flex flex-col gap-3.5 rounded-2xl border bg-card p-4">
        <h2 className="text-[15px] font-semibold">{t("Ta journée", "Your day")}</h2>
        <div className="grid grid-cols-5 gap-2.5">
          {MOODS.map((mood) => {
            const selected = rating === mood.value
            return (
              <button
                key={mood.value}
                type="button"
                aria-pressed={selected}
                aria-label={t(`Journée ${mood.label}`, `Day: ${MOOD_EN[mood.value - 1]}`)}
                onClick={() => {
                  const next = selected ? null : mood.value
                  setRating(next)
                  void save({ rating: next })
                }}
                className="group flex flex-col items-center gap-2"
              >
                <span
                  className={cn(
                    "flex h-13 w-full items-center justify-center rounded-xl font-mono text-lg font-semibold transition-all group-active:scale-95",
                    selected ? "ring-2 ring-foreground ring-offset-2 ring-offset-card" : rating !== null && "opacity-45",
                  )}
                  style={{ background: mood.color, color: mood.ink }}
                >
                  {mood.value}
                </span>
                <span className={cn("text-xs font-medium", selected ? "text-foreground" : "text-muted-foreground")}>
                  {t(mood.label, MOOD_EN[mood.value - 1])}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {criteria.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-[13px] font-medium text-muted-foreground">{t("Critères", "Criteria")}</h2>
          <div className="divide-y rounded-2xl border bg-card">
            {criteria.map((criterion) => (
              <div key={criterion.id} className="flex min-h-14 items-center justify-between gap-3 px-3.5 py-2">
                <span className="flex min-w-0 items-center gap-2.5 text-[15px]">
                  <span className="size-2 shrink-0 rounded-full" style={{ background: criterion.color }} />
                  <span className="truncate">{criterion.name}</span>
                  {criterion.inverted && (
                    <span className="shrink-0 rounded-md border px-1.5 text-[11px] text-muted-foreground">{t("inversé", "inverted")}</span>
                  )}
                </span>
                <CriterionControl
                  criterion={criterion}
                  value={values[criterion.id]}
                  fallback={lastValues[criterion.id]}
                  onChange={(value) => setValue(criterion.id, value)}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-[13px] font-medium text-muted-foreground">Tags</h2>
        <div className="flex flex-wrap gap-2">
          {allTags.map((tag) => {
            const on = tags.includes(tag)
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={on}
                onClick={() => toggleTag(tag)}
                className={cn(
                  "h-9 rounded-full border px-3 text-[13px] font-medium transition-colors",
                  on ? "border-foreground bg-foreground text-background" : "text-zinc-300 hover:bg-secondary",
                )}
              >
                #{tag}
              </button>
            )
          })}
          <TagAdder onAdd={(tag) => !tags.includes(tag) && toggleTag(tag)} />
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <label htmlFor="note" className="text-[13px] font-medium text-muted-foreground">
          Note
        </label>
        <input
          id="note"
          value={note}
          maxLength={280}
          onChange={(e) => changeNote(e.target.value)}
          onBlur={flushNote}
          placeholder={t("Une ligne sur ta journée", "A line about your day")}
          className="h-12 rounded-xl border bg-card px-3.5 text-base outline-none placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-ring"
        />
        <p className="text-right font-mono text-xs text-muted-foreground">{note.length}/280</p>
      </section>
    </div>
  )
}

function StatusLine({ status, day, today, retry }: { status: Status; day: string; today: string; retry: () => void }) {
  const { t } = useLocale()
  if (status === "error") return <button type="button" onClick={retry} className="text-sm text-red-400 underline underline-offset-2">{t("Non enregistré · Réessayer", "Not saved · Retry")}</button>
  if (status === "saving")
    return (
      <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        {t("Enregistrement…", "Saving…")}
      </span>
    )
  if (status === "saved")
    return (
      <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
        <Check className="size-3.5 text-emerald-400" aria-hidden="true" />
        {t("Enregistré", "Saved")}
      </span>
    )
  const label = day === today ? t("Aujourd'hui", "Today") : addDays(day, 1) === today ? t("Hier", "Yesterday") : t("Jour passé", "Past day")
  return <span className="text-[13px] text-muted-foreground">{label}</span>
}

function CriterionControl({
  criterion,
  value,
  fallback,
  onChange,
}: {
  criterion: Criterion
  value: number | undefined
  fallback: number | undefined
  onChange: (value: number | null) => void
}) {
  const { t } = useLocale()
  if (criterion.type === "boolean") {
    const on = value === 1
    return (
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={criterion.name}
        onClick={() => onChange(on ? 0 : 1)}
        className={cn("flex h-7 w-12 shrink-0 rounded-full p-0.5 transition-colors", on ? "justify-end" : "justify-start bg-zinc-700")}
        style={on ? { background: criterion.color } : undefined}
      >
        <span className="size-6 rounded-full bg-zinc-50 shadow-sm" />
      </button>
    )
  }

  if (criterion.type === "scale") {
    return (
      <div className="flex shrink-0 gap-1">
        {[1, 2, 3, 4, 5].map((n) => {
          const filled = value !== undefined && n <= value
          return (
            <button
              key={n}
              type="button"
              aria-pressed={value === n}
              aria-label={t(`${criterion.name} ${n} sur 5`, `${criterion.name} ${n} out of 5`)}
              onClick={() => onChange(value === n ? null : n)}
              className={cn(
                "h-11 w-8 rounded-lg font-mono text-[13px] font-semibold transition-colors",
                !filled && "bg-secondary text-muted-foreground",
              )}
              style={filled ? { background: criterion.color, color: "#09090b" } : undefined}
            >
              {n}
            </button>
          )
        })}
      </div>
    )
  }

  return <NumberControl criterion={criterion} value={value} fallback={fallback} onChange={onChange} />
}

function NumberControl({
  criterion,
  value,
  fallback,
  onChange,
}: {
  criterion: Criterion
  value: number | undefined
  fallback: number | undefined
  onChange: (value: number | null) => void
}) {
  const { t, locale } = useLocale()
  const [draft, setDraft] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const round = (n: number) => Math.round(n * 100) / 100
  const step = (direction: 1 | -1) => {
    if (value === undefined && fallback === undefined) return input.current?.focus()
    if (value === undefined) return onChange(fallback!)
    onChange(round(Math.max(0, value + direction * criterion.step)))
  }
  const commit = () => {
    if (draft === null) return
    const parsed = Number(draft.replace(",", "."))
    setDraft(null)
    if (draft.trim() === "") onChange(null)
    else if (Number.isFinite(parsed) && parsed >= 0) onChange(round(parsed))
  }

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <button
        type="button"
        aria-label={t(`Moins de ${criterion.name}`, `Less ${criterion.name}`)}
        onClick={() => step(-1)}
        className="flex size-10 items-center justify-center rounded-lg border border-zinc-700 hover:bg-secondary"
      >
        <Minus className="size-3.5" />
      </button>
      <label className="flex w-16 items-baseline justify-center gap-0.5">
        <span className="sr-only">{criterion.name}</span>
        <input
          ref={input}
          inputMode="decimal"
          value={draft ?? (value === undefined ? "" : formatNumber(value, locale))}
          placeholder={fallback === undefined ? "—" : formatNumber(fallback, locale)}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className="w-10 bg-transparent text-right font-mono text-base font-semibold outline-none placeholder:text-zinc-600"
        />
        {criterion.unit && <span className="text-[13px] text-muted-foreground">{criterion.unit}</span>}
      </label>
      <button
        type="button"
        aria-label={t(`Plus de ${criterion.name}`, `More ${criterion.name}`)}
        onClick={() => step(1)}
        className="flex size-10 items-center justify-center rounded-lg border border-zinc-700 hover:bg-secondary"
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  )
}

function TagAdder({ onAdd }: { onAdd: (tag: string) => void }) {
  const { t } = useLocale()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState("")

  function submit() {
    const tag = text.trim().toLowerCase().replace(/^#/, "").replace(/\s+/g, "-").slice(0, 24)
    if (tag) onAdd(tag)
    setText("")
    setOpen(false)
  }

  if (!open)
    return (
      <button
        type="button"
        aria-label={t("Ajouter un tag", "Add a tag")}
        onClick={() => setOpen(true)}
        className="flex size-9 items-center justify-center rounded-full border border-dashed border-zinc-600 text-muted-foreground hover:bg-secondary"
      >
        <Plus className="size-4" />
      </button>
    )

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <input
        autoFocus
        aria-label={t("Nouveau tag", "New tag")}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={submit}
        placeholder="tag"
        className="h-9 w-28 rounded-full border bg-card px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
    </form>
  )
}
