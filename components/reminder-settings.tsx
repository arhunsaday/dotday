"use client"

import { useLocale } from "@/components/locale"

import { useState, useSyncExternalStore, useTransition } from "react"
import { Bell } from "lucide-react"
import { toast } from "sonner"
import { deletePushSubscription, savePushSubscription, sendTestNotification, updateReminder } from "@/app/actions"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type Support = "checking" | "ok" | "install" | "unsupported" | "denied"

function base64ToBytes(base64: string) {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/")
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0))
}

const noop = () => () => {}

function detectSupport(): Support {
  const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent)
  const standalone = window.matchMedia("(display-mode: standalone)").matches
  if (isIos && !standalone) return "install"
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported"
  if (Notification.permission === "denied") return "denied"
  return "ok"
}

export function ReminderSettings({ enabled: initialEnabled, time: initialTime }: { enabled: boolean; time: string }) {
  const { t } = useLocale()
  const [enabled, setEnabled] = useState(initialEnabled)
  const [time, setTime] = useState(initialTime)
  const detected = useSyncExternalStore(noop, detectSupport, () => "checking" as Support)
  const [denied, setDenied] = useState(false)
  const support: Support = denied ? "denied" : detected
  const [pending, startTransition] = useTransition()

  async function subscribe() {
    const permission = await Notification.requestPermission()
    if (permission !== "granted") {
      setDenied(permission === "denied")
      throw new Error("permission")
    }
    const registration = await navigator.serviceWorker.ready
    const subscription =
      (await registration.pushManager.getSubscription()) ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64ToBytes(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!),
      }))
    await savePushSubscription(subscription.toJSON())
  }

  function toggle() {
    const next = !enabled
    startTransition(async () => {
      try {
        if (next) {
          await subscribe()
        } else {
          const registration = await navigator.serviceWorker.ready
          const subscription = await registration.pushManager.getSubscription()
          if (subscription) {
            await deletePushSubscription(subscription.endpoint)
            await subscription.unsubscribe()
          }
        }
        await updateReminder({ enabled: next, time })
        setEnabled(next)
      } catch {
        toast.error(next ? t("Notifications refusées sur cet appareil.", "Notifications denied on this device.") : t("Impossible de désactiver le rappel.", "Could not disable the reminder."))
      }
    })
  }

  function changeTime(value: string) {
    setTime(value)
    if (!value) return
    startTransition(async () => {
      try {
        await updateReminder({ enabled, time: value })
      } catch {
        toast.error(t("Impossible d'enregistrer l'heure.", "Could not save the time."))
      }
    })
  }

  function test() {
    startTransition(async () => {
      const { sent } = await sendTestNotification()
      if (sent === 0) toast.error(t("Aucun appareil abonné. Désactive puis réactive le rappel.", "No subscribed device. Turn the reminder off and on again."))
    })
  }

  const blocked = support === "install" || support === "unsupported" || support === "denied"

  return (
    <div className="divide-y rounded-2xl border bg-card">
      <div className="flex h-13 items-center justify-between gap-3 px-3.5">
        <span className="flex items-center gap-2.5 text-[15px]">
          <Bell className="size-4" aria-hidden="true" />
          {t("Rappel quotidien", "Daily reminder")}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label={t("Rappel quotidien", "Daily reminder")}
          disabled={pending || support === "checking" || (blocked && !enabled)}
          onClick={toggle}
          className={cn(
            "flex h-7 w-12 shrink-0 rounded-full p-0.5 transition-colors disabled:opacity-40",
            enabled ? "justify-end bg-emerald-500" : "justify-start bg-zinc-700",
          )}
        >
          <span className="size-6 rounded-full bg-zinc-50 shadow-sm" />
        </button>
      </div>
      <div className={cn("flex h-13 items-center justify-between gap-3 px-3.5", !enabled && "opacity-40")}>
        <label htmlFor="reminder-time" className="text-[15px]">
          {t("Heure", "Time")}
        </label>
        <div className="flex items-center gap-2">
          {enabled && (
            <Button variant="ghost" size="sm" onClick={test} disabled={pending || blocked}>
              {t("Tester", "Test")}
            </Button>
          )}
          <input
            id="reminder-time"
            type="time"
            step={900}
            value={time}
            disabled={!enabled}
            onChange={(e) => changeTime(e.target.value)}
            className="h-9 rounded-lg border border-zinc-700 bg-background px-2.5 font-mono text-sm [color-scheme:dark]"
          />
        </div>
      </div>
      {blocked && (
        <p className="px-3.5 py-3 text-[13px] text-muted-foreground">
          {support === "install" &&
            t("Sur iPhone, ajoute d'abord Dotday à l'écran d'accueil (Partager, puis Sur l'écran d'accueil) et ouvre-le depuis l'icône.", "On iPhone, add Dotday to your Home Screen (Share, then Add to Home Screen) and open it from its icon.")}
          {support === "unsupported" && t("Ce navigateur ne gère pas les notifications.", "This browser does not support notifications.")}
          {support === "denied" && t("Les notifications sont bloquées pour Dotday dans les réglages du navigateur.", "Dotday notifications are blocked in your browser settings.")}
        </p>
      )}
    </div>
  )
}
