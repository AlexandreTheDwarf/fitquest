import { useEffect, useState } from "react"

export function useOffline() {
  const [message, setMessage] = useState("Préparation du mode hors ligne…")
  const [waiting, setWaiting] = useState<ServiceWorker>()
  useEffect(() => {
    if (!import.meta.env.PROD) {
      setMessage("Mode développement")
      return
    }
    const failure = () => setMessage("Mode hors ligne indisponible. Recharge la page avec une connexion.")
    if (!("serviceWorker" in navigator)) {
      failure()
      return
    }
    let closed = false
    const sw = navigator.serviceWorker
    let registration: ServiceWorkerRegistration | undefined
    const inspect = () => {
      if (closed || !registration) return
      if (registration.waiting && sw.controller) setWaiting(registration.waiting)
      const worker = registration.installing
      if (worker)
        worker.onstatechange = () => {
          if (worker.state === "installed" && sw.controller) setWaiting(worker)
          if (worker.state === "redundant" && !sw.controller) failure()
        }
    }
    sw.register(import.meta.env.BASE_URL + "sw.js", { updateViaCache: "none" })
      .then((reg) => {
        if (closed) return
        registration = reg
        reg.onupdatefound = inspect
        inspect()
        return sw.ready
      })
      .then(() => {
        if (!closed) setMessage("Prête hors ligne")
      })
      .catch(failure)
    const check = () => {
      if (!document.hidden) void registration?.update().catch(() => {})
    }
    document.addEventListener("visibilitychange", check)
    return () => {
      closed = true
      document.removeEventListener("visibilitychange", check)
    }
  }, [])
  function install() {
    if (!waiting) return
    if (waiting.state === "activated" || waiting.state === "redundant") {
      location.reload()
      return
    }
    navigator.serviceWorker.addEventListener("controllerchange", () => location.reload(), { once: true })
    waiting.postMessage("INSTALL_UPDATE")
  }
  return { message, waiting, install }
}
