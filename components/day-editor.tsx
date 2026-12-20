"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { Check, ChevronLeft, ChevronRight, Flame, Loader2, Minus, Plus } from "lucide-react"
import { toast } from "sonner"
import { saveDay } from "@/app/actions"
import { cn } from "@/lib/utils"
import { addDays, formatDay } from "@/lib/day"
import { formatNumber, MOODS, type Criterion, type DayEntry } from "@/lib/criteria"

type Status = "idle" | "saving" | "saved"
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
  const [rating, setRating] = useState(entry?.rating ?? null)
  const [values, setValues] = useState<Record<string, number>>(entry?.values ?? {})
  const [tags, setTags] = useState<string[]>(entry?.tags ?? [])
  const [note, setNote] = useState(entry?.note ?? "")
  const [status, setStatus] = useState<Status>("idle")
  const pending = useRef(0)
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  async function save(patch: Patch) {
    pending.current++
    setStatus("saving")
    try {
      await saveDay({ day, ...patch })
    } catch {
      toast.error("Impossible d'enregistrer. Vérifie ta connexion et réessaie.")
    } finally {
      pending.current--
      if (pending.current === 0) setStatus("saved")
    }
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
    if (noteTimer.current) clearTimeout(noteTimer.current)
    noteTimer.current = setTimeout(() => void save({ note: text }), 700)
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
          <StatusLine status={status} day={day} today={today} />
          <h1 className="truncate text-2xl font-semibold tracking-tight">{formatDay(day)}</h1>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {streak > 0 && (
            <span
              className="mr-1 flex h-8 items-center gap-1 rounded-full border px-2.5 font-mono text-[13px] font-semibold"
              aria-label={`Série de ${streak} jours`}
            >
              <Flame className="size-3.5 text-orange-400" aria-hidden="true" />
              {streak} j
            </span>
          )}
          <Link
            href={`/day/${addDays(day, -1)}`}
            aria-label="Jour précédent"
            className="flex size-9 items-center justify-center rounded-lg border hover:bg-secondary"
          >
            <ChevronLeft className="size-4" />
          </Link>
          {isToday ? (
            <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-lg border opacity-30">
              <ChevronRight className="size-4" />
            </span>
          ) : (
            <Link
              href={addDays(day, 1) === today ? "/" : `/day/${addDays(day, 1)}`}
              aria-label="Jour suivant"
              className="flex size-9 items-center justify-center rounded-lg border hover:bg-secondary"
            >
              <ChevronRight className="size-4" />
            </Link>
          )}
        </div>
      </header>

      <section className="flex flex-col gap-3.5 rounded-2xl border bg-card p-4">
        <h2 className="text-[15px] font-semibold">Ta journée</h2>
        <div className="grid grid-cols-5 gap-2.5">
          {MOODS.map((mood) => {
            const selected = rating === mood.value
            return (
              <button
                key={mood.value}
                type="button"
                aria-pressed={selected}
                aria-label={`Journée ${mood.label}`}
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
                  {mood.label}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {criteria.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-[13px] font-medium text-muted-foreground">Critères</h2>
          <div className="divide-y rounded-2xl border bg-card">
            {criteria.map((criterion) => (
              <div key={criterion.id} className="flex min-h-14 items-center justify-between gap-3 px-3.5 py-2">
                <span className="flex min-w-0 items-center gap-2.5 text-[15px]">
                  <span className="size-2 shrink-0 rounded-full" style={{ background: criterion.color }} />
                  <span className="truncate">{criterion.name}</span>
                  {criterion.inverted && (
                    <span className="shrink-0 rounded-md border px-1.5 text-[11px] text-muted-foreground">inversé</span>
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
          placeholder="Une ligne sur ta journée"
          className="h-12 rounded-xl border bg-card px-3.5 text-[15px] outline-none placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-ring"
        />
      </section>
    </div>
  )
}

function StatusLine({ status, day, today }: { status: Status; day: string; today: string }) {
  if (status === "saving")
    return (
      <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        Enregistrement…
      </span>
    )
  if (status === "saved")
    return (
      <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
        <Check className="size-3.5 text-emerald-400" aria-hidden="true" />
        Enregistré
      </span>
    )
  const label = day === today ? "Aujourd'hui" : addDays(day, 1) === today ? "Hier" : "Jour passé"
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
              aria-label={`${criterion.name} ${n} sur 5`}
              onClick={() => onChange(value === n ? null : n)}
              className={cn(
                "size-8 rounded-lg font-mono text-[13px] font-semibold transition-colors",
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
        aria-label={`Moins de ${criterion.name}`}
        onClick={() => step(-1)}
        className="flex size-8 items-center justify-center rounded-lg border border-zinc-700 hover:bg-secondary"
      >
        <Minus className="size-3.5" />
      </button>
      <label className="flex w-16 items-baseline justify-center gap-0.5">
        <span className="sr-only">{criterion.name}</span>
        <input
          ref={input}
          inputMode="decimal"
          value={draft ?? (value === undefined ? "" : formatNumber(value))}
          placeholder={fallback === undefined ? "—" : formatNumber(fallback)}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className="w-10 bg-transparent text-right font-mono text-[15px] font-semibold outline-none placeholder:text-zinc-600"
        />
        {criterion.unit && <span className="text-[13px] text-muted-foreground">{criterion.unit}</span>}
      </label>
      <button
        type="button"
        aria-label={`Plus de ${criterion.name}`}
        onClick={() => step(1)}
        className="flex size-8 items-center justify-center rounded-lg border border-zinc-700 hover:bg-secondary"
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  )
}

function TagAdder({ onAdd }: { onAdd: (tag: string) => void }) {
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
        aria-label="Ajouter un tag"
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
        aria-label="Nouveau tag"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={submit}
        placeholder="tag"
        className="h-9 w-28 rounded-full border bg-card px-3 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
    </form>
  )
}
