"use client"

import { useLocale } from "@/components/locale"

import { useState, useTransition } from "react"
import { ChevronDown, ChevronUp, Plus } from "lucide-react"
import { toast } from "sonner"
import { archiveCriterion, createCriterion, reorderCriteria, updateCriterion } from "@/app/actions"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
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
}

const emptyDraft = (index: number): Draft => ({
  id: null,
  name: "",
  type: "boolean",
  color: PALETTE[index % PALETTE.length],
  inverted: false,
  unit: "",
  step: "1",
})

export function CriteriaEditor({ criteria }: { criteria: Criterion[] }) {
  const { t } = useLocale()
  const [draft, setDraft] = useState<Draft | null>(null)
  const [pending, startTransition] = useTransition()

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
    const fields = {
      name: draft.name,
      color: draft.color,
      inverted: draft.type !== "number" && draft.inverted,
      unit: draft.type === "number" && draft.unit.trim() ? draft.unit.trim() : null,
      step: draft.type === "number" && step > 0 ? step : 1,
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
                })
              }
              className="flex h-full min-w-0 flex-1 items-center gap-2.5 text-left"
            >
              <span className="size-2 shrink-0 rounded-full" style={{ background: c.color }} />
              <span className="min-w-0 flex-1 truncate text-[15px]">{c.name}</span>
              <span className="shrink-0 rounded-md border border-zinc-700 px-2 py-0.5 text-xs text-zinc-300">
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
      </div>

      <Dialog open={draft !== null} onOpenChange={(open) => !open && setDraft(null)}>
        <DialogContent>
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
                          draft.type === type ? "border-foreground bg-foreground text-background" : "border-zinc-700",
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

              {draft.type !== "number" ? (
                <label className="flex items-center justify-between gap-3 text-sm font-medium">
                  {t("Inversé (moins, c'est mieux)", "Inverted (less is better)")}
                  <input
                    type="checkbox"
                    checked={draft.inverted}
                    onChange={(e) => setDraft({ ...draft, inverted: e.target.checked })}
                    className="size-5 accent-zinc-50"
                  />
                </label>
              ) : (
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
              )}

              <DialogFooter className="gap-2">
                {draft.id && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="lg"
                    disabled={pending}
                    onClick={() => run(() => archiveCriterion(draft.id!), () => setDraft(null))}
                  >
                    {t("Archiver", "Archive")}
                  </Button>
                )}
                <Button type="submit" size="lg" disabled={pending || !draft.name.trim()}>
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
