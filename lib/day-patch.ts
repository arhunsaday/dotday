export type DayPatch = {
  rating?: number | null
  city?: string | null
  note?: string
  photos?: string[]
  tags?: string[]
  values?: Record<string, number | null>
}

/** New changes win; preserve failed changes to unrelated criteria. */
export function mergeDayPatch(previous: DayPatch, next: DayPatch): DayPatch {
  return {
    ...previous,
    ...next,
    ...((previous.values || next.values) && { values: { ...previous.values, ...next.values } }),
  }
}
