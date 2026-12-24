import { dayKey, daysInMonth } from "./day"
import { MOODS, type DayEntry } from "./criteria"
import { intlLocale, MOOD_EN, translator, type Locale } from "./locale"

export type PosterTheme = "dark" | "light"
export type YearPoster = {
  year: number
  today: string
  ratings: Record<string, number>
  count: number
}

/** Deliberately project only the dated mood scores. No notes, tags, names, IDs or criterion values. */
export function yearPosterData(year: number, today: string, entries: readonly DayEntry[]): YearPoster {
  const valid = new Set(Array.from({ length: 12 }, (_, month) =>
    Array.from({ length: daysInMonth(year, month) }, (_, day) => dayKey(year, month, day + 1))
  ).flat())
  const ratings: Record<string, number> = {}
  for (const entry of entries) {
    if (valid.has(entry.day) && entry.day <= today && entry.rating !== null &&
        Number.isInteger(entry.rating) && entry.rating >= 1 && entry.rating <= 5) ratings[entry.day] = entry.rating
  }
  return { year, today, ratings, count: Object.keys(ratings).length }
}

export const POSTER_WIDTH = 1080
export const POSTER_HEIGHT = 1440

/** Create an entirely local poster. Canvas is never uploaded or persisted. */
export async function makeYearPoster(data: YearPoster, locale: Locale, theme: PosterTheme): Promise<Blob> {
  const canvas = document.createElement("canvas")
  canvas.width = POSTER_WIDTH
  canvas.height = POSTER_HEIGHT
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas unavailable")
  const t = translator(locale)
  const dark = theme === "dark"
  const bg = dark ? "#09090b" : "#f8f6f0"
  const ink = dark ? "#fafafa" : "#252525"
  const muted = dark ? "#a1a1aa" : "#686861"
  const empty = dark ? "#27272a" : "#e4e0d7"
  const future = dark ? "#141416" : "#efede6"
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  function box(x: number, y: number, w: number, h: number, radius: number, color: string) {
    ctx!.fillStyle = color
    ctx!.beginPath()
    ctx!.roundRect(x, y, w, h, radius)
    ctx!.fill()
  }
  function text(value: string, x: number, y: number, size: number, color: string, weight = 500, align: CanvasTextAlign = "left") {
    ctx!.fillStyle = color
    ctx!.font = `${weight} ${size}px -apple-system, BlinkMacSystemFont, Arial, sans-serif`
    ctx!.textAlign = align
    ctx!.textBaseline = "alphabetic"
    ctx!.fillText(value, x, y)
  }

  const logo = ["#e11d48","#f97316","#eab308","#22c55e","#06b6d4","#818cf8","#f472b6",dark?"#fafafa":"#3f3f46",dark?"#3f3f46":"#b9b6ad"]
  logo.forEach((color, i) => box(85 + i % 3 * 19, 45 + Math.floor(i / 3) * 19, 15, 15, 4, color))
  text("Dotday", 152, 83, 34, ink, 700)
  text(t("UNE COULEUR PAR JOUR", "ONE COLOR A DAY"), 995, 81, 21, muted, 600, "right")
  text(String(data.year), 82, 193, 108, ink, 700)
  text(t("MON ANNÉE EN COULEURS", "MY YEAR IN PIXELS"), 995, 164, 23, muted, 600, "right")
  text(t(`${data.count} jours notés`, `${data.count} rated days`), 995, 198, 29, ink, 600, "right")

  const left = 130, top = 255, cellW = 67, cellH = 26, gapX = 5, gapY = 4
  const monthFormat = new Intl.DateTimeFormat(intlLocale(locale), { month: "short", timeZone: "UTC" })
  for (let month = 0; month < 12; month++) {
    text(monthFormat.format(new Date(Date.UTC(data.year, month, 1))).replace(/\.$/, "").toUpperCase(),
      left + month * (cellW + gapX) + cellW / 2, top - 15, 20, muted, 600, "center")
    for (let day = 1; day <= daysInMonth(data.year, month); day++) {
      const key = dayKey(data.year, month, day)
      const rating = data.ratings[key]
      const color = key > data.today ? future : rating ? MOODS[rating - 1].color : empty
      box(left + month * (cellW + gapX), top + (day - 1) * (cellH + gapY), cellW, cellH, 5, color)
    }
  }
  for (const day of [1, 5, 10, 15, 20, 25, 30, 31]) {
    text(String(day), 111, top + (day - 1) * (cellH + gapY) + 22, 21, muted, 500, "right")
  }
  const legendY = 1240
  text(t("LES COULEURS", "THE COLORS"), 85, legendY, 20, muted, 600)
  const moods = [...MOODS.map(m => ({ color: m.color, label: t(m.label, MOOD_EN[m.value - 1]) })), { color: empty, label: t("Vide", "Empty") }]
  moods.forEach((m, i) => {
    const x = 85 + i * 155
    box(x, legendY + 25, 27, 27, 6, m.color)
    text(m.label, x + 36, legendY + 47, 21, ink, 500)
  })
  ctx.strokeStyle = empty
  ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(85, 1330); ctx.lineTo(995, 1330); ctx.stroke()
  text(t(`${data.year}, une journée à la fois.`, `${data.year}, one day at a time.`), 85, 1382, 26, muted, 500)
  text("dotday.arhun.fr", 995, 1382, 24, muted, 500, "right")

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("PNG encoding failed")), "image/png")
  })
}
