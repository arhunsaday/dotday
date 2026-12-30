"use client"

import { useEffect, useSyncExternalStore } from "react"
import { useLocale } from "./locale"

const key = "dotday-typeface"
let fallback = "geist"

function subscribe(update: () => void) {
  window.addEventListener(key, update)
  window.addEventListener("storage", update)
  return () => {
    window.removeEventListener(key, update)
    window.removeEventListener("storage", update)
  }
}

function snapshot() {
  try {
    return localStorage.getItem(key) === "nunito" ? "nunito" : "geist"
  } catch {
    return fallback
  }
}

function useFont() {
  return useSyncExternalStore(subscribe, snapshot, () => "geist")
}

export function FontSync() {
  const font = useFont()
  useEffect(() => { document.documentElement.dataset.typeface = font }, [font])
  return null
}

export function FontChoice() {
  const active = useFont()
  const { t } = useLocale()
  return (
    <div role="group" aria-label={t("Police", "Font")} className="flex gap-1 rounded-xl border bg-card p-1">
      {(["geist", "nunito"] as const).map(font => (
        <button key={font} type="button" aria-pressed={font === active}
          style={{ fontFamily: font === "geist" ? "var(--font-geist-sans)" : "var(--font-nunito)" }}
          className="min-h-10 flex-1 rounded-lg text-sm font-medium text-muted-foreground aria-pressed:bg-secondary aria-pressed:text-foreground"
          onClick={() => {
            fallback = font
            try { localStorage.setItem(key, font) } catch { /* Keep this session's selection. */ }
            window.dispatchEvent(new Event(key))
          }}>
          {font === "geist" ? "Geist" : "Nunito"}
        </button>
      ))}
    </div>
  )
}
