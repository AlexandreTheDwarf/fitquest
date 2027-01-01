import { initial } from "../domain/catalog"
import { stateSchema, type State } from "../domain/model"
import { backup, parseBackup } from "./backup"

export const legacyKey = "fitquest-state"
export type Snapshot = { data: State; revision: number }
export class Conflict extends Error {}
export function openDB() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    let blocked = false
    const req = indexedDB.open("fitquest", 1)
    req.onupgradeneeded = () => req.result.createObjectStore("snapshots")
    req.onblocked = () => {
      blocked = true
      reject(new DOMException("Ferme les autres onglets FitQuest.", "BlockedError"))
    }
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result
      if (blocked) return db.close()
      db.onversionchange = () => db.close()
      resolve(db)
    }
  })
}
export function readRaw(db: IDBDatabase, key = "current") {
  return new Promise<{ raw: string; revision: number } | undefined>((resolve, reject) => {
    const req = db.transaction("snapshots").objectStore("snapshots").get(key)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
export async function read(db: IDBDatabase, key = "current"): Promise<Snapshot | null> {
  const record = await readRaw(db, key)
  return record ? { data: parseBackup(record.raw), revision: record.revision } : null
}
// Vérification de la révision, copie de secours et remplacement dans la même transaction.
export function write(db: IDBDatabase, data: State, revision: number, restore = false) {
  return new Promise<number>((resolve, reject) => {
    const raw = JSON.stringify(backup(stateSchema.parse(data)))
    const tx = db.transaction("snapshots", "readwrite")
    const store = tx.objectStore("snapshots")
    const current = store.get("current")
    let stale = false
    tx.onabort = () => reject(stale ? new Conflict() : (tx.error ?? new Error("Écriture interrompue")))
    tx.oncomplete = () => resolve(revision + 1)
    current.onsuccess = () => {
      if ((current.result?.revision ?? 0) !== revision) {
        stale = true
        tx.abort()
        return
      }
      if (restore && current.result) store.put(current.result, "rescue")
      store.put({ revision: revision + 1, raw }, "current")
    }
  })
}
export async function load(
  db: IDBDatabase,
  source = () => localStorage.getItem(legacyKey),
): Promise<Snapshot> {
  const current = await read(db)
  if (current) return current
  const raw = source()
  const data = raw === null ? initial : parseBackup(raw)
  let created = true
  try {
    await write(db, data, 0)
  } catch (error) {
    if (!(error instanceof Conflict)) throw error
    created = false
  }
  const verified = await read(db)
  if (
    !verified ||
    (created &&
      verified.revision === 1 &&
      JSON.stringify(stateSchema.parse(data)) !== JSON.stringify(verified.data))
  )
    throw new Error("Migration non vérifiée")
  // Garder le localStorage intact, même après relecture.
  return verified
}
