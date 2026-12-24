import { describe, expect, it } from "vitest"
import { resolveLocale, translator } from "@/lib/locale"
import { formatNumber } from "@/lib/criteria"
import { mergeDayPatch } from "@/lib/day-patch"

describe("locale", () => {
  it("selects English only for English browser locales, otherwise French", () => {
    expect(resolveLocale("en-US")).toBe("en")
    expect(resolveLocale("FR-fr")).toBe("fr")
    expect(resolveLocale("de-DE")).toBe("fr")
    expect(translator("en")("Réglages", "Settings")).toBe("Settings")
    expect(formatNumber(1.5, "fr")).toBe("1,5")
    expect(formatNumber(1.5, "en")).toBe("1.5")
  })
})
describe("autosave retries", () => {
  it("preserves unrelated edits and lets newer edits override failures", () => {
    expect(mergeDayPatch({rating: 2, note: "old", values: {a: 1, b: 2}}, {rating: null, note: "new", values: {a: null, c: 3}}))
      .toEqual({rating: null, note: "new", values: {a: null, b: 2, c: 3}})
  })
})
