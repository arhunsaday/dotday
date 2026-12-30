import { FontChoice } from "@/components/font-choice"
import { ThemeChoice } from "@/components/theme-choice"
import { T, LanguageSelector } from "@/components/locale"
import { Suspense } from "react"
import { currentUser } from "@clerk/nextjs/server"
import { SignOutButton } from "@clerk/nextjs"
import { Download, LogOut, User } from "lucide-react"
import { CriteriaEditor } from "@/components/criteria-editor"
import { ReminderSettings } from "@/components/reminder-settings"
import { PageSkeleton } from "@/components/skeletons"
import { getContext, getCriteria } from "@/lib/data"

async function SettingsView() {
  const { userId, settings, today } = await getContext()
  const [criteria, user] = await Promise.all([getCriteria(userId), currentUser()])
  const email = user?.primaryEmailAddress?.emailAddress

  return (
    <div className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
      <h1 className="lg:col-span-2 text-2xl font-semibold tracking-tight"><T fr="Réglages" en="Settings" /></h1>
      <section className="flex flex-col gap-2">
        <h2 className="text-[13px] font-medium text-muted-foreground"><T fr="Langue" en="Language" /></h2>
        <LanguageSelector />
        <h2 className="mt-3 text-[13px] font-medium text-muted-foreground"><T fr="Apparence" en="Appearance" /></h2>
        <ThemeChoice />
        <h2 className="mt-3 text-[13px] font-medium text-muted-foreground"><T fr="Police" en="Font" /></h2>
        <FontChoice />
      </section>

      <section className="flex min-w-0 flex-col gap-2 lg:col-start-2 lg:row-start-2 lg:row-span-3">
        <h2 className="text-[13px] font-medium text-muted-foreground"><T fr="Critères" en="Criteria" /></h2>
        <CriteriaEditor criteria={criteria} today={today} />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-[13px] font-medium text-muted-foreground"><T fr="Rappel" en="Reminder" /></h2>
        <ReminderSettings enabled={settings.reminderEnabled} time={settings.reminderTime} />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-[13px] font-medium text-muted-foreground"><T fr="Compte" en="Account" /></h2>
        <div className="divide-y rounded-2xl border bg-card">
          <div className="flex h-13 items-center gap-3 px-3.5">
            <User className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-[15px]">{email}</span>
          </div>
          <a href="/api/export" download className="flex h-13 items-center gap-3 px-3.5 text-[15px] hover:bg-secondary/50">
            <Download className="size-4 text-muted-foreground" aria-hidden="true" />
            <T fr="Exporter en CSV" en="Export CSV" />
          </a>
          <SignOutButton redirectUrl="/sign-in">
            <button type="button" className="flex h-13 w-full items-center gap-3 px-3.5 text-[15px] font-medium text-red-400">
              <LogOut className="size-4" aria-hidden="true" />
              <T fr="Se déconnecter" en="Sign out" />
            </button>
          </SignOutButton>
        </div>
      </section>
    </div>
  )
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SettingsView />
    </Suspense>
  )
}
