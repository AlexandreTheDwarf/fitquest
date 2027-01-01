import { afterEach, expect, it, vi } from "vitest"
import { clearWalkAlert, showWalkAlert } from "../src/services/walkAlerts"

afterEach(() => vi.unstubAllGlobals())

it("ne ferme pas le nouveau palier si le nettoyage de la pause tarde", async () => {
  let release!: () => void
  const pause = new Promise<void>((resolve) => {
    release = resolve
  })
  let visible = "Premier palier"
  const registration = {
    active: {},
    getNotifications: async () => {
      await pause
      return [
        {
          close: () => {
            visible = ""
          },
        },
      ]
    },
    showNotification: async (_title: string, options: NotificationOptions) => {
      visible = options.body!
    },
  }
  vi.stubGlobal("window", { isSecureContext: true, Notification: {} })
  vi.stubGlobal("Notification", { permission: "granted", requestPermission: async () => "granted" })
  vi.stubGlobal("ServiceWorkerRegistration", { prototype: registration })
  vi.stubGlobal("navigator", { serviceWorker: { getRegistration: async () => registration } })

  const clearing = clearWalkAlert()
  const next = showWalkAlert("Palier suivant", () => true)
  try {
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(visible).toBe("Premier palier")
  } finally {
    release()
    await Promise.all([clearing, next])
  }
  expect(visible).toBe("Palier suivant")
})
