"use client"

import { useEffect } from "react"
import { setTimezone } from "@/app/actions"

/** Keeps the stored time zone in step with the device. */
export function ClientSetup({ timezone }: { timezone: string }) {
  useEffect(() => {
    const device = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (device && device !== timezone) void setTimezone(device)
  }, [timezone])

  return null
}
