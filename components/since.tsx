"use client"

import { useEffect, useRef, useState } from "react"
import {
  ArrowDown,
  ArrowUp,
  Bike,
  BookOpen,
  Brush,
  Car,
  Check,
  Download,
  Heart,
  History,
  House,
  Leaf,
  PawPrint,
  Phone,
  Plus,
  Scissors,
  Star,
  Trash2,
  Undo2,
  Wrench,
} from "lucide-react"
import { commitSince } from "@/app/(app)/since/actions"
import { calendarDate } from "@/lib/day"
import { BEFORE_REFRESH, type RefreshGuard } from "@/lib/pwa-refresh"
import { changeList, daysSince, icons, ordered, type List, type Item, type Change } from "@/lib/since"
import { useLocale } from "./locale"
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog"

const symbols = {
  scissors: Scissors,
  car: Car,
  house: House,
  phone: Phone,
  plant: Leaf,
  heart: Heart,
  paw: PawPrint,
  bike: Bike,
  brush: Brush,
  book: BookOpen,
  tool: Wrench,
  star: Star,
}
const tones = [
  "#a78bfa",
  "#38bdf8",
  "#fb923c",
  "#34d399",
  "#84cc16",
  "#f472b6",
  "#fbbf24",
  "#2dd4bf",
  "#818cf8",
  "#fb923c",
  "#38bdf8",
  "#fbbf24",
]
const field = "mt-1 h-11 w-full min-w-0 rounded-xl border bg-background px-3 text-base"
const primary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-foreground px-4 text-sm font-medium text-background disabled:opacity-50"
const quiet = "grid size-11 shrink-0 place-items-center rounded-full hover:bg-secondary disabled:opacity-30"

function localDay() {
  return calendarDate(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone)
}

function SymbolTile({ icon }: { icon: Item["icon"] }) {
  const Icon = symbols[icon]
  const color = tones[icons.indexOf(icon)]
  return (
    <span
      aria-hidden
      className="grid size-11 shrink-0 place-items-center rounded-2xl"
      style={{ backgroundColor: color + "24" }}
    >
      <Icon size={21} style={{ color: "color-mix(in srgb, " + color + " 72%, var(--foreground))" }} />
    </span>
  )
}

type Snapshot = { data: List; revision: number }

