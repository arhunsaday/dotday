import { describe, expect, it } from "vitest"
import { addDays, dayInZone, isValidDay } from "@/lib/day"
import { cellColor, isGood, OFF_CELL, type Criterion, type DayEntry } from "@/lib/criteria"
import { ratingLinks, streak, weekdayRatings } from "@/lib/stats"
import { isReminderDue } from "@/lib/reminders"

const gym: Criterion = { id: "gym", name: "Salle", type: "boolean", inverted: false, color: "#fb923c", unit: null, step: 1 }
const alcohol: Criterion = { ...gym, id: "alc", name: "Alcool", inverted: true, color: "#f472b6" }
const entry = (day: string, rating: number | null, values: Record<string, number> = {}): DayEntry => ({
  day,
  rating,
  note: "",
  tags: [],
  values,
})

describe("day boundary", () => {
  it("counts 1 am in Paris as the evening before", () => {
    expect(dayInZone(new Date("2026-12-20T00:30:00Z"), "Europe/Paris")).toBe("2026-12-19")
  })
  it("switches to the new day at 4 am local time", () => {
    expect(dayInZone(new Date("2026-12-20T03:00:00Z"), "Europe/Paris")).toBe("2026-12-20")
  })
  it("uses the user's own zone", () => {
    expect(dayInZone(new Date("2026-12-20T10:00:00Z"), "America/Los_Angeles")).toBe("2026-12-19")
  })
  it("rejects impossible dates and crosses month ends", () => {
    expect(isValidDay("2026-02-30")).toBe(false)
    expect(isValidDay("2026-02-28")).toBe(true)
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01")
  })
})

describe("criteria", () => {
  it("treats no alcohol as the good outcome of an inverted criterion", () => {
    expect(isGood(alcohol, 0)).toBe(true)
    expect(isGood(alcohol, 1)).toBe(false)
  })
  it("colours an untouched yes/no criterion as no once the day has an entry", () => {
    expect(cellColor("gym", [gym], entry("2026-12-01", 4))).toBe(OFF_CELL)
    expect(cellColor("alc", [alcohol], entry("2026-12-01", 4))).toBe(alcohol.color)
  })
})

describe("streak", () => {
  it("keeps the current streak alive while today is still empty", () => {
    const days = new Set(["2026-12-17", "2026-12-18", "2026-12-19"])
    expect(streak(days, "2026-12-20")).toEqual({ current: 3, best: 3 })
  })
  it("finds the best run across a gap", () => {
    const days = new Set(["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-04", "2026-12-19", "2026-12-20"])
    expect(streak(days, "2026-12-20")).toEqual({ current: 2, best: 4 })
  })
  it("is zero when yesterday was missed", () => {
    expect(streak(new Set(["2026-12-10"]), "2026-12-20").current).toBe(0)
  })
})

describe("rating links", () => {
  it("measures the rating gap on gym days and skips thin data", () => {
    const entries = [
      ...Array.from({ length: 5 }, (_, i) => entry(`2026-12-0${i + 1}`, 5, { gym: 1 })),
      ...Array.from({ length: 5 }, (_, i) => entry(`2026-11-1${i}`, 3)),
    ]
    const [link] = ratingLinks(entries, [gym])
    expect(link.diff).toBe(2)
    expect(ratingLinks(entries.slice(0, 7), [gym])).toEqual([])
  })
})

describe("reminders", () => {
  const base = { timezone: "Europe/Paris", reminderTime: "21:30", lastReminderOn: null, loggedToday: false }
  it("fires once the time has passed", () => {
    expect(isReminderDue({ ...base, now: new Date("2026-12-20T20:45:00Z") })).toBe(true)
    expect(isReminderDue({ ...base, now: new Date("2026-12-20T20:15:00Z") })).toBe(false)
  })
  it("stays quiet when the day is logged or already reminded", () => {
    const now = new Date("2026-12-20T20:45:00Z")
    expect(isReminderDue({ ...base, now, loggedToday: true })).toBe(false)
    expect(isReminderDue({ ...base, now, lastReminderOn: "2026-12-20" })).toBe(false)
  })
  it("handles a reminder set after midnight", () => {
    const late = { ...base, reminderTime: "00:30" }
    expect(isReminderDue({ ...late, now: new Date("2026-12-20T21:00:00Z") })).toBe(false)
    expect(isReminderDue({ ...late, now: new Date("2026-12-20T23:45:00Z") })).toBe(true)
  })
})


describe("day boundary across DST", () => {
  it("uses local 4 am on the spring transition", () => {
    expect(dayInZone(new Date("2026-03-29T02:00:00Z"), "Europe/Paris")).toBe("2026-03-29")
    expect(dayInZone(new Date("2026-03-29T01:59:00Z"), "Europe/Paris")).toBe("2026-03-28")
  })
  it("uses local 4 am on the autumn transition", () => {
    expect(dayInZone(new Date("2026-10-25T02:59:00Z"), "Europe/Paris")).toBe("2026-10-24")
    expect(dayInZone(new Date("2026-10-25T03:00:00Z"), "Europe/Paris")).toBe("2026-10-25")
  })
})


it("weekday ratings ignore missing ratings, future dates and dates outside the window", () => {
  const stats = weekdayRatings([
    entry("2026-12-21", 4), entry("2026-12-14", 2), entry("2026-12-22", null),
    entry("2026-12-25", 5), entry("2026-07-06", 1),
  ],"2026-12-24")
  expect(stats[0]).toEqual({weekday:0,count:2,average:3})
  expect(stats[1]).toEqual({weekday:1,count:0,average:null})
  expect(stats[4]).toEqual({weekday:4,count:0,average:null})
})
