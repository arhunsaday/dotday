import { describe, it, expect } from "vitest"
import { monthRange, monthReport } from "../lib/month"
import { swipeTarget } from "../lib/swipe"
import { isJournalPhoto } from "../lib/photos"
import { mergeDayPatch } from "../lib/day-patch"

describe("month navigation", () => {
  it("handles leap years, Monday starts and year boundaries", () => {
    expect(monthRange("2024-02", "2026-03-02")).toMatchObject({ count: 29, last: "2024-02-29", offset: 3 })
    expect(monthRange("2024-01", "2024-01-05")).toMatchObject({ offset: 0, previous: "2023-12", next: null })
    expect(monthRange("2023-12", "2024-01-05").next).toBe("2024-01")
  })
  it("rejects malformed or future months", () => {
    for (const bad of ["2024-00", "2024-13", "2025-03", ["2023-09"], null])
      expect(monthRange(bad, "2024-11-25").month).toBe("2024-11")
  })
  it("excludes unrated days from averages and avoids cross-month streaks", () => {
    const days = [
      ["2024-01-31", 1],
      ["2024-02-01", null],
      ["2024-02-02", 5],
      ["2024-02-04", 3],
    ] as const
    expect(
      monthReport(
        days.map(([day, rating]) => ({ day, rating, note: "", tags: [], values: {} })),
        "2024-02",
      ),
    ).toEqual({ logged: 3, rated: 2, average: 4, best: 2, good: 1, counts: [0, 0, 1, 0, 1] })
    expect(monthReport([], "2024-01")).toMatchObject({ average: null, best: 0 })
  })
})
it("ignores scrolling, short swipes and attempts to move past today", () => {
  const d = "2024-03-01"
  expect(swipeTarget(d, d, 90, 10)).toBe("2024-02-29")
  expect(swipeTarget("2024-02-29", d, -80, 10)).toBe(d)
  for (const [x, y] of [
    [35, 0],
    [90, 75],
    [-90, 0],
  ])
    expect(swipeTarget(d, d, x, y)).toBeNull()
})
it("limits photo payloads to bounded JPEG data URLs and keeps pending changes", () => {
  for (const bad of [
    "https://example.com",
    "data:image/svg+xml;base64,/9j/2Q==",
    "data:image/jpeg;base64,/9j/AAAA",
    "data:image/jpeg;base64,/9j/" + "A".repeat(128000),
  ])
    expect(isJournalPhoto(bad)).toBe(false)
  const photos = ["data:image/jpeg;base64,/9j/2Q=="]
  expect(mergeDayPatch({ photos }, { note: "ok" }).photos).toEqual(photos)
  expect(mergeDayPatch({ photos }, { photos: [] }).photos).toEqual([])
})

it("recognizes the JPEG end marker for every base64 padding length", () => {
  for (const payload of ["a", "ab", "abc"]) {
    const encoded = btoa("\xff\xd8\xff" + payload + "\xff\xd9")
    expect(isJournalPhoto("data:image/jpeg;base64," + encoded)).toBe(true)
  }
})