export function Since({
  owner,
  initial,
  initialDay,
}: {
  owner: string
  initial: Snapshot
  initialDay: string
}) {
  const { t } = useLocale()
  const [today, setToday] = useState(initialDay)
  const [data, setData] = useState(initial.data)
  const [editing, setEditing] = useState<Item | null>(null)
  const [group, setGroup] = useState("")
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const optimistic = useRef(initial.data)
  const confirmed = useRef(initial)
  const queue = useRef(Promise.resolve(true))
  const blocked = useRef(false)
  const lastTap = useRef(-Infinity)
  const groups = [...new Set(data.items.map((i) => i.group).filter(Boolean))]
  const filter = groups.includes(group) ? group : ""
  const visible = ordered(data).filter((i) => !filter || i.group === filter)
  useEffect(() => {
    const tick = () => setToday(localDay())
    tick()
    const timer = setInterval(tick, 30000)
    const guard = (e: Event) => (e as CustomEvent<RefreshGuard>).detail.waits.push(queue.current)
    window.addEventListener(BEFORE_REFRESH, guard)
    window.addEventListener("pageshow", tick)
    document.addEventListener("visibilitychange", tick)
    return () => {
      clearInterval(timer)
      window.removeEventListener(BEFORE_REFRESH, guard)
      window.removeEventListener("pageshow", tick)
      document.removeEventListener("visibilitychange", tick)
    }
  }, [])

  // Serialize edits, including undo during the first write. Stop after a conflict
  // rather than replaying dependent changes against an unknown revision.
  function apply(change: Change) {
    if (blocked.current) return
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    const next = changeList(optimistic.current, change, calendarDate(new Date(), zone))
    if (next === optimistic.current) return
    optimistic.current = next
    setData(next)
    setSaving(true)
    queue.current = queue.current.then(async (ok) => {
      if (!ok) return false
      const revision = confirmed.current.revision
      try {
        if (await commitSince(owner, revision, zone, change)) {
          confirmed.current = { data: next, revision: revision + 1 }
          if (optimistic.current === next) setSaving(false)
          return true
        }
      } catch {
        /* A lost response may have committed. Reload before allowing edits. */
      }
      blocked.current = true
      setData(confirmed.current.data)
      setSaving(false)
      setFailed(true)
      setEditing(null)
      return false
    })
  }

  function create(name = "", icon: Item["icon"] = "star") {
    setEditing({ id: crypto.randomUUID(), name, icon, group: filter, dates: [] })
  }
  const add = (
    <button disabled={failed} onClick={() => create()} className={primary}>
      <Plus size={17} />
      {t("Ajouter", "Add")}
    </button>
  )
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {t("La dernière fois", "Since")}
        </h1>
        {data.items.length > 0 && add}
      </header>
      {failed && (
        <div role="alert" className="rounded-xl border bg-card p-4 text-sm">
          {t(
            "Impossible de confirmer les modifications. Recharge la liste avant de réessayer.",
            "Changes could not be confirmed. Reload the list before trying again.",
          )}{" "}
          <button className="font-medium underline" onClick={() => window.location.reload()}>
            {t("Recharger", "Reload")}
          </button>
        </div>
      )}
      {!data.items.length ? (
        <section className="mx-auto flex max-w-md flex-col items-center gap-5 rounded-3xl border bg-card p-6 text-center sm:p-10">
          <History className="size-10 text-muted-foreground" />
          <h2 className="text-xl font-semibold">
            {t("Ça fait combien de temps ?", "How long has it been?")}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t(
              "Ajoute ce que tu veux garder en mémoire. Appuie sur Fait pour retenir la date, sans échéance ni rappel.",
              "Add something to remember. Tap Done to keep the date, with no deadlines or reminders.",
            )}
          </p>
          {add}
          <div className="grid w-full gap-1 border-t pt-4">
            {(
              [
                ["scissors", t("Coiffeur", "Haircut")],
                ["car", t("Vidange", "Oil change")],
                ["house", t("Test du détecteur de fumée", "Smoke alarm test")],
                ["phone", t("Appeler mamie", "Call Grandma")],
              ] as const
            ).map(([icon, name]) => (
              <button
                key={icon}
                disabled={failed}
                className="flex items-center gap-3 rounded-xl p-1 text-left text-sm hover:bg-secondary"
                onClick={() => create(name, icon)}
              >
                <SymbolTile icon={icon} />
                {name}
                <Plus size={16} className="ml-auto shrink-0" />
              </button>
            ))}
          </div>
        </section>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex rounded-full border bg-card p-1 text-sm">
              {[false, true].map((oldest) => (
                <button
                  key={String(oldest)}
                  disabled={failed}
                  className="min-h-10 rounded-full px-3 aria-pressed:bg-secondary"
                  aria-pressed={data.oldest === oldest}
                  onClick={() => apply({ kind: "sort", oldest })}
                >
                  {oldest ? t("Plus ancien", "Longest ago") : t("Mon ordre", "My order")}
                </button>
              ))}
            </div>
            {groups.length > 0 && (
              <select
                aria-label={t("Groupe", "Group")}
                value={filter}
                onChange={(e) => setGroup(e.target.value)}
                className="h-11 max-w-full rounded-xl border bg-card px-3 text-base"
              >
                <option value="">{t("Tous les groupes", "All groups")}</option>
                {groups.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            )}
          </div>
          <ul className="grid gap-3 lg:grid-cols-2">
            {visible.map((item) => {
              const date = item.dates[0]
              const days = date ? daysSince(date, today) : null
              const done = item.dates.includes(today)
              const ago =
                days === null
                  ? t("Jamais", "Never")
                  : days === 0
                    ? t("Aujourd’hui", "Today")
                    : days === 1
                      ? t("Hier", "Yesterday")
                      : t("Il y a " + days + " jours", days + " days ago")
              return (
                <li
                  key={item.id}
                  className="flex min-w-0 items-center gap-2 rounded-2xl border bg-card p-3 sm:p-4"
                >
                  <button
                    disabled={failed}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left"
                    onClick={() => setEditing(item)}
                    aria-label={t("Modifier", "Edit") + " · " + item.name + " · " + ago}
                  >
                    <SymbolTile icon={item.icon} />
                    <span className="min-w-0">
                      <span className="block font-medium leading-tight [overflow-wrap:anywhere]">
                        {item.name}
                      </span>
                      <span className="mt-1 block text-sm text-muted-foreground tabular-nums">{ago}</span>
                    </span>
                  </button>
                  <button
                    disabled={failed}
                    aria-label={(done ? t("Annuler", "Undo") : t("Fait", "Done")) + " · " + item.name}
                    className={
                      (done
                        ? "inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted-foreground hover:bg-secondary"
                        : primary) + " shrink-0"
                    }
                    onClick={() => {
                      // A second fast tap can land on Undo or a different row after sorting.
                      const now = performance.now()
                      if (now - lastTap.current < 400) return
                      lastTap.current = now
                      const day = localDay()
                      setToday(day)
                      if (day !== today && done) return
                      apply({ kind: done ? "undo" : "done", id: item.id, day })
                    }}
                  >
                    {done ? (
                      <>
                        <Undo2 size={16} />
                        {t("Annuler", "Undo")}
                      </>
                    ) : (
                      <>
                        <Check size={16} />
                        {t("Fait", "Done")}
                      </>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
          <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span role="status">
              {saving
                ? t("Enregistrement…", "Saving…")
                : t(
                    "Touche un élément pour le modifier ou voir ses dates.",
                    "Tap an item to edit it or see its dates.",
                  )}
            </span>
            {!saving && !failed && (
              <a
                href="/api/export/since"
                download
                className="flex min-h-11 items-center gap-2 hover:underline"
              >
                <Download size={15} />
                {t("Exporter en JSON", "Export JSON")}
              </a>
            )}
          </footer>
        </>
      )}
      {editing && (
        <Editor
          item={editing}
          index={data.items.findIndex((i) => i.id === editing.id)}
          total={data.items.length}
          groups={groups}
          today={today}
          close={() => setEditing(null)}
          submit={(change) => {
            apply(change)
            setEditing(null)
            setGroup("")
          }}
        />
      )}
    </div>
  )
}

function Editor({
  item,
  index,
  total,
  groups,
  today,
  close,
  submit,
}: {
  item: Item
  index: number
  total: number
  groups: string[]
  today: string
  close: () => void
  submit: (c: Change) => void
}) {
  const { t, locale } = useLocale()
  const [name, setName] = useState(item.name)
  const [group, setGroup] = useState(item.group)
  const [icon, setIcon] = useState(item.icon)
  const [dates, setDates] = useState(item.dates)
  const [date, setDate] = useState(item.dates[0] ?? "")
  const existing = index >= 0
  const labels = t(
    "Coiffeur|Voiture|Maison|Téléphone|Plante|Santé|Animal|Vélo|Entretien|Lecture|Outils|Étoile",
    "Haircut|Car|Home|Phone|Plant|Health|Pet|Bike|Cleaning|Reading|Tools|Star",
  ).split("|")
  const dirty =
    name !== item.name ||
    group !== item.group ||
    icon !== item.icon ||
    dates !== item.dates ||
    date !== (item.dates[0] ?? "")
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) close()
      }}
    >
      <DialogContent className="max-h-[85dvh] overflow-y-auto overscroll-contain">
        <DialogTitle>{existing ? t("Modifier", "Edit") : t("Nouvel élément", "New item")}</DialogTitle>
        <form
          className="grid min-w-0 gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            const history = dates.slice(1)
            if (date) history.push(date)
            submit({ kind: "save", item: { id: item.id, name, icon, group, dates: history } })
          }}
        >
          <label>
            {t("Nom", "Name")}
            <input
              required
              maxLength={64}
              className={field}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <div role="group" aria-label={t("Icône", "Icon")} className="grid grid-cols-6 gap-y-1">
            {icons.map((key, i) => {
              const Icon = symbols[key]
              return (
                <button
                  type="button"
                  key={key}
                  aria-pressed={key === icon}
                  aria-label={labels[i]}
                  onClick={() => setIcon(key)}
                  className="grid h-11 place-items-center rounded-xl aria-pressed:bg-secondary aria-pressed:ring-1"
                >
                  <Icon size={19} />
                </button>
              )
            })}
          </div>
          <label>
            {t("Groupe (facultatif)", "Group (optional)")}
            <input
              className={field}
              list="since-groups"
              maxLength={32}
              value={group}
              onChange={(e) => setGroup(e.target.value)}
            />
          </label>
          <datalist id="since-groups">
            {groups.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
          <label className="min-w-0">
            {t("Dernière fois (facultatif)", "Last time (optional)")}
            <input
              type="date"
              min="1900-01-01"
              max={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={field}
            />
          </label>
          {dates.length > 0 && (
            <details>
              <summary className="cursor-pointer py-2">
                {t("Historique", "History")} · {dates.length}
              </summary>
              <ul className="max-h-44 overflow-auto">
                {dates.map((d, i) => (
                  <li key={d} className="flex items-center justify-between">
                    {new Date(d + "T12:00Z").toLocaleDateString(locale, {
                      dateStyle: "long",
                      timeZone: "UTC",
                    })}
                    <button
                      type="button"
                      aria-label={t("Retirer ", "Remove ") + d}
                      className={quiet}
                      onClick={() => {
                        const rest = dates.filter((x) => x !== d)
                        setDates(rest)
                        if (i === 0) setDate(rest[0] ?? "")
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )}
          <button disabled={!name.trim()} className={primary}>
            {t("Enregistrer", "Save")}
          </button>
          {existing && (
            <div className="flex items-center justify-between border-t pt-2">
              <button
                className="min-h-11 text-muted-foreground"
                type="button"
                onClick={() => {
                  if (
                    confirm(
                      t("Supprimer cet élément et toutes ses dates ?", "Delete this item and all its dates?"),
                    )
                  )
                    submit({ kind: "delete", id: item.id })
                }}
              >
                {t("Supprimer", "Delete")}
              </button>
              {total > 1 && !dirty && (
                <div className="flex items-center text-muted-foreground">
                  {t("Mon ordre", "My order")}
                  {([-1, 1] as const).map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      className={quiet}
                      disabled={index + delta < 0 || index + delta >= total}
                      aria-label={delta === -1 ? t("Monter", "Move up") : t("Descendre", "Move down")}
                      onClick={() => submit({ kind: "move", id: item.id, delta })}
                    >
                      {delta === -1 ? <ArrowUp size={17} /> : <ArrowDown size={17} />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </form>
      </DialogContent>
    </Dialog>
  )
}
