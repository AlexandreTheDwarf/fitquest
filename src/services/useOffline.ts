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
      // Sur WebKit, le premier worker peut déjà contrôler la page à la réception
      // de l’événement « installed ». Une mise à jour remplace un worker actif.
      const previous = registration.active
      if (registration.waiting && previous && sw.controller && registration.waiting !== sw.controller)
        setWaiting(registration.waiting)
      const worker = registration.installing
      if (worker)
        worker.onstatechange = () => {
          if (closed) return
          if (worker.state === "installed" && previous && sw.controller && worker !== sw.controller)
            setWaiting(worker)
          if (worker.state === "activated" || worker.state === "redundant")
            setWaiting((current) => (current === worker ? undefined : current))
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
