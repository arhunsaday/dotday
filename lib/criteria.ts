import { goalAt, isRestDay, type GoalVersion } from "./goals"
import type { Locale } from "./locale"

export type CriterionType = "scale" | "boolean" | "number" | "duration" | "time" | "choice"

export type CriterionOption = {
  id: number
  label: string
  color: string
}

export type Criterion = {
  id: string
  name: string
  type: CriterionType
  inverted: boolean
  color: string
  unit: string | null
  step: number
  goals?: GoalVersion[]
  options?: CriterionOption[]
}

export type DayEntry = {
  day: string
  rating: number | null
  city?: string | null
  note: string
  tags: string[]
  values: Record<string, number>
}

export const MOODS = [
  { value: 1, label: "Dure", color: "#e11d48", ink: "#ffffff" },
  { value: 2, label: "Bof", color: "#f97316", ink: "#09090b" },
  { value: 3, label: "Ok", color: "#eab308", ink: "#09090b" },
  { value: 4, label: "Bien", color: "#22c55e", ink: "#09090b" },
  { value: 5, label: "Top", color: "#06b6d4", ink: "#09090b" },
] as const

export const PALETTE = [
  "#818cf8",
  "#fb923c",
  "#34d399",
  "#f472b6",
  "#38bdf8",
  "#fbbf24",
  "#a78bfa",
  "#a3e635",
  "#f87171",
  "#2dd4bf",
  "#facc15", "#f59e0b", "#ea580c", "#ef4444", "#be185d", "#e879f9",
  "#c084fc", "#6366f1", "#2563eb", "#0ea5e9", "#0891b2", "#10b981",
  "#15803d", "#84cc16", "#a16207", "#a8a29e", "#64748b", "#e4e4e7",
  "#27272a", "#fafafa",
]

export const MIN_CHOICE_OPTIONS = 2
export const MAX_CHOICE_OPTIONS = 8
export const MAX_OPTION_LABEL = 40

export const TYPE_LABELS: Record<CriterionType, string> = {
  scale: "Échelle 1–5",
  boolean: "Oui / non",
  number: "Nombre",
  duration: "Durée",
  time: "Heure",
  choice: "Choix",
}

export const DEFAULT_CRITERIA: Omit<Criterion, "id">[] = [
  { name: "Bien dormi", type: "scale", inverted: false, color: "#818cf8", unit: null, step: 1 },
  { name: "Heures de sommeil", type: "number", inverted: false, color: "#38bdf8", unit: "h", step: 0.5 },
  { name: "Salle", type: "boolean", inverted: false, color: "#fb923c", unit: null, step: 1 },
  { name: "Je me suis amélioré", type: "boolean", inverted: false, color: "#34d399", unit: null, step: 1 },
  { name: "Alcool", type: "boolean", inverted: true, color: "#f472b6", unit: null, step: 1 },
]

export const EMPTY_CELL = "#18181b"
export const OFF_CELL = "#3f3f46"
export const REST_CELL = "#52525b"
export const isNumeric = (type: CriterionType) => type === "number" || type === "duration" || type === "time"

export function optionOf(criterion: Criterion, value: number | undefined): CriterionOption | undefined {
  if (value === undefined) return undefined
  return criterion.options?.find((option) => option.id === value)
}

export function nextOptionId(options: readonly CriterionOption[]): number {
  return options.reduce((max, option) => Math.max(max, option.id), 0) + 1
}

export function defaultChoiceOptions(labels: [string, string], start = 0): CriterionOption[] {
  return [
    { id: 1, label: labels[0], color: PALETTE[start % PALETTE.length] },
    { id: 2, label: labels[1], color: PALETTE[(start + 1) % PALETTE.length] },
  ]
}

export function formatCriterionValue(criterion: Criterion, value: number, locale: Locale = "fr") {
  if (criterion.type === "choice") return optionOf(criterion, value)?.label ?? ""
  if (criterion.type === "time") {
    const minutes = Math.max(0, Math.min(1439, Math.round(value)))
    return String(Math.floor(minutes / 60)).padStart(2, "0") + ":" + String(minutes % 60).padStart(2, "0")
  }
  if (criterion.type === "duration") {
    const minutes = Math.max(0, Math.round(value))
    return Math.floor(minutes / 60) + "h " + String(minutes % 60).padStart(2, "0") + "m"
  }
  return formatNumber(value, locale)
}

/** An untouched yes/no criterion on a day that has an entry counts as "no". */
export function valueOf(criterion: Criterion, entry: DayEntry | undefined): number | undefined {
  if (!entry) return undefined
  const value = entry.values[criterion.id]
  if (value === undefined && criterion.type === "boolean") return 0
  return value
}

/** Whether a value is the outcome you want; numbers and choices have no such outcome. */
export function isGood(criterion: Criterion, value: number | undefined): boolean | null {
  if (value === undefined || isNumeric(criterion.type) || criterion.type === "choice") return null
  if (criterion.type === "boolean") return criterion.inverted ? value === 0 : value === 1
  return criterion.inverted ? value <= 2 : value >= 4
}

export function shade(color: string, level: number): string {
  const mix = [28, 46, 64, 82, 100][Math.min(5, Math.max(1, level)) - 1]
  return `color-mix(in oklab, ${color} ${mix}%, ${EMPTY_CELL})`
}

export type Lens = "day" | string

export function cellColor(
  lens: Lens,
  criteria: Criterion[],
  entry: DayEntry | undefined,
  numberRange?: [number, number],
): string {
  if (!entry) return EMPTY_CELL
  if (lens === "day") {
    return entry.rating ? MOODS[entry.rating - 1].color : OFF_CELL
  }
  const criterion = criteria.find((c) => c.id === lens)
  if (!criterion) return EMPTY_CELL
  const value = valueOf(criterion, entry)
  if (value === undefined) return EMPTY_CELL
  if (criterion.type === "boolean") {
    if (isGood(criterion, value)) return criterion.color
    if (isRestDay(criterion, entry.day) || goalAt(criterion, entry.day).kind === "weekly") return REST_CELL
    return OFF_CELL
  }
  if (criterion.type === "choice") return optionOf(criterion, value)?.color ?? EMPTY_CELL
  if (criterion.type === "scale") return shade(criterion.color, criterion.inverted ? 6 - value : value)
  const [min, max] = numberRange ?? [value, value]
  const level = max === min ? 5 : 1 + Math.round(((value - min) / (max - min)) * 4)
  return shade(criterion.color, level)
}

export function formatNumber(value: number, locale: Locale = "fr"): string {
  return Number.isInteger(value) ? String(value) : locale === "fr" ? value.toFixed(1).replace(".", ",") : value.toFixed(1)
}
