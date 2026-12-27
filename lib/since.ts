import { isValidDay } from "./day"

export const icons = [
  "scissors",
  "car",
  "house",
  "phone",
  "plant",
  "heart",
  "paw",
  "bike",
  "brush",
  "book",
  "tool",
  "star",
] as const
export type Item = { id: string; name: string; icon: (typeof icons)[number]; group: string; dates: string[] }
export type List = { items: Item[]; oldest: boolean }
export type Change =
  | { kind: "save"; item: Item }
  | { kind: "done" | "undo"; id: string; day: string }
  | { kind: "delete"; id: string }
  | { kind: "sort"; oldest: boolean }
  | { kind: "move"; id: string; delta: -1 | 1 }

// Both values are already local date labels. Their ordinal difference ignores DST.
export function daysSince(date: string, today: string) {
  return Math.max(0, (Date.parse(today) - Date.parse(date)) / 86400000)
}

export function ordered({ items, oldest }: List) {
  if (!oldest) return items
  return [...items].sort((a, b) => (a.dates[0] ?? "").localeCompare(b.dates[0] ?? ""))
}

export function changeList(list: List, change: Change, today: string): List {
  if (change.kind === "sort") return { ...list, oldest: change.oldest }
  const items = [...list.items]
  const id = change.kind === "save" ? change.item.id : change.id
  const index = items.findIndex((item) => item.id === id)
  const current = items[index]
  if (change.kind === "save") {
    const item = change.item
    if (
      !item.name.trim() ||
      item.dates.some((d) => !isValidDay(d) || d < "1900-01-01" || (d > today && !current?.dates.includes(d)))
    )
      throw Error("Invalid item")
    const next = {
      ...item,
      name: item.name.trim(),
      group: item.group.trim(),
      dates: [...new Set(item.dates)].sort().reverse(),
    }
    if (current) items[index] = next
    else items.push(next)
  } else {
    if (!current) return list
    switch (change.kind) {
      case "delete":
        items.splice(index, 1)
        break
      case "move": {
        const target = index + change.delta
        if (!items[target]) return list
        items[index] = items[target]
        items[target] = current
        break
      }
      case "done":
        if (change.day !== today || current.dates.includes(change.day)) return list
        items[index] = { ...current, dates: [change.day, ...current.dates].sort().reverse() }
        break
      case "undo":
        if (!current.dates.includes(change.day)) return list
        items[index] = { ...current, dates: current.dates.filter((d) => d !== change.day) }
        break
    }
  }
  return { ...list, items, oldest: change.kind === "move" ? false : list.oldest }
}
