export type PushSupport = "checking" | "ready" | "install" | "unsupported" | "denied" | "unavailable" | "configuration"

export type PushCapabilities = {
  ios: boolean
  standalone: boolean
  secure: boolean
  serviceWorker: boolean
  permission?: NotificationPermission
}

/** Use installation hints only to explain unavailable features, not to gate functioning APIs. */
export function initialPushSupport(capabilities: PushCapabilities): PushSupport | null {
  if (!capabilities.secure || !capabilities.serviceWorker)
    return capabilities.ios && !capabilities.standalone ? "install" : "unsupported"
  if (capabilities.permission === "denied") return "denied"
  return null
}

export function registrationPushSupport(capabilities: PushCapabilities, hasPushManager: boolean): PushSupport {
  return initialPushSupport(capabilities) ??
    (hasPushManager ? "ready" : capabilities.ios && !capabilities.standalone ? "install" : "unsupported")
}
