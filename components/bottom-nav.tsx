"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { CalendarDays, Grid3x3, SlidersHorizontal, TrendingUp } from "lucide-react"
import { cn } from "@/lib/utils"

const ITEMS = [
  { href: "/", label: "Aujourd'hui", icon: CalendarDays, match: (p: string) => p === "/" || p.startsWith("/day") },
  { href: "/year", label: "Année", icon: Grid3x3, match: (p: string) => p.startsWith("/year") },
  { href: "/stats", label: "Tendances", icon: TrendingUp, match: (p: string) => p.startsWith("/stats") },
  { href: "/settings", label: "Réglages", icon: SlidersHorizontal, match: (p: string) => p.startsWith("/settings") },
]

export function BottomNav() {
  return <NavBar pathname={usePathname()} />
}

export function NavBar({ pathname }: { pathname: string | null }) {
  return (
    <nav
      aria-label="Navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg"
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-4 px-2">
        {ITEMS.map(({ href, label, icon: Icon, match }) => {
          const active = pathname !== null && match(pathname)
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors",
                active && "font-semibold text-foreground",
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-13 items-center justify-center rounded-full transition-colors",
                  active && "bg-secondary",
                )}
              >
                <Icon className="size-[18px]" />
              </span>
              {label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
