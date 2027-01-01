import { useRef, useState } from "react"
import { Download, Upload, Undo2 } from "lucide-react"
import { backup, download, parseBackup } from "../services/backup"
import { legacyKey, openDB, readRaw, read, write } from "../services/storage"
import type { State } from "../domain/model"

export function Export({ data }: { data: State }) {
  return (
    <button onClick={() => download(JSON.stringify(backup(data)))}>
      <Download />
      Exporter en JSON
    </button>
  )
}
export function Recovery() {
  function original() {
    try {
      const raw = localStorage.getItem(legacyKey)
      if (raw !== null) return download(raw, "origine")
    } catch {
      /* Le stockage peut être bloqué. */
    }
    alert("La copie d’origine est inaccessible ou absente.")
  }
  async function access<T>(fn: (db: IDBDatabase) => Promise<T>) {
    const db = await openDB()
    try {
      return await fn(db)
    } finally {
      db.close()
    }
  }
  async function current() {
    try {
      const record = await access((db) => readRaw(db))
      if (record) return download(record.raw, "recuperation")
    } catch {
      /* La base peut être indisponible. */
    }
    alert("Aucune copie IndexedDB accessible.")
  }
  async function recover(next: State) {
    await access(async (db) => {
      const previous = await readRaw(db)
      await write(db, next, previous?.revision ?? 0, true)
      await read(db)
    })
    location.reload()
  }
  return (
    <div className="stack">
      <button onClick={current}>Télécharger les données IndexedDB</button>
      <button onClick={original}>Télécharger l’ancienne copie locale</button>
      <button onClick={() => location.reload()}>Réessayer</button>
      <Backups
        disabled={false}
        rescue={() => access(async (db) => (await read(db, "rescue"))?.data)}
        restore={recover}
      />
    </div>
  )
}
type Props = {
  data?: State
  disabled: boolean
  rescue: () => Promise<State | undefined>
  restore: (data: State) => Promise<void>
}
// Contrôler aussi les images du brouillon, qui peut contenir des fiches supprimées.
async function verifyPhotos(data: State) {
  const sources = new Set(
    [...data.exercises, ...(data.active?.steps.map((s) => s.exercise) ?? [])].map((e) => e.photo),
  )
  for (const src of sources) {
    if (!src) continue
    const image = new Image()
    image.src = src
    await image.decode()
  }
}
export function Backups({ data, disabled, rescue, restore }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [info, setInfo] = useState("")
  async function apply(file?: File) {
    setBusy(true)
    setInfo("")
    try {
      const next = file ? parseBackup(await file.text()) : await rescue()
      if (!next) {
        setInfo("Pas encore de sauvegarde de secours.")
        return
      }
      await verifyPhotos(next)
      if (
        !confirm(
          `Remplacer toutes les données, y compris la séance ouverte, par cette sauvegarde (${next.sessions.length} séances, ${next.totalXp} XP) ? Une copie de secours sera conservée.`,
        )
      )
        return
      await restore(next)
      setInfo("Sauvegarde restaurée. L’état précédent reste disponible en secours.")
    } catch {
      setInfo(
        "Restauration impossible. Vérifie le fichier FitQuest et l’espace libre. Aucune donnée remplacée.",
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="panel stack" id="copies">
      <h2>Sauvegardes</h2>
      <p>
        Enregistrement automatique sur cet appareil uniquement. Exporte régulièrement un fichier et garde-le
        en lieu sûr. Il peut contenir tes photos et ton historique. Aucun fichier n’est envoyé en ligne.
      </p>
      {data && <Export data={data} />}
      <input
        type="file"
        accept=".json,application/json"
        hidden
        disabled={disabled || busy}
        ref={input}
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ""
          if (file) void apply(file)
        }}
      />
      <button disabled={disabled || busy} onClick={() => input.current?.click()}>
        <Upload />
        Importer un fichier JSON
      </button>
      <button disabled={disabled || busy} onClick={() => void apply()}>
        <Undo2 />
        Restaurer la copie de secours
      </button>
      {info && <p role="status">{info}</p>}
    </section>
  )
}
