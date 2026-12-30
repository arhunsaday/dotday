import { describe, expect, it } from "vitest"
import { cityForDay, applySavedPatch, dayFromPath, dayHref, dayWindow, lastValuesBefore, weekForDay, removeSavedDay } from "@/lib/day-window"
import type { DayEntry } from "@/lib/criteria"

const entry = (day: string, values: Record<string, number>): DayEntry => ({ day, rating: 3, values, note: "", tags: [] })

describe("nearby day window", () => {
  it("includes the previous week, clamps future days, and includes the lookup history", () => {
    expect(dayWindow("2026-12-24", "2026-12-25")).toEqual({from:"2026-10-18",start:"2026-12-17",end:"2026-12-25"})
  })
  it("keeps the canonical today route and rejects future or invalid paths", () => {
    expect(dayHref("2026-12-24", "2026-12-24")).toBe("/")
    expect(dayFromPath("/", "2026-12-24","2026-12-22")).toBe("2026-12-24")
    expect(dayFromPath("/day/2026-12-23", "2026-12-24","2026-12-22")).toBe("2026-12-23")
    expect(dayFromPath("/day/2026-12-25", "2026-12-24","2026-12-22")).toBe("2026-12-22")
    expect(dayFromPath("/year", "2026-12-24","2026-12-22")).toBe("2026-12-22")
  })
  it("uses only values strictly before the chosen day across the 60-day window", () => {
    expect(lastValuesBefore([entry("2026-12-19",{a:1,b:4}), entry("2026-12-23",{a:3}), entry("2026-12-24",{a:5}), entry("2026-10-01",{c:5})],"2026-12-24")).toEqual({a:3,b:4})
  })
  it("updates only the server-confirmed fields, preserving other dates and values", () => {
    const old = [entry("2026-12-20",{a:3}),entry("2026-12-24",{a:3,b:4})]
    const next = applySavedPatch(old,"2026-12-24",{rating:5,values:{a:null,c:2},tags:["walk","walk"]})
    expect(next.find(e=>e.day==="2026-12-24")).toEqual({day:"2026-12-24",rating:5,note:"",tags:["walk"],values:{b:4,c:2}})
    expect(old[1].values).toEqual({a:3,b:4})
    expect(next[0]).toEqual(old[0])
  })
})


it("handles weeks spanning months and removes just one date", () => {
  expect(weekForDay("2027-01-01")).toEqual(["2026-12-28","2026-12-29","2026-12-30","2026-12-31","2027-01-01","2027-01-02","2027-01-03"])
  expect(removeSavedDay([entry("2026-12-20",{}),entry("2026-12-24",{})],"2026-12-24")).toEqual([entry("2026-12-20",{})])
})

describe("daily city", () => {
  const previous = { ...entry("2026-12-31", {}), city: "Strasbourg" }
  const day = "2027-01-01"
  it("only suggests the immediately preceding calendar day across a year boundary", () => {
    expect(cityForDay([previous], day)).toBe("Strasbourg")
    expect(cityForDay([previous], "2027-01-02")).toBeNull()
    expect(cityForDay([previous], "2026-12-30")).toBeNull()
  })
  it("preserves the saved city and respects clearing and existing blank entries", () => {
    const saved = applySavedPatch([previous], day, { city: "Lyon" })
    expect(cityForDay(applySavedPatch(saved, day, { note: "Hi" }), day)).toBe("Lyon")
    const cleared = applySavedPatch(saved, day, { city: null })
    expect(cityForDay(cleared, day)).toBeNull()
    expect(cityForDay(cleared, "2027-01-02")).toBeNull()
    expect(cityForDay([previous, entry(day, {})], day)).toBeNull()
    expect(previous.city).toBe("Strasbourg")
  })
})
