import { useEffect, useState, useCallback, useRef } from "react"

export function useOffline() {
  const [message, setMessage] = useState("Préparation du mode hors ligne…")
  const [waiting, setWaiting] = useState<ServiceWorker>()
  const sequence = useRef(0)
  const verify = useCallback(async (manual = false) => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return
    const id = ++sequence.current
    if (manual) setMessage("Vérification des fichiers…")
    try {
      const worker = (await navigator.serviceWorker.getRegistration())?.active
      if (!worker) throw new Error()
      const channel = new MessageChannel()
      const ok = await new Promise<boolean>((resolve) => {
        function end(success: boolean) {
          window.clearTimeout(timeout)
          channel.port1.close()
          resolve(success)
        }
        const timeout = window.setTimeout(() => end(false), 7000)
        channel.port1.onmessage = (event) => end(event.data === true)
        worker.postMessage("CHECK_CACHE", [channel.port2])
      })
      if (id === sequence.current)
        setMessage(
          ok ? "Prête hors ligne" : "Cache incomplet. Reconnecte-toi puis répare le cache dans les réglages.",
        )
    } catch {
      if (id === sequence.current) setMessage("Cache indisponible. Recharge la page avec une connexion.")
    }
  }, [])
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
        if (!closed) void verify()
      })
      .catch(failure)
    const check = () => {
      if (!document.hidden) {
        void verify()
        void registration?.update().catch(() => {})
      }
    }
    document.addEventListener("visibilitychange", check)
    return () => {
      closed = true
      sequence.current++
      document.removeEventListener("visibilitychange", check)
    }
  }, [verify])
  async function repair() {
    // Une URL de script différente demande au navigateur de réinstaller tous les fichiers.
    setMessage("Réparation du cache…")
    try {
      const reg = await navigator.serviceWorker.register(
        import.meta.env.BASE_URL + "sw.js?repair=" + Date.now(),
        { updateViaCache: "none" },
      )
      const worker = reg.installing
      if (worker)
        await new Promise<void>((resolve, reject) => {
          worker.addEventListener("statechange", () => {
            if (worker.state === "installed" || worker.state === "activated") resolve()
            if (worker.state === "redundant") reject()
          })
        })
      if (reg.waiting) setWaiting(reg.waiting)
      if (!reg.active) await navigator.serviceWorker.ready
      await verify()
    } catch {
      setMessage("Cache incomplet. Vérifie ta connexion et l’espace libre, puis réessaie.")
    }
  }
  function install() {
    if (!waiting) return
    if (waiting.state === "activated" || waiting.state === "redundant") {
      location.reload()
      return
    }
    navigator.serviceWorker.addEventListener("controllerchange", () => location.reload(), { once: true })
    waiting.postMessage("INSTALL_UPDATE")
  }
  return { message, waiting, install, verify, repair }
}
