"use client"

import { useCallback, useEffect, useRef, useState, useTransition } from "react"
import { Bell, Clock, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { deletePushSubscription, savePushSubscription, sendTestNotification, updateReminder } from "@/app/actions"
import { useLocale } from "@/components/locale"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { initialPushSupport, registrationPushSupport, type PushCapabilities, type PushSupport } from "@/lib/push-support"

function base64ToBytes(base64: string) {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/")
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0))
}

function capabilities(): PushCapabilities {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  const standalone = window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  return {
    ios, standalone,
    secure: window.isSecureContext,
    serviceWorker: "serviceWorker" in navigator,
    permission: typeof Notification === "undefined" ? undefined : Notification.permission,
  }
}

async function activeRegistration(): Promise<ServiceWorkerRegistration> {
  const registration = await navigator.serviceWorker.getRegistration("/") ??
    await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" })
  if (registration.active) return registration
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Service worker not ready")), 7000)
      }),
    ])
  } finally { if (timer) clearTimeout(timer) }
}

export function ReminderSettings({ enabled: initialEnabled, time: initialTime }: { enabled: boolean; time: string }) {
  const { t } = useLocale()
  const [enabled, setEnabled] = useState(initialEnabled)
  const [time, setTime] = useState(initialTime)
  const [support, setSupport] = useState<PushSupport>("checking")
  const [subscribed, setSubscribed] = useState(false)
  const [pending, startTransition] = useTransition()
  const registration = useRef<ServiceWorkerRegistration | null>(null)
  const key = useRef<Uint8Array<ArrayBuffer> | null>(null)
  const checkSequence = useRef(0)

  const check = useCallback(async () => {
    const sequence = ++checkSequence.current
    const cap = capabilities()
    const blocked = initialPushSupport(cap)
    const update = (status: PushSupport) => { if (sequence === checkSequence.current) setSupport(status) }
    if (blocked) {
      registration.current = null
      update(blocked)
      return
    }
    try {
      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
      if (!publicKey) { update("configuration"); return }
      const bytes = base64ToBytes(publicKey)
      if (bytes.length !== 65) { update("configuration"); return }
      const reg = await activeRegistration()
      const current = capabilities()
      const support = registrationPushSupport(current, !!reg.pushManager)
      if (sequence !== checkSequence.current) return
      registration.current = support === "ready" ? reg : null
      key.current = bytes
      if (support === "ready") {
        const existing = await reg.pushManager.getSubscription()
        if (sequence !== checkSequence.current) return
        setSubscribed(!!existing)
      } else {
        setSubscribed(false)
      }
      update(support)
    } catch {
      const current = capabilities()
      update(current.ios && !current.standalone ? "install" : "unavailable")
    }
  }, [])

  useEffect(() => {
    const sequence = checkSequence
    function refresh() { void check() }
    function onVisibility() { if (document.visibilityState === "visible") refresh() }
    refresh()
    window.addEventListener("focus", refresh)
    document.addEventListener("visibilitychange", onVisibility)
    navigator.serviceWorker?.addEventListener("controllerchange", refresh)
    return () => {
      sequence.current++
      window.removeEventListener("focus", refresh)
      document.removeEventListener("visibilitychange", onVisibility)
      navigator.serviceWorker?.removeEventListener("controllerchange", refresh)
    }
  }, [check])

  function activate() {
    const reg = registration.current
    const applicationServerKey = key.current
    if (!reg || !applicationServerKey || support !== "ready") { void check(); return }
    // Call subscribe directly inside the tap event; iOS requires a user gesture.
    let subscriptionPromise: Promise<PushSubscription>
    try {
      subscriptionPromise = reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })
    } catch {
      setSupport("unavailable")
      return
    }
    startTransition(async () => {
      try {
        const subscription = await subscriptionPromise
        await savePushSubscription(subscription.toJSON())
        await updateReminder({ enabled: true, time })
        setEnabled(true)
        setSubscribed(true)
        toast.success(t("Rappels activés sur cet appareil.", "Reminders enabled on this device."))
      } catch {
        const current = capabilities()
        if (current.permission === "denied") setSupport("denied")
        else toast.error(t("Impossible d’activer les rappels. Réessaie.", "Could not enable reminders. Try again."))
        void check()
      }
    })
  }

  function deactivate() {
    startTransition(async () => {
      try {
        const reg = registration.current ?? await navigator.serviceWorker?.getRegistration("/")
        const subscription = await reg?.pushManager?.getSubscription()
        if (subscription) {
          await deletePushSubscription(subscription.endpoint)
          await subscription.unsubscribe()
        }
        await updateReminder({ enabled: false, time })
        setEnabled(false)
        setSubscribed(false)
      } catch {
        toast.error(t("Impossible de désactiver le rappel.", "Could not disable the reminder."))
      }
    })
  }

  function changeTime(value: string) {
    if (!value) return
    const previous = time
    setTime(value)
    startTransition(async () => {
      try { await updateReminder({ enabled, time: value }) }
      catch { setTime(previous); toast.error(t("Impossible d'enregistrer l'heure.", "Could not save the time.")) }
    })
  }

  function test() {
    startTransition(async () => {
      try {
        const { sent } = await sendTestNotification()
        if (sent === 0) toast.error(t("Aucun appareil abonné. Réactive le rappel.", "No subscribed device. Enable the reminder again."))
        else toast.success(t("Notification de test envoyée.", "Test notification sent."))
      } catch {
        toast.error(t("Le test n'a pas pu être envoyé.", "Could not send the test notification."))
      }
    })
  }

  const message: Record<PushSupport, string> = {
    checking: t("Vérification de cet appareil…", "Checking this device…"),
    ready: subscribed ? t("Cet appareil est abonné.", "This device is subscribed.") : t("Active les notifications sur cet appareil.", "Enable notifications on this device."),
    install: t("Sur iPhone, ajoute Dotday à l’écran d’accueil via Safari, avec « Ouvrir comme app web », puis ouvre-le depuis cette icône.", "On iPhone, add Dotday to your Home Screen from Safari with Open as Web App, then open it from its icon."),
    unsupported: t("Les notifications web ne sont pas disponibles ici. Sur iOS, utilise l’app installée (iOS 16.4 ou plus récent).", "Web notifications aren't available here. On iOS, use the installed app (iOS 16.4 or newer)."),
    denied: t("Les notifications sont bloquées. Dans Réglages iOS → Notifications → Dotday, autorise-les, puis reviens ici.", "Notifications are blocked. Allow them in iOS Settings → Notifications → Dotday, then return here."),
    unavailable: t("Le service de notifications n’est pas encore prêt. Vérifie ta connexion et réessaie.", "The notification service isn't ready. Check your connection and try again."),
    configuration: t("Les notifications ne sont pas configurées côté serveur.", "Notifications are not configured on the server."),
  }

  return (
    <div className="rounded-2xl border bg-card">
      <div className="flex min-h-14 items-center justify-between gap-3 px-3.5">
        <span className="flex items-center gap-2.5 text-[15px]"><Bell className="size-4" aria-hidden="true" />{t("Rappel quotidien", "Daily reminder")}</span>
        <button type="button" role="switch" aria-checked={enabled} aria-label={t("Rappel quotidien", "Daily reminder")}
          disabled={pending || (!enabled && support !== "ready")} onClick={enabled ? deactivate : activate}
          className={cn("flex h-7 w-12 shrink-0 rounded-full p-0.5 transition-colors disabled:opacity-40", enabled ? "justify-end bg-emerald-500" : "justify-start bg-zinc-700")}>
          <span className="size-6 rounded-full bg-zinc-50 shadow-sm" />
        </button>
      </div>
      <div className="space-y-2 border-b px-3.5 pb-3">
        <p role="status" className="text-[13px] leading-relaxed text-muted-foreground">{message[support]}</p>
        {enabled && !subscribed && support === "ready" && <Button variant="outline" size="sm" onClick={activate} disabled={pending}>{t("Activer sur cet appareil", "Enable on this device")}</Button>}
        {support !== "ready" && support !== "checking" && (
          <Button variant="ghost" size="sm" disabled={pending} onClick={() => { setSupport("checking"); void check() }}>
            <RefreshCw className="size-3.5" />{t("Vérifier à nouveau", "Check again")}
          </Button>
        )}
      </div>
      <div className={cn("flex min-h-14 items-center justify-between gap-3 px-3.5", !enabled && "opacity-40")}>
        <label htmlFor="reminder-time" className="flex items-center gap-2.5 text-[15px]">
          <Clock className="size-4" aria-hidden="true" />
          {t("Heure", "Time")}
        </label>
        <div className="flex items-center gap-2">
          {enabled && <Button variant="ghost" size="sm" onClick={test} disabled={pending || support !== "ready" || !subscribed}>{t("Tester", "Test")}</Button>}
          <input id="reminder-time" type="time" step={900} value={time} disabled={!enabled || pending}
            onChange={e => changeTime(e.target.value)} className="h-10 rounded-lg border border-zinc-700 bg-background px-2.5 font-mono text-base [color-scheme:dark]" />
        </div>
      </div>
    </div>
  )
}
