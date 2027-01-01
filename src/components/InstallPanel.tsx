import { useState, useEffect } from "react"
import { Download, Smartphone } from "lucide-react"

interface InstallRequest extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}
const installed = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  !!(navigator as Navigator & { standalone?: boolean }).standalone

// Écouter dès l'ouverture de l'application, même si les réglages ne sont pas encore affichés.
export function useInstallation() {
  const [standalone, setStandalone] = useState(installed)
  const [request, setRequest] = useState<InstallRequest>()
  const [hint, setHint] = useState("")
  useEffect(() => {
    function available(e: Event) {
      e.preventDefault()
      setRequest(e as InstallRequest)
    }
    function done() {
      setStandalone(true)
      setRequest(undefined)
    }
    window.addEventListener("beforeinstallprompt", available)
    window.addEventListener("appinstalled", done)
    return () => {
      window.removeEventListener("beforeinstallprompt", available)
      window.removeEventListener("appinstalled", done)
    }
  }, [])
  async function prompt() {
    if (!request) return
    setRequest(undefined)
    try {
      await request.prompt()
      const answer = await request.userChoice
      setHint(
        answer.outcome === "accepted"
          ? "Installation demandée. Vérifie ton écran d’accueil."
          : "Installation annulée. Tu peux réessayer depuis le menu du navigateur.",
      )
    } catch {
      setHint("Utilise le menu du navigateur pour installer FitQuest.")
    }
  }
  return { standalone, canInstall: !!request, prompt, hint }
}

type Props = ReturnType<typeof useInstallation> & { message: string; verify: () => void; repair: () => void }
export function InstallPanel({ standalone, canInstall, prompt, hint, message, verify, repair }: Props) {
  return (
    <section className="panel stack installation">
      <h2 className="row">
        <Smartphone /> Installation et hors ligne
      </h2>
      <p role="status">{message}</p>
      {standalone ? (
        <p>FitQuest est ouverte comme application.</p>
      ) : (
        <>
          {canInstall && (
            <button className="primary" onClick={() => void prompt()}>
              <Download />
              Installer FitQuest
            </button>
          )}
          {hint && <p>{hint}</p>}
          <details>
            <summary>Installer sur Android ou iPhone</summary>
            <p>
              <b>Android</b> · Dans Chrome, touche ⋮ puis « Installer l’application » ou « Ajouter à l’écran
              d’accueil ».
            </p>
            <p>
              <b>iPhone</b> · Dans Safari, touche Partager puis « Sur l’écran d’accueil ». Active « Ouvrir
              comme app web » si proposé, puis Ajouter.
            </p>
            <p>
              Exporte tes données avant de changer de navigateur ou de passer à l’icône. Si ta progression
              manque, importe le fichier dans l’application installée.
            </p>
          </details>
        </>
      )}
      <small>
        Ouvre FitQuest depuis l’icône avec une connexion et attends « Prête hors ligne » avant de passer en
        mode avion.
      </small>
      {message.startsWith("Cache") && <button onClick={repair}>Réparer le cache hors ligne</button>}
      <button onClick={verify}>Vérifier le cache hors ligne</button>
    </section>
  )
}
