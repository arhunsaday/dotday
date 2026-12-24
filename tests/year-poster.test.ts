import { describe, expect, it } from "vitest"
import { yearPosterData } from "@/lib/year-poster"
import type { DayEntry } from "@/lib/criteria"

const entry = (day:string,rating:number|null):DayEntry => ({day,rating,note:"SECRET",tags:["private"],values:{health:4}})

describe("year poster privacy", () => {
  it("only exposes valid dated mood scores and excludes future, invalid and other-year ratings", () => {
    const data=yearPosterData(2028,"2028-03-01",[
      entry("2028-02-29",5),entry("2028-03-01",2),entry("2028-03-02",3),entry("2028-02-30",4),
      entry("2028-02-28",null),entry("2028-01-01",7),entry("2027-12-31",1),
    ])
    expect(data.ratings).toEqual({"2028-02-29":5,"2028-03-01":2})
    expect(data.count).toBe(2)
    expect(JSON.stringify(data)).not.toMatch(/SECRET|private|health/)
  })
})
