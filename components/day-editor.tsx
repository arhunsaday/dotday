"use client"

import { CityPicker } from "./city-picker"
import { DayPhotos } from "./day-photos"
import { swipeTarget } from "@/lib/swipe"
import { useLocale } from "@/components/locale"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, Flame, Minus, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { renamedTags, tagName } from "@/lib/tags"
import { deleteDay, renameTag, saveDay } from "@/app/actions"
import { cn } from "@/lib/utils"
import { intlLocale, MOOD_EN } from "@/lib/locale"
import { cityForDay, weekForDay, dayHref } from "@/lib/day-window"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { mergeDayPatch, type DayPatch } from "@/lib/day-patch"
import { addDays, formatDay } from "@/lib/day"
import { BEFORE_REFRESH, type RefreshGuard } from "@/lib/pwa-refresh"
import { goalAt, goalProgress, isRestDay } from "@/lib/goals"
import { formatNumber, MOODS, type Criterion, type DayEntry } from "@/lib/criteria"

type Status = "idle" | "error"
type Patch = Omit<Parameters<typeof saveDay>[0], "day">

type Props = {
  day: string
  today: string
  criteria: Criterion[]
  entry: DayEntry | null
  recentTags: string[]
  lastValues: Record<string, number>
  streak: number
  onDayNavigate?: (day: string) => void
  weekEntries?: readonly DayEntry[]
  onSaved?: (patch: DayPatch) => void
  onTagRenamed: (from: string, to: string) => void
  onDeleted?: () => void
}

