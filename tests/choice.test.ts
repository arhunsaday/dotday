import { describe, expect, it } from "vitest"
import {
  cellColor,
  defaultChoiceOptions,
  EMPTY_CELL,
  formatCriterionValue,
  isGood,
  nextOptionId,
  optionOf,
  type Criterion,
  type DayEntry,
} from "@/lib/criteria"
import { ratingLinks } from "@/lib/stats"

const quit: Criterion = {
  id: "quit",
  name: "Days I wanted to quit my job",
  type: "choice",
  inverted: false,
  color: "#ef4444",
  unit: null,
  step: 1,
  options: [
    { id: 1, label: "I actually like my job", color: "#ef4444" },
    { id: 2, label: "I need a vacation", color: "#22c55e" },
    { id: 3, label: "Day off", color: "#27272a" },
  ],
}

const entry = (day: string, values: Record<string, number> = {}, rating: number | null = 4): DayEntry => ({
  day,
  rating,
  note: "",
  tags: [],
  values,
})

describe("choice criteria", () => {
  it("starts with two labeled options and stable ids after a deletion", () => {
    const options = defaultChoiceOptions(["Calm", "Busy"])
    expect(options).toHaveLength(2)
    expect(nextOptionId(options.filter((option) => option.id !== 1))).toBe(3)
  })

  it("colours a day with the selected option and stays empty otherwise", () => {
    expect(cellColor("quit", [quit], entry("2026-12-01", { quit: 2 }))).toBe("#22c55e")
    expect(cellColor("quit", [quit], entry("2026-12-01"))).toBe(EMPTY_CELL)
    expect(cellColor("quit", [quit], entry("2026-12-01", { quit: 9 }))).toBe(EMPTY_CELL)
    expect(cellColor("quit", [quit], undefined)).toBe(EMPTY_CELL)
  })

  it("shows the option label and never treats a choice as a good or bad habit", () => {
    expect(optionOf(quit, 1)?.label).toBe("I actually like my job")
    expect(formatCriterionValue(quit, 3)).toBe("Day off")
    expect(isGood(quit, 1)).toBeNull()
    expect(isGood(quit, 3)).toBeNull()
  })

  it("does not invent rating patterns from categorical choices", () => {
    const entries = Array.from({ length: 12 }, (_, i) =>
      entry(`2026-12-${String(i + 1).padStart(2, "0")}`, { quit: (i % 3) + 1 }, i < 6 ? 5 : 2),
    )
    expect(ratingLinks(entries, [quit])).toEqual([])
  })
})
