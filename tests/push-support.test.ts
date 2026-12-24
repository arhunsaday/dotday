import { describe, expect, it } from "vitest"
import { initialPushSupport, registrationPushSupport, type PushCapabilities } from "@/lib/push-support"

const ios: PushCapabilities = {ios: true, standalone: true, secure: true, serviceWorker: true, permission: "default"}
describe("push capability detection", () => {
  it("uses the actual push manager on an installed web app", () => {
    expect(initialPushSupport(ios)).toBeNull()
    expect(registrationPushSupport(ios, true)).toBe("ready")
  })
  it("does not block supported push because standalone detection is false", () => {
    expect(registrationPushSupport({...ios, standalone:false}, true)).toBe("ready")
  })
  it("explains how to install without a push manager", () => {
    expect(registrationPushSupport({...ios, standalone:false}, false)).toBe("install")
    expect(registrationPushSupport(ios, false)).toBe("unsupported")
  })
  it("distinguishes denied permission", () => {
    expect(registrationPushSupport({...ios, permission:"denied"}, true)).toBe("denied")
  })
})
