import type { Locale } from "./locale"

export type CriterionType = "scale" | "boolean" | "number"

export type Criterion = {
  id: string
  name: string
  type: CriterionType
  inverted: boolean
  color: string
  unit: string | null
  step: number
}

export type DayEntry = {
  day: string
  rating: number | null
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
]

export const TYPE_LABELS: Record<CriterionType, string> = {
  scale: "Échelle 1–5",
  boolean: "Oui / non",
  number: "Nombre",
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

/** An untouched yes/no criterion on a day that has an entry counts as "no". */
export function valueOf(criterion: Criterion, entry: DayEntry | undefined): number | undefined {
  if (!entry) return undefined
  const value = entry.values[criterion.id]
  if (value === undefined && criterion.type === "boolean") return 0
  return value
}

/** Whether a value is the outcome you want; numbers have no such outcome. */
export function isGood(criterion: Criterion, value: number | undefined): boolean | null {
  if (value === undefined || criterion.type === "number") return null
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
  if (criterion.type === "boolean") return isGood(criterion, value) ? criterion.color : OFF_CELL
  if (criterion.type === "scale") return shade(criterion.color, criterion.inverted ? 6 - value : value)
  const [min, max] = numberRange ?? [value, value]
  const level = max === min ? 5 : 1 + Math.round(((value - min) / (max - min)) * 4)
  return shade(criterion.color, level)
}

export function formatNumber(value: number, locale: Locale = "fr"): string {
  return Number.isInteger(value) ? String(value) : locale === "fr" ? value.toFixed(1).replace(".", ",") : value.toFixed(1)
}
