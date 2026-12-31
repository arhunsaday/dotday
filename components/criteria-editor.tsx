"use client"

import { useLocale } from "@/components/locale"

import { useEffect, useState, useTransition } from "react"
import { ChevronDown, ChevronUp, Plus } from "lucide-react"
import { toast } from "sonner"
import { archiveCriterion, createCriterion, reorderCriteria, updateCriterion } from "@/app/actions"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { BEFORE_REFRESH, type RefreshGuard } from "@/lib/pwa-refresh"
import { PRESETS } from "@/lib/criterion-presets"
import { DAILY, latestGoal, nextMonday, type Goal } from "@/lib/goals"
import { TYPE_EN } from "@/lib/locale"
import { PALETTE, TYPE_LABELS, type Criterion, type CriterionType } from "@/lib/criteria"

type Draft = {
  id: string | null
  name: string
  type: CriterionType
  color: string
  inverted: boolean
  unit: string
  step: string
  goal: Goal
}

const emptyDraft = (index: number): Draft => ({
  id: null,
  name: "",
  type: "boolean",
  color: PALETTE[index % PALETTE.length],
  inverted: false,
  unit: "",
  step: "1",
  goal: DAILY,
})

export function CriteriaEditor({ criteria, today }: { criteria: Criterion[]; today: string }) {
  const { t } = useLocale()
  const [draft, setDraft] = useState<Draft | null>(null)
  const [presets, setPresets] = useState(false)
  const [pending, startTransition] = useTransition()

  useEffect(()=>{
    const guard=(ev:Event)=>{(ev as CustomEvent<RefreshGuard>).detail.waits.push(Promise.resolve(!draft && !pending))}
    window.addEventListener(BEFORE_REFRESH,guard)
    return ()=>window.removeEventListener(BEFORE_REFRESH,guard)
  },[draft,pending])

  function run(action: () => Promise<unknown>, done?: () => void) {
    startTransition(async () => {
      try {
        await action()
        done?.()
      } catch {
        toast.error(t("Impossible d'enregistrer. Réessaie.", "Could not save. Try again."))
      }
    })
  }

  function move(index: number, direction: -1 | 1) {
    const ids = criteria.map((c) => c.id)
    const target = index + direction
    ;[ids[index], ids[target]] = [ids[target], ids[index]]
    run(() => reorderCriteria(ids))
  }

  function submit() {
    if (!draft) return
    const step = Number(draft.step.replace(",", "."))
    const original = criteria.find(c => c.id === draft.id)
    const normalizeGoal=(g: Goal) => g.kind==="weekdays" ? JSON.stringify({kind:g.kind,days:[...g.days].sort()}) : g.kind==="weekly" ? JSON.stringify({kind:g.kind,count:g.count}) : g.kind
    const goalChanged = !original || normalizeGoal(latestGoal(original,today)) !== normalizeGoal(draft.goal)
    const fields = {
      name: draft.name,
      color: draft.color,
      inverted: (draft.type === "boolean" || draft.type === "scale") && draft.inverted,
      unit: draft.type === "number" && draft.unit.trim() ? draft.unit.trim() : null,
      step: draft.type === "number" && step > 0 ? step : 1,
      ...(draft.type === "boolean" && goalChanged && { goal: draft.goal }),
    }
    run(
      () => (draft.id ? updateCriterion(draft.id, fields) : createCriterion({ ...fields, type: draft.type })),
      () => setDraft(null),
    )
  }

  return (
    <>
      <div className={cn("divide-y rounded-2xl border bg-card", pending && "opacity-70")}>
        {criteria.map((c, index) => (
          <div key={c.id} className="flex h-13 items-center gap-1 pr-1.5 pl-3.5">
            <button
              type="button"
              onClick={() =>
                setDraft({
                  id: c.id,
                  name: c.name,
                  type: c.type,
                  color: c.color,
                  inverted: c.inverted,
                  unit: c.unit ?? "",
                  step: String(c.step),
                  goal: latestGoal(c, today),
                })
              }
              className="flex h-full min-w-0 flex-1 items-center gap-2.5 text-left"
            >
              <span className="size-2 shrink-0 rounded-full" style={{ background: c.color }} />
              <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[15px]">{c.name}</span>
                {latestGoal(c,today).kind!=="daily" && <span className="truncate text-[11px] text-muted-foreground">{latestGoal(c,today).kind==="weekly"? (latestGoal(c,today) as {kind:"weekly";count:number}).count+"× / "+t("sem.","wk"):t("Jours fixes","Fixed days")}</span>}</span>
              <span className="shrink-0 rounded-md border border-input px-2 py-0.5 text-xs text-foreground/80">
                {c.inverted ? t("Inversé", "Inverted") : t(TYPE_LABELS[c.type], TYPE_EN[c.type])}
              </span>
            </button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t(`Monter ${c.name}`, `Move ${c.name} up`)}
              disabled={index === 0 || pending}
              onClick={() => move(index, -1)}
            >
              <ChevronUp />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t(`Descendre ${c.name}`, `Move ${c.name} down`)}
              disabled={index === criteria.length - 1 || pending}
              onClick={() => move(index, 1)}
            >
              <ChevronDown />
            </Button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setDraft(emptyDraft(criteria.length))}
          className="flex h-13 w-full items-center gap-2.5 px-3.5 text-[15px] font-medium"
        >
          <Plus className="size-4" aria-hidden="true" />
          {t("Ajouter un critère", "Add a criterion")}
        </button>
        <button type="button" onClick={() => setPresets(true)} className="flex min-h-11 w-full items-center px-3.5 text-sm text-muted-foreground hover:text-foreground">{t("Parcourir les exemples", "Browse examples")} →</button>
      </div>

      <Dialog open={presets} onOpenChange={setPresets}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>{t("Idées de critères", "Criterion ideas")}</DialogTitle></DialogHeader>
          {PRESETS.map(group => <section key={group.en} className="flex flex-col gap-2">
            <h3 className="text-xs font-medium text-muted-foreground">{t(group.fr, group.en)}</h3>
            <div className="flex flex-wrap gap-1.5">{group.items.map(p => <button key={p.en} type="button"
              onClick={() => {setPresets(false); setDraft({...emptyDraft(criteria.length), name:t(p.fr,p.en),type:p.type,color:p.color,unit:p.unit??"",step:String(p.step??1),inverted:p.inverted??false,goal:p.goal??DAILY})}}
              className="flex items-center gap-1.5 rounded-full border px-3 py-2 text-sm"><span className="size-2 rounded-full" style={{background:p.color}}/>{t(p.fr,p.en)}</button>)}</div>
          </section>)}
        </DialogContent>
      </Dialog>
      <Dialog open={draft !== null} onOpenChange={(open) => !open && setDraft(null)}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          {draft && (
            <form
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault()
                submit()
              }}
            >
              <DialogHeader>
                <DialogTitle>{draft.id ? t("Modifier le critère", "Edit criterion") : t("Nouveau critère", "New criterion")}</DialogTitle>
              </DialogHeader>

              <div className="flex flex-col gap-2">
                <Label htmlFor="criterion-name">{t("Nom", "Name")}</Label>
                <Input
                  id="criterion-name"
                  required
                  maxLength={40}
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="h-10"
                />
              </div>

              {!draft.id && (
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-2 text-sm font-medium">{"Type"}</legend>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(Object.keys(TYPE_LABELS) as CriterionType[]).map((type) => (
                      <button
                        key={type}
                        type="button"
                        aria-pressed={draft.type === type}
                        onClick={() => setDraft({ ...draft, type, step: type === "number" ? draft.step : "1" })}
                        className={cn(
                          "h-10 rounded-lg border text-[13px] font-medium",
                          draft.type === type ? "border-foreground bg-foreground text-background" : "border-input",
                        )}
                      >
                        {t(TYPE_LABELS[type], TYPE_EN[type])}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              <fieldset>
                <legend className="mb-2 text-sm font-medium">{t("Couleur", "Color")}</legend>
                <div className="flex flex-wrap gap-2">
                  {PALETTE.map((color) => (
                    <button
                      key={color}
                      type="button"
                      aria-label={t(`Couleur ${color}`, `Color ${color}`)}
                      aria-pressed={draft.color === color}
                      onClick={() => setDraft({ ...draft, color })}
                      className={cn(
                        "size-8 rounded-full",
                        draft.color === color && "ring-2 ring-foreground ring-offset-2 ring-offset-popover",
                      )}
                      style={{ background: color }}
                    />
                  ))}
                </div>
              </fieldset>

              {(draft.type === "boolean" || draft.type === "scale") ? (
                <label className="flex items-center justify-between gap-3 text-sm font-medium">
                  {t("Inversé (moins, c'est mieux)", "Inverted (less is better)")}
                  <input
                    type="checkbox"
                    checked={draft.inverted}
                    onChange={(e) => setDraft({ ...draft, inverted: e.target.checked })}
                    className="size-5 accent-zinc-50"
                  />
                </label>
              ) : draft.type === "number" ? (
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="criterion-unit">{t("Unité", "Unit")}</Label>
                    <Input
                      id="criterion-unit"
                      maxLength={8}
                      value={draft.unit}
                      placeholder="h, km…"
                      onChange={(e) => setDraft({ ...draft, unit: e.target.value })}
                      className="h-10"
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="criterion-step">{t("Pas", "Step")}</Label>
                    <Input
                      id="criterion-step"
                      inputMode="decimal"
                      value={draft.step}
                      onChange={(e) => setDraft({ ...draft, step: e.target.value })}
                      className="h-10"
                    />
                  </div>
                </div>
              ) : <p className="text-xs text-muted-foreground">{draft.type === "duration" ? t("Saisie en heures et minutes.", "Enter hours and minutes.") : t("Saisie d’une heure de la journée.", "Enter a time of day.")}</p>}
              {draft.type === "boolean" && <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-medium">{t("Fréquence de l’objectif", "Goal frequency")}</legend>
                <div className="grid grid-cols-3 gap-1.5">{([DAILY, {kind:"weekdays",days:[0,2,4]}, {kind:"weekly",count:3}] as Goal[]).map((g,i) =>
                  <button type="button" key={g.kind} aria-pressed={draft.goal.kind===g.kind} onClick={() => setDraft({...draft,goal:g})}
                    className={cn("min-h-11 rounded-lg border px-1 text-xs",draft.goal.kind===g.kind&&"bg-foreground text-background")}>{[t("Chaque jour","Daily"),t("Jours fixes","Fixed days"),t("Par semaine","Weekly")][i]}</button>)}</div>
                {draft.goal.kind==="weekdays" && <div className="grid grid-cols-7 gap-1">{["L","M","M","J","V","S","D"].map((label,i) => {
                  const goal=draft.goal; if(goal.kind!=="weekdays")return null
                  const enabled=goal.days.includes(i)
                  return <button aria-pressed={enabled} aria-label={t(["Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi","Dimanche"][i],["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"][i])} type="button" key={i} onClick={()=>setDraft({...draft,goal:{kind:"weekdays",days:enabled?goal.days.filter(d=>d!==i):[...goal.days,i]}})} className={cn("min-h-10 rounded-lg border text-xs",enabled&&"bg-foreground text-background")}>{t(label,["M","T","W","T","F","S","S"][i])}</button>
                })}</div>}
                {draft.goal.kind==="weekly" && <label className="flex items-center gap-3 text-sm"><input type="range" min={1} max={7} value={draft.goal.count} aria-label={t("Jours par semaine","Days per week")} onChange={e=>setDraft({...draft,goal:{kind:"weekly",count:Number(e.target.value)}})} className="min-w-0 flex-1"/><span>{draft.goal.count}/7</span></label>}
                <p className="text-xs text-muted-foreground">{t("Les changements prennent effet le lundi suivant : ", "Changes take effect next Monday: ")}{nextMonday(today)}.</p>
              </fieldset>}

              <DialogFooter className="gap-2">
                {draft.id && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="lg"
                    disabled={pending}
                    onClick={() => {
                      if (!window.confirm(t(
                        `Archiver « ${draft.name} » ? Les données déjà enregistrées seront conservées.`,
                        `Archive “${draft.name}”? Previously logged data will be kept.`,
                      ))) return
                      run(() => archiveCriterion(draft.id!), () => setDraft(null))
                    }}
                  >
                    {t("Archiver", "Archive")}
                  </Button>
                )}
                <Button type="submit" size="lg" disabled={pending || !draft.name.trim() || (draft.type === "boolean" && draft.goal.kind==="weekdays" && !draft.goal.days.length)}>
                  {t("Enregistrer", "Save")}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
