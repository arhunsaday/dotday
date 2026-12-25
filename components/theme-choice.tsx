"use client"

import { useTheme } from "next-themes"
import { useLocale } from "./locale"

export function ThemeChoice() {
  const { theme, setTheme } = useTheme()
  const { t } = useLocale()
  return (
    <div
      className="flex items-center gap-1 rounded-xl border bg-card p-1"
      role="group"
      aria-label={t("Apparence", "Appearance")}
    >
      {["light", "dark", "system"].map((id, i) => (
        <button
          key={id}
          type="button"
          className="min-h-10 flex-1 rounded-lg text-sm font-medium text-muted-foreground aria-pressed:bg-secondary aria-pressed:text-foreground"
          aria-pressed={theme === id}
          suppressHydrationWarning
          onClick={() => setTheme(id)}
        >
          {[t("Clair", "Light"), t("Sombre", "Dark"), t("Système", "System")][i]}
        </button>
      ))}
    </div>
  )
}
