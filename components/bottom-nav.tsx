"use client"

import { useLocale } from "@/components/locale"
import { Logo } from "@/components/logo"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { History, CalendarRange, CalendarDays, Grid3x3, SlidersHorizontal, TrendingUp } from "lucide-react"
import { cn } from "@/lib/utils"

const ITEMS = [
  { href: "/", fr: "Aujourd'hui", en: "Today", icon: CalendarDays, match: (p: string) => p === "/" || p.startsWith("/day") },
  { href: "/month", fr: "Mois", en: "Month", icon: CalendarRange, match: (p: string) => p.startsWith("/month") },
  { href: "/year", fr: "Année", en: "Year", icon: Grid3x3, match: (p: string) => p.startsWith("/year") },
  { href: "/stats", fr: "Tendances", en: "Trends", icon: TrendingUp, match: (p: string) => p.startsWith("/stats") },
  { href: "/since", fr: "Depuis", en: "Since", icon: History, match: (p: string) => p === "/since" },
  { href: "/settings", fr: "Réglages", en: "Settings", icon: SlidersHorizontal, match: (p: string) => p.startsWith("/settings") },
]

export function BottomNav() {
  return <NavBar pathname={usePathname()} />
}

export function NavBar({ pathname }: { pathname: string | null }) {
  const { t } = useLocale()
  return (
    <nav
      aria-label={t("Navigation", "Navigation")}
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:top-0 lg:bottom-auto lg:border-t-0 lg:border-b lg:pb-0"
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-6 px-1 lg:flex lg:h-18 lg:max-w-5xl lg:items-center lg:gap-2 lg:px-10">
        <Link href="/" className="mr-auto hidden items-center gap-2 text-xl font-semibold tracking-tight lg:flex">
          <Logo className="size-7" /> Dotday
        </Link>
        {ITEMS.map(({ href, fr, en, icon: Icon, match }) => {
          const active = pathname !== null && match(pathname)
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center gap-1 text-[10px] sm:text-[11px] font-medium text-muted-foreground transition-colors lg:flex-row lg:gap-2 lg:rounded-xl lg:px-3 lg:py-3 lg:text-sm lg:hover:bg-secondary/60",
                active && "font-semibold text-foreground lg:bg-secondary",
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-full max-w-13 lg:size-auto items-center justify-center rounded-full transition-colors",
                  active && "bg-secondary",
                )}
              >
                <Icon className="size-[18px]" />
              </span>
              {href === "/" || href === "/stats" ? (<>
                <span className="sm:hidden">{href === "/" ? t("Jour", "Today") : "Stats"}</span>
                <span className="hidden sm:inline">{t(fr, en)}</span>
              </>) : t(fr, en)}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
