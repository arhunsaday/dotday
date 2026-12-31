"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { renamedTags } from "@/lib/tags"
import { DayEditor } from "@/components/day-editor"
import type { Criterion, DayEntry } from "@/lib/criteria"
import type { DayPatch } from "@/lib/day-patch"
import { streak } from "@/lib/stats"
import { DAY_WINDOW_TTL, applySavedPatch, dayFromPath, dayHref, dayWindow, lastValuesBefore, removeSavedDay } from "@/lib/day-window"

type Props = {
  initialDay: string
  today: string
  criteria: Criterion[]
  initialEntries: DayEntry[]
  initialTags: string[]
  initialLoggedDays: string[]
}

/**
 * A short, authenticated in-memory window of nearby dates. Next's native history
 * integration keeps back/forward and deep links working without fetching the same
 * overlapping data on every tap. Beyond the window/TTL, use a real server navigation.
 */
export function DayNavigator({ initialDay, today, criteria, initialEntries, initialTags, initialLoggedDays }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const windowRange = dayWindow(initialDay, today)
  const requested = dayFromPath(pathname, today, initialDay)
  const day = requested >= windowRange.start && requested <= windowRange.end ? requested : initialDay
  const [entries, setEntries] = useState(initialEntries)
  const [recentTags, setTags] = useState(initialTags)
  const [loggedDays, setLoggedDays] = useState(initialLoggedDays)
  const loadedAt = useRef(0)

  useEffect(() => {
    loadedAt.current = Date.now()
  }, [])

  function navigate(target: string) {
    const href = dayHref(target, today)
    const fresh = Date.now() - loadedAt.current < DAY_WINDOW_TTL
    if (fresh && target >= windowRange.start && target <= windowRange.end) {
      window.history.pushState(null, "", href)
    } else {
      router.push(href, { scroll: false })
    }
  }

  function recordDeleted() {
    setEntries(previous => removeSavedDay(previous, day))
    setLoggedDays(previous => previous.filter(value => value !== day))
  }

  function recordSaved(patch: DayPatch) {
    setEntries(previous => applySavedPatch(previous, day, patch))
    setLoggedDays(previous => previous.includes(day) ? previous : [...previous, day])
    if (patch.tags) setTags(previous => [...new Set([...patch.tags!, ...previous])].slice(0, 12))
  }

  return <DayEditor key={day} day={day} today={today} criteria={criteria}
    entry={entries.find(e => e.day === day) ?? null}
    recentTags={recentTags}
    onTagRenamed={(from, to) => {
      setTags(previous => renamedTags(previous, from, to))
      setEntries(previous => previous.map(entry => ({
        ...entry, tags: renamedTags(entry.tags, from, to),
      })))
    }}
    lastValues={lastValuesBefore(entries, day)}
    streak={streak(new Set(loggedDays), today).current}
    onDayNavigate={navigate}
    weekEntries={entries}
    onSaved={recordSaved}
    onDeleted={recordDeleted} />
}
