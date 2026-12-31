export type Locale = "fr" | "en"

export function resolveLocale(value: string | null | undefined): Locale {
  return value?.toLowerCase().split(/[-_]/)[0] === "en" ? "en" : "fr"
}

export type Translate = (fr: string, en: string) => string
export function translator(locale: Locale): Translate {
  return (fr, en) => locale === "en" ? en : fr
}

export const intlLocale = (locale: Locale) => locale === "en" ? "en-GB" : "fr-FR"

export const MOOD_EN = ["Rough", "Meh", "Okay", "Good", "Great"] as const
export const TYPE_EN = { scale: "Scale 1–5", boolean: "Yes / no", number: "Number", duration: "Duration", time: "Time", choice: "Choice" } as const
