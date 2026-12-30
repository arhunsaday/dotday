"use client"

import { useState } from "react"
import { MapPin } from "lucide-react"
import type { DayEntry } from "@/lib/criteria"
import { useLocale } from "./locale"
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog"
import { Button } from "./ui/button"

type Props = {
  city: string | null
  inherited: boolean
  day: string
  entries: readonly DayEntry[]
  onSave: (value: string | null) => void
}

export function CityPicker({ city, inherited, day, entries, onSave }: Props) {
  const { t } = useLocale()
  const [draft, setDraft] = useState<string | null>(null)
  const recent = [...new Set(entries.filter(e => e.day < day && e.city)
    .sort((a, b) => b.day.localeCompare(a.day)).map(e => e.city!))].slice(0, 4)

  function commit(value: string | null) {
    if (value !== city || inherited) onSave(value)
    setDraft(null)
  }

  return (
    <div className="w-full min-w-0">
      <button type="button" className="flex min-h-11 max-w-full items-center gap-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground"
        onClick={() => setDraft(city ?? "")} aria-haspopup="dialog">
        <MapPin className="size-4 shrink-0" aria-hidden />
        <span className="truncate">{city || t("Ajouter une ville", "Add city")}</span>
        {inherited && <span className="shrink-0 text-xs">· {t("comme hier", "same as yesterday")}</span>}
      </button>
      <Dialog open={draft !== null} onOpenChange={open => { if (!open) setDraft(null) }}>
        <DialogContent>
          <DialogTitle>{t("Ville du jour", "City for this day")}</DialogTitle>
          <form className="grid min-w-0 gap-4" onSubmit={event => {
            event.preventDefault()
            commit(draft?.trim() || null)
          }}>
            <input aria-label={t("Ville", "City")} autoComplete="off" maxLength={100}
              className="h-12 min-w-0 rounded-xl border bg-background px-3 text-base"
              placeholder={t("Ex. Strasbourg", "e.g. Strasbourg")} value={draft ?? ""}
              onChange={event => setDraft(event.target.value)} />
            {recent.length > 0 && <div className="flex min-w-0 flex-wrap gap-2">
              {recent.map(name => <button key={name} type="button"
                className="min-h-10 max-w-full truncate rounded-full bg-secondary px-3"
                onClick={() => setDraft(name)}>{name}</button>)}
            </div>}
            <p className="text-sm text-muted-foreground">
              {t("Une nouvelle journée reprend la ville de la veille. Tu peux la modifier ou la retirer.", "New entries use the previous day’s city. You can change or remove it.")}
            </p>
            <div className="flex justify-between gap-2">
              {city && <Button type="button" variant="ghost" onClick={() => commit(null)}>{t("Retirer", "Remove")}</Button>}
              <Button className="ml-auto" disabled={!draft?.trim() && !city} type="submit">{t("Enregistrer", "Save")}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
