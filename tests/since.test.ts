import { expect, it } from "vitest"
import { calendarDate } from "../lib/day"
import { changeList, daysSince, ordered, type List, type Item } from "../lib/since"

const today = "2026-03-30"
const item: Item = { id: "a", name: " Coiffeur ", group: "", icon: "scissors", dates: [] }
const empty: List = { items: [], oldest: false }
const list = changeList(empty, { kind: "save", item }, today)
it("uses civil midnight even before the journal's 4am cutoff", () => {
  const instant = new Date("2026-03-29T22:05Z")
  expect(calendarDate(instant, "Europe/Paris")).toBe(today)
  expect(calendarDate(instant, "America/New_York")).toBe("2026-03-29")
  expect(daysSince("2026-03-29", today)).toBe(1)
  expect(daysSince("2026-10-25", "2026-10-26")).toBe(1)
  expect(daysSince("2024-02-28", "2024-03-01")).toBe(2)
})
it("creates no occurrence by default and makes done and undo idempotent", () => {
  expect(list.items[0].dates).toEqual([])
  const done = { kind: "done", id: "a", day: today } as const
  const undo = { ...done, kind: "undo" } as const
  const updated = changeList(list, done, today)
  expect(changeList(updated, done, today)).toBe(updated)
  const restored = changeList(updated, undo, today)
  expect(restored).toEqual(list)
  expect(changeList(restored, undo, today)).toBe(restored)
})
it("restores the prior date, deduplicates edits and preserves other items", () => {
  const edited = changeList(
    list,
    { kind: "save", item: { ...item, dates: ["2026-01-20", today, "2026-01-20"] } },
    today,
  )
  const restored = changeList(edited, { kind: "undo", id: "a", day: today }, today)
  expect(restored.items[0].dates).toEqual(["2026-01-20"])
  const both = changeList(restored, { kind: "save", item: { ...item, id: "b", group: "Auto" } }, today)
  expect(ordered({ ...both, oldest: true })[0].id).toBe("b")
  expect(both.items[0].id).toBe("a")
  const moved = changeList(both, { kind: "move", id: "a", delta: 1 }, today)
  expect(moved.items[0].group).toBe("Auto")
  expect(changeList(moved, { kind: "delete", id: "b" }, today)).toEqual(restored)
})
it("rejects future or impossible dates", () => {
  for (const date of ["2026-02-29", "2026-04-01"])
    expect(() => changeList(empty, { kind: "save", item: { ...item, dates: [date] } }, today)).toThrow()
})
