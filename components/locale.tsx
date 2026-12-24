"use client"

import { useEffect, useSyncExternalStore } from "react"
import { formatNumber } from "@/lib/criteria"
import { resolveLocale, translator, type Locale } from "@/lib/locale"

const KEY = "dotday-language"
const CHANGE = "dotday-language-change"
let temporary: Locale | null = null

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE, onChange)
  window.addEventListener("storage", onChange)
  return () => {
    window.removeEventListener(CHANGE, onChange)
    window.removeEventListener("storage", onChange)
  }
}

function snapshot(): Locale {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === "fr" || saved === "en") return saved
  } catch { /* private browsing can disable storage */ }
  return temporary ?? resolveLocale(navigator.language)
}

export function useLocale() {
  const locale = useSyncExternalStore(subscribe, snapshot, () => "fr" as Locale)
  return { locale, t: translator(locale) }
}

export function LanguageSync() {
  const { locale } = useLocale()
  useEffect(() => { document.documentElement.lang = locale }, [locale])
  return null
}

function changeLocale(locale: Locale) {
  temporary = locale
  try { localStorage.setItem(KEY, locale) } catch { /* use temporary choice */ }
  window.dispatchEvent(new Event(CHANGE))
}

export function LanguageSelector() {
  const { locale, t } = useLocale()
  return (
    <div role="group" aria-label={t("Langue", "Language")} className="flex items-center gap-1 rounded-xl border bg-card p-1">
      {(["fr", "en"] as const).map((lang) => (
        <button key={lang} type="button" aria-pressed={locale === lang} onClick={() => changeLocale(lang)}
          className={`min-h-10 flex-1 rounded-lg px-4 text-sm font-medium ${locale === lang ? "bg-secondary text-foreground" : "text-muted-foreground"}`}>
          {lang === "fr" ? "Français" : "English"}
        </button>
      ))}
    </div>
  )
}

// Server components can keep their data fetching on the server.
export function T({ fr, en }: { fr: string; en: string }) {
  const { t } = useLocale()
  return t(fr, en)
}

export function LocalNumber({ value }: { value: number }) {
  const { locale } = useLocale()
  return formatNumber(value, locale)
}