export function DayEditor({ day, today, criteria, entry, recentTags, lastValues, streak, onDayNavigate, weekEntries = [], onSaved, onDeleted, onTagRenamed }: Props) {
  const { t, locale } = useLocale()
  const [rating, setRating] = useState(entry?.rating ?? null)
  const [values, setValues] = useState<Record<string, number>>(entry?.values ?? {})
  const [source, setSource] = useState("")
  const [newName, setNewName] = useState("")
  const [renaming, setRenaming] = useState(false)
  const target = tagName(newName)
  const [tags, setTags] = useState<string[]>(entry?.tags ?? [])
  const [cityEdit, setCityEdit] = useState<string | null | undefined>(undefined)
  const city = cityEdit === undefined ? cityForDay(weekEntries, day) : cityEdit
  const [note, setNote] = useState(entry?.note ?? "")
  const [status, setStatus] = useState<Status>("idle")
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const photoBusy = useRef(false)
  const [photoReset, setPhotoReset] = useState(0)
  const [pulse, setPulse] = useState(false)
  const touch = useRef<{x:number; y:number} | null>(null)
  const pending = useRef(0)
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const queue = useRef(Promise.resolve())
  const failed = useRef<Patch | null>(null)

  function save(patch: Patch) {
    pending.current++
    setStatus("idle")
    queue.current = queue.current.then(async () => {
      const merged = mergeDayPatch(failed.current ?? {}, patch)
      try {
        const savedCity = await saveDay({ day, ...merged })
        failed.current = null
        onSaved?.({ ...merged, city: savedCity })
        if (pending.current === 1) setCityEdit(undefined)
      } catch {
        failed.current = merged
        toast.error(t("Impossible d'enregistrer. Réessaie.", "Could not save. Try again."))
      } finally {
        pending.current--
        if (pending.current === 0 && !noteTimer.current) setStatus(failed.current ? "error" : "idle")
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

  useEffect(()=>{
    const guard=(ev:Event)=>{
      const event=ev as CustomEvent<RefreshGuard>
      event.detail.waits.push((async()=>{
        // Moving focus away from the editor flushes its pending note.
        if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
        if(noteTimer.current) return false
        while(true){const current=queue.current;await current;if(current===queue.current)break}
        return !photoBusy.current && !failed.current && !noteTimer.current
      })())
    }
    window.addEventListener(BEFORE_REFRESH,guard)
    return ()=>window.removeEventListener(BEFORE_REFRESH,guard)
  },[])
  const navigating = useRef(false)
  async function navigateDay(target: string) {
    if (photoBusy.current || !onDayNavigate || navigating.current || deleting) return
    navigating.current = true
    try {
      flushNote()
      // A repeated user edit while a save is in flight may enqueue another patch.
      // Wait until the current queue is stable before changing the editor's key.
      while (true) {
        const current = queue.current
        await current
        if (noteTimer.current) flushNote()
        if (current === queue.current) break
      }
      if (failed.current) {
        toast.error(t("Enregistre d’abord tes changements avant de changer de jour.", "Save your changes before changing days."))
        return
      }
      onDayNavigate(target)
    } finally { navigating.current = false }
  }

  async function removeEntry() {
    if (photoBusy.current || deleting || navigating.current) return
    setDeleting(true)
    const hadPendingNote = noteTimer.current !== null
    try {
      // The confirmed delete supersedes the pending note. Earlier writes must
      // complete first so none can recreate an entry after it was deleted.
      if (noteTimer.current) {
        clearTimeout(noteTimer.current)
        noteTimer.current = null
      }
      await queue.current
      await deleteDay(day)
      failed.current = null
      setPhotoReset(n => n + 1)
      setRating(null)
      setValues({})
      setTags([])
      setNote("")
      setCityEdit(undefined)
      setStatus("idle")
      onDeleted?.()
      setDeleteOpen(false)
      toast.success(t("Journée supprimée.", "Day deleted."))
    } catch {
      if (hadPendingNote) void save({ note })
      toast.error(t("Impossible de supprimer la journée. Réessaie.", "Could not delete the day. Try again."))
    } finally { setDeleting(false) }
  }

  async function submitRename() {
    if (!source || !target || source === target || renaming) return
    setRenaming(true)
    try {
      flushNote()
      await queue.current
      if (failed.current) return
      await renameTag(source, target)
      setTags(previous => renamedTags(previous, source, target))
      onTagRenamed(source, target)
      setSource("")
      toast.success(t("Tag renommé", "Tag renamed"))
    } catch {
      toast.error(t("Impossible de renommer le tag.", "Could not rename tag."))
    } finally {
      setRenaming(false)
    }
  }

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
  const hasEntry = entry !== null || rating !== null || note !== "" || tags.length > 0 || Object.keys(values).length > 0

  const goalEntries = [...weekEntries.filter(e=>e.day!==day), ...(hasEntry ? [{day,rating,note,tags,values}] : [])]

  return (
    <div
      onTouchStart={event => {
        touch.current = null
        const point = event.touches[0]
        if (event.touches.length !== 1 || point.clientX < 24 || point.clientX > window.innerWidth - 24 ||
          (event.target as Element).closest("input,textarea,select,[role=dialog],[role=slider]")) return
        touch.current = { x: point.clientX, y: point.clientY }
      }}
      onTouchCancel={() => { touch.current = null }}
      onTouchEnd={event => {
        const start = touch.current
        touch.current = null
        if (!start || event.touches.length || deleteOpen) return
        const point = event.changedTouches[0]
        const target = swipeTarget(day, today, point.clientX - start.x, point.clientY - start.y)
        if (target) void navigateDay(target)
      }}
      className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-8">
      <header className="lg:col-span-2 flex flex-wrap items-end justify-between gap-x-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <div role="status" aria-live="polite"><StatusLine status={status} day={day} today={today} retry={() => void save({})} /></div>
            {!isToday && <Link href="/" prefetch={false} onNavigate={onDayNavigate ? e => { e.preventDefault(); void navigateDay(today) } : undefined} className="rounded-full border px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground">{t("Aujourd’hui", "Today")}</Link>}
          </div>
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
            prefetch={false}
            onNavigate={onDayNavigate ? e => { e.preventDefault(); void navigateDay(addDays(day, -1)) } : undefined}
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
              prefetch={false}
              onNavigate={onDayNavigate ? e => { e.preventDefault(); void navigateDay(addDays(day, 1)) } : undefined}
              aria-label={t("Jour suivant", "Next day")}
              className="flex size-11 items-center justify-center rounded-lg border hover:bg-secondary"
            >
              <ChevronRight className="size-4" />
            </Link>
          )}
        </div>
        <CityPicker
          city={city}
          inherited={!entry && cityEdit === undefined && Boolean(city)}
          entries={weekEntries}
          day={day}
          onSave={value => {
            setCityEdit(value)
            void save({ city: value })
          }}
        />
      </header>

      <div className="grid grid-cols-7 gap-1 lg:col-span-2 lg:gap-3" aria-label={t("Semaine", "Week")}>
        {weekForDay(day).map(date => {
          const selected = date === day
          const mood = MOODS.find(m => m.value === (selected ? rating : weekEntries.find(e => e.day === date)?.rating))
          const weekday = new Intl.DateTimeFormat(intlLocale(locale), { weekday: "short", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`))
          const content = <><span className="truncate text-[10px] capitalize">{weekday.replace(/\.$/, "")}</span><span className="font-mono text-sm font-semibold">{Number(date.slice(-2))}</span><span className={cn("size-2 rounded-full",selected && pulse && mood && "day-fill")} onAnimationEnd={() => { if (selected) setPulse(false) }} aria-hidden="true" style={{ backgroundColor: mood?.color ?? "var(--border)" }} /></>
          const classes = cn("flex min-h-[58px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border border-transparent text-muted-foreground", selected ? "border-foreground/20 bg-secondary text-foreground" : "hover:bg-secondary/60")
          const label = `${formatDay(date, intlLocale(locale))} · ${mood ? t(mood.label, MOOD_EN[mood.value - 1]) : t("Non noté", "Not rated")}`
          if (date > today) return <span key={date} className={cn(classes, "opacity-35")} aria-hidden="true">{content}</span>
          return <Link key={date} href={dayHref(date, today)} prefetch={false}
            aria-label={label} aria-current={selected ? "date" : undefined} onNavigate={onDayNavigate ? e => { e.preventDefault(); if (!selected) void navigateDay(date) } : undefined}
            className={classes}>{content}</Link>
        })}
      </div>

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
                  setPulse(next !== null && rating === null)
                  if (next !== null) navigator.vibrate?.(12)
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
        <section className="flex min-w-0 flex-col gap-2 lg:col-start-2 lg:row-start-3 lg:row-span-4">
          <h2 className="text-[13px] font-medium text-muted-foreground">{t("Critères", "Criteria")}</h2>
          <div className="divide-y rounded-2xl border bg-card">
            {criteria.map((criterion) => {
              const progress=goalProgress(criterion,goalEntries,day)
              const rest=isRestDay(criterion,day)
              const goal=goalAt(criterion,day)
              const choice = criterion.type === "choice"
              return <div key={criterion.id} className={cn("flex gap-3 px-3.5 py-2", choice ? "min-h-14 flex-col py-3" : "min-h-14 items-center justify-between")}>
                <div className="flex min-w-0 flex-col gap-1">
                <span className="flex min-w-0 items-center gap-2.5 text-[15px]">
                  <span className="size-2 shrink-0 rounded-full" style={{ background: choice && criterion.options?.length ? `conic-gradient(${criterion.options.map((option) => option.color).join(", ")})` : criterion.color }} />
                  <span className="truncate">{criterion.name}</span>
                  {criterion.inverted && (
                    <span className="shrink-0 rounded-md border px-1.5 text-[11px] text-muted-foreground">{t("inversé", "inverted")}</span>
                  )}
                </span>
                {progress && <span className="pl-4 text-xs text-muted-foreground">{rest ? t("Repos · ","Rest · ") : ""}{goal.kind==="weekly" ? t("Semaine · ","Week · ") : ""}{progress.done}/{progress.target} {t("jours","days")}</span>}
                </div>
                <CriterionControl
                  criterion={criterion}
                  value={values[criterion.id]}
                  fallback={lastValues[criterion.id]}
                  onChange={(value) => setValue(criterion.id, value)}
                />
              </div>
            })}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-2 lg:col-start-1">
        <label htmlFor="note" className="text-[13px] font-medium text-muted-foreground">
          Note
        </label>
        <textarea
          id="note"
          rows={3}
          value={note}
          maxLength={280}
          onChange={(e) => changeNote(e.target.value)}
          onBlur={flushNote}
          placeholder={t("Une note sur ta journée", "A note about your day")}
          className="min-h-24 lg:min-h-36 resize-y rounded-xl border bg-card px-3.5 py-3 text-base leading-relaxed outline-none placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-ring"
        />
        <p className="text-right font-mono text-xs text-muted-foreground">{note.length}/280</p>
      </section>

      <DayPhotos key={photoReset} day={day} existing={entry !== null} disabled={deleting || deleteOpen}
        onBusy={busy => { photoBusy.current = busy }} onChange={photos => save({photos})} />

      <section className="flex flex-col gap-2 lg:col-start-1">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-medium text-muted-foreground">Tags</h2>
          {allTags.length > 0 && (
            <button type="button" className="-my-2 py-2 text-xs text-muted-foreground hover:text-foreground"
              disabled={deleting} onClick={() => { setSource(allTags[0]); setNewName(allTags[0]) }}>
              {t("Renommer", "Rename")}
            </button>
          )}
        </div>
        <Dialog open={!!source} onOpenChange={open => { if (!open && !renaming) setSource("") }}>
          <DialogContent showCloseButton={!renaming}>
            <DialogHeader>
              <DialogTitle>{t("Renommer un tag", "Rename a tag")}</DialogTitle>
              <DialogDescription>
                {t("Le nom changera sur toutes les journées de ton journal. Les tags identiques seront fusionnés.",
                  "This changes the name across your journal. Matching tags will be merged.")}
              </DialogDescription>
            </DialogHeader>
            <form className="grid gap-4" onSubmit={event => { event.preventDefault(); void submitRename() }}>
              <label className="grid gap-1 text-sm">
                Tag
                <select className="h-11 w-full rounded-xl border bg-background px-3 text-base"
                  disabled={renaming} value={source} onChange={event => {
                    setSource(event.target.value)
                    setNewName(event.target.value)
                  }}>
                  {allTags.map(tag => <option key={tag} value={tag}>#{tag}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                {t("Nouveau nom", "New name")}
                <input className="h-11 w-full rounded-xl border bg-background px-3 text-base"
                  value={newName} disabled={renaming} maxLength={24} onFocus={event => event.target.select()}
                  onChange={event => setNewName(event.target.value)} />
              </label>
              <DialogFooter>
                <Button type="button" variant="outline" disabled={renaming} onClick={() => setSource("")}>
                  {t("Annuler", "Cancel")}
                </Button>
                <Button type="submit" disabled={renaming || !target || source === target}>
                  {renaming ? "…" : target !== source && allTags.includes(target) ? t("Fusionner", "Merge") : t("Renommer", "Rename")}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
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
                  on ? "border-foreground bg-foreground text-background" : "text-foreground/80 hover:bg-secondary",
                )}
              >
                #{tag}
              </button>
            )
          })}
          <TagAdder onAdd={(tag) => !tags.includes(tag) && toggleTag(tag)} />
        </div>
      </section>

      {hasEntry && <button type="button" className="lg:col-span-2 flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm text-muted-foreground hover:text-red-400" onClick={() => setDeleteOpen(true)}><Trash2 className="size-4" aria-hidden="true" />{t("Supprimer cette journée", "Delete this day")}</button>}
      <Dialog open={deleteOpen} onOpenChange={open => { if (!deleting) setDeleteOpen(open) }}>
        <DialogContent showCloseButton={!deleting}>
          <DialogHeader>
            <DialogTitle>{t("Supprimer cette journée ?", "Delete this day?")}</DialogTitle>
            <DialogDescription>{t("La ville, les photos, la note, les critères et les tags de cette date seront effacés de ton journal. Les autres journées ne changent pas.", "The city, photos, rating, criteria, note and tags for this date will be removed. Other days remain unchanged.")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={deleting} onClick={() => setDeleteOpen(false)}>{t("Annuler", "Cancel")}</Button>
            <Button type="button" variant="destructive" disabled={deleting} onClick={() => void removeEntry()}>{deleting ? t("Suppression…", "Deleting…") : t("Supprimer", "Delete")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function StatusLine({ status, day, today, retry }: { status: Status; day: string; today: string; retry: () => void }) {
  const { t } = useLocale()
  if (status === "error") return <button type="button" onClick={retry} className="text-sm text-red-400 underline underline-offset-2">{t("Non enregistré · Réessayer", "Not saved · Retry")}</button>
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
  if (criterion.type === "choice") {
    const options = criterion.options ?? []
    return (
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={criterion.name}>
        {options.map((option) => {
          const selected = value === option.id
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              aria-label={option.label}
              onClick={() => onChange(selected ? null : option.id)}
              className={cn(
                "flex min-h-10 max-w-full items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium",
                selected ? "border-foreground bg-foreground text-background" : "border-input text-foreground/80 hover:bg-secondary",
              )}
            >
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: option.color }} />
              <span className="truncate">{option.label}</span>
            </button>
          )
        })}
      </div>
    )
  }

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

  if (criterion.type === "duration" || criterion.type === "time") return <ClockControl criterion={criterion} value={value} onChange={onChange} />
  return <NumberControl criterion={criterion} value={value} fallback={fallback} onChange={onChange} />
}

function ClockControl({ criterion, value, onChange }: {criterion: Criterion; value: number | undefined; onChange: (value: number | null)=>void}) {
  const {t}=useLocale()
  const [draft,setDraft]=useState<string|null>(null)
  const duration=criterion.type==="duration"
  const asClock=(n:number)=>String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0")
  const text=draft??(value===undefined?"":asClock(value))
  function commit() {
    if(draft===null)return
    setDraft(null)
    if(!draft.trim()){onChange(null);return}
    const match=draft.match(/^(\d{1,2}):([0-5]\d)$/)
    if(!match){toast.error(t("Format : HH:MM","Format: HH:MM"));return}
    const n=Number(match[1])*60+Number(match[2])
    if(n>(duration?1440:1439)){toast.error(t("Heure ou durée invalide","Invalid time or duration"));return}
    onChange(n)
  }
  return <div className="flex shrink-0 items-center gap-1">
    <input aria-label={criterion.name} value={text} placeholder="HH:MM" type={duration?"text":"time"}
      onChange={e=>setDraft(e.target.value)} onBlur={commit} onKeyDown={e=>e.key==="Enter"&&e.currentTarget.blur()}
      className="w-24 rounded-lg border bg-background px-2 py-2 text-center font-mono text-sm"/>
    {value!==undefined&&<button type="button" aria-label={t("Effacer "+criterion.name,"Clear "+criterion.name)} className="min-h-10 px-2 text-muted-foreground" onClick={()=>{setDraft(null);onChange(null)}}>×</button>}
  </div>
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
        className="flex size-10 items-center justify-center rounded-lg border border-input hover:bg-secondary"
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
        className="flex size-10 items-center justify-center rounded-lg border border-input hover:bg-secondary"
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
    const tag = tagName(text)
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
