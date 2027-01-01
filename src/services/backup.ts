import { z } from "zod"
import { upgradeCatalog, upgradePlacements } from "./catalogUpgrade"
import { initial, starterExercises } from "../domain/catalog"
import { stateSchema, v0Schema, v1Schema, type State, type Exercise } from "../domain/model"

const envelope = z.strictObject({
  app: z.literal("FitQuest"),
  schemaVersion: z.literal(4),
  exportedAt: z.iso.datetime(),
  data: stateSchema,
})
const v3Envelope = envelope.extend({ schemaVersion: z.literal(3) })
const previousEnvelope = envelope.extend({ schemaVersion: z.literal(2) })
const legacyEnvelope = envelope.extend({ schemaVersion: z.literal(1), data: v1Schema })
export function backup(data: State) {
  return { app: "FitQuest", schemaVersion: 4, exportedAt: new Date().toISOString(), data }
}
export function parseBackup(raw: string): State {
  const json: unknown = JSON.parse(raw)
  if (json && typeof json === "object" && "schemaVersion" in json) {
    if (json.schemaVersion === 4) return envelope.parse(json).data
    if (json.schemaVersion === 3) return stateSchema.parse(upgradePlacements(v3Envelope.parse(json).data))
    if (json.schemaVersion === 2) return stateSchema.parse(upgradeCatalog(previousEnvelope.parse(json).data))
  }
  const old = z.union([legacyEnvelope.transform((b) => b.data), v1Schema, v0Schema]).parse(json)
  const rewards = old.rewards
  if ("xp" in old) {
    // L'ancien format ne stockait que les identifiants des achats.
    const redeemed = old.redeemed
      .map((id, i) => {
        const r = rewards.find((r) => r.id === id)
        return { id: "ancien-" + i, rewardId: id, name: r?.name ?? id, cost: r?.cost ?? null, date: null }
      })
      .reverse()
    return stateSchema.parse({
      ...initial,
      totalXp: old.xp,
      coins: old.xp,
      legacy: old.sessions,
      rewards,
      redeemed,
    })
  }
  const saved = old.exercises.map((e): Exercise => {
    const alias = e.id === "abductor" ? "hip-abductor" : e.id === "chest-press" ? "chest-press-machine" : e.id
    const base = starterExercises.find((b) => b.id === alias)
    if (base) {
      // Les libellés historiques sont conservés dans le journal des performances.
      const englishOnly = [
        "Leg curl",
        "Leg extension",
        "Chest press guidée",
        "Chest press",
        "Kickback à la poulie",
      ]
      return {
        ...base,
        ...e,
        name: englishOnly.includes(e.name) ? base.name : e.name,
        setup: base.setup + " " + base.note,
      }
    }
    return {
      art: "free",
      english: "",
      alternative: "Demande une variante ou passe cet exercice.",
      setup: "",
      rest: 60,
      optional: false,
      cardio: e.area === "Cardio",
      ...e,
    }
  })
  const exercises = [...saved, ...starterExercises.filter((e) => !saved.some((s) => s.id === e.id))]
  return stateSchema.parse({
    ...initial,
    totalXp: old.totalXp,
    coins: old.coins,
    legacy: old.sessions.map((session) => {
      if (session.exerciseId) return session
      const matches = old.exercises.filter((e) => e.name === session.exercise)
      return matches.length === 1 ? { ...session, exerciseId: matches[0].id } : session
    }),
    exercises,
    rewards,
    redeemed: old.redeemed,
  })
}
export function download(raw: string, name = "sauvegarde") {
  const url = URL.createObjectURL(new Blob([raw], { type: "application/json" }))
  const a = document.createElement("a")
  a.download = "fitquest-" + name + "-" + new Date().toISOString().slice(0, 10) + ".json"
  a.href = url
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
