import { useEffect, useRef, useState } from "react"
import type { State, Update } from "../domain/model"
import { Conflict, load, openDB, read, write } from "./storage"

export function useStorage() {
  const [data, setData] = useState<State>()
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const db = useRef<IDBDatabase>()
  const restoring = useRef(false)
  const current = useRef<State>()
  const queue = useRef(Promise.resolve())
  const revision = useRef(0)
  useEffect(() => {
    let closed = false
    let connection: IDBDatabase | undefined
    async function init() {
      connection = await openDB()
      if (closed) {
        connection.close()
        return
      }
      const snapshot = await load(connection)
      if (closed) return
      db.current = connection
      revision.current = snapshot.revision
      current.current = snapshot.data
      setData(snapshot.data)
    }
    void init().catch((e) => {
      connection?.close()
      if (!closed)
        setError(
          e?.name === "BlockedError"
            ? "Lecture impossible. Ferme les autres onglets FitQuest, puis réessaie."
            : e?.name === "QuotaExceededError"
              ? "Lecture impossible. Espace insuffisant pour initialiser FitQuest. Libère de la place sans effacer les données du site."
              : "Lecture impossible. Vérifie l’espace libre et l’accès au stockage. Les données existantes sont conservées.",
        )
    })
    return () => {
      closed = true
      connection?.close()
    }
  }, [])
  // Avertissement de dernier recours sur les navigateurs qui prennent en charge
  // beforeunload. Sur mobile, attendre la confirmation de sauvegarde reste essentiel.
  useEffect(() => {
    if (!data || (!pending && !error)) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [Boolean(data), pending, error])
  function save(next: State, restore = false) {
    setPending(true)
    const task = queue.current.then(async () => {
      revision.current = await write(db.current!, next, revision.current, restore)
      setError("")
    })
    queue.current = task.catch((e) =>
      setError(
        e instanceof Conflict
          ? "Un autre onglet a modifié tes données. Exporte cette copie puis recharge la page."
          : e?.name === "QuotaExceededError"
            ? "Espace insuffisant. Exporte ta progression avant de fermer. Libère de la place sans effacer les données de FitQuest, puis réessaie."
            : "Échec de l’enregistrement. Libère de l’espace ou exporte une copie avant de fermer.",
      ),
    )
    const handled = queue.current
    void handled.then(() => {
      if (queue.current === handled) setPending(false)
    })
    return task
  }
  const update: Update = (fn) => {
    if (restoring.current) return
    const next = fn(current.current!)
    if (next === current.current) return
    current.current = next
    setData(next)
    void save(next)
  }
  async function restore(next: State) {
    if (data !== current.current || pending || error || restoring.current) throw new Error()
    restoring.current = true
    try {
      await save(next, true)
      current.current = next
      setData(next)
    } finally {
      restoring.current = false
    }
  }
  return {
    data,
    update,
    error,
    pending,
    restore,
    rescue: async () => (await read(db.current!, "rescue"))?.data,
    retry: () => void save(current.current!),
  }
}
