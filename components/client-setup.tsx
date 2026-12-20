"use client"

import { useEffect } from "react"
import { setTimezone } from "@/app/actions"

/** Registers the service worker and keeps the stored time zone in step with the device. */
export function ClientSetup({ timezone }: { timezone: string }) {
  useEffect(() => {
    navigator.serviceWorker?.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {})
  }, [])

  useEffect(() => {
    const device = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (device && device !== timezone) void setTimezone(device)
  }, [timezone])

  return null
}
