import { describe, it, expect } from "vitest"
import "fake-indexeddb/auto"
import { initial, starterExercises } from "../src/domain/catalog"
import { stateSchema } from "../src/domain/model"
import { earn, level, redeem } from "../src/domain/progress"
import {
  activity,
  advance,
  check,
  editStep,
  finish,
  pause,
  remaining,
  seconds,
  start,
} from "../src/domain/workout"
import { backup, parseBackup } from "../src/services/backup"
import { load, openDB, read, write, Conflict } from "../src/services/storage"

const now = new Date(2026, 11, 28, 12).getTime()
const exercise = starterExercises[1]
const draft = start("Test", [exercise, starterExercises[2]], now)
const done = check(
  editStep(draft, (s) => ({ ...s, rows: [{ reps: "7", weight: "5,5", done: false }, s.rows[1]] })),
  0,
  now + 3000,
)
const saved = finish({ ...initial, active: done }, draft.id, now + 10000)
const session = saved.sessions[0]
const raw = {
  totalXp: 505,
  coins: 12,
  sessions: [
    {
      id: "old",
      exercise: "Presse",
      sets: 1,
      reps: 9,
      actualReps: [7],
      weights: [null],
      date: new Date(now).toISOString(),
      xp: 35,
      duration: 12,
    },
  ],
  exercises: [
    { id: "test", name: "Exercice maison", icon: "!", area: "Dos", sets: 2, reps: 4, note: "Note" },
  ],
  rewards: initial.rewards,
  redeemed: [],
}
const legacy = { app: "FitQuest", schemaVersion: 1, exportedAt: new Date(now).toISOString(), data: raw }
const encode = JSON.stringify
describe("séances", () => {
  it("décrit quatre programmes et leurs machines locales", () => {
    expect(stateSchema.parse(initial).plans).toHaveLength(4)
    for (const e of initial.exercises) {
      expect([e.setup, e.note, e.alternative, e.english].every(Boolean)).toBe(true)
      expect(e.art).not.toBe("free")
    }
  })
  it("valide une série une seule fois sans imposer de charge", () => {
    expect(check(done, 0, now + 9000)).toBe(done)
    expect(activity(check(draft, 1, now).steps[0])?.sets[0].index).toBe(2)
    expect(activity(done.steps[0])?.sets).toEqual([{ index: 1, weight: 5.5, reps: 7 }])
    expect(activity(check(draft, 0, now).steps[0])?.sets[0].weight).toBeNull()
    const invalid = editStep(draft, (s) => ({ ...s, rows: s.rows.map((r) => ({ ...r, reps: "0" })) }))
    expect(check(invalid, 0, now)).toBe(invalid)
  })
  it("respecte les pauses, les échéances et une fermeture de 2 minutes", () => {
    expect(remaining(done, now + 13000)).toBe(50)
    const restored = parseBackup(encode(backup({ ...initial, active: done }))).active!
    expect(seconds(restored, now + 120000)).toBe(120)
    expect(remaining(restored, now + 120000)).toBe(0)
    const stopped = pause(restored, now + 20000)
    expect(seconds(stopped, now + 50000)).toBe(20)
    expect(seconds(pause(stopped, now + 50000), now + 51000)).toBe(21)
    expect(advance(done, now + 10000).steps[0].ms).toBe(10000)
  })
  it("termine une séance partielle sans double attribution", () => {
    expect(session).toMatchObject({ duration: 10, partial: true, xp: 75, coins: 40 })
    expect(session.items).toHaveLength(1)
    expect(finish(saved, draft.id, now)).toBe(saved)
    expect(finish({ ...initial, active: draft }, draft.id, now)).toEqual(initial)
  })
  it("prend les valeurs cardio fournies et conserve les champs absents", () => {
    const d = start("Marche", [starterExercises[0]], now)
    const active = editStep(d, (s) => ({
      ...s,
      fields: { minutes: "4,5", speed: "3", distance: "", incline: "0" },
    }))
    const result = finish({ ...initial, active }, active.id, now + 1000, true)
    expect(result.sessions[0].items[0].cardio).toEqual({ seconds: 270, speed: 3, incline: 0, distance: null })
    expect(result.sessions[0].duration).toBe(270)
    expect(finish({ ...initial, active: d }, d.id, now + 17000, true).sessions[0].duration).toBe(17)
  })
})
describe("sauvegardes", () => {
  it("retrouve les mesures des anciennes machines renommées", () => {
    const old = {
      ...raw,
      exercises: [{ ...raw.exercises[0], id: "leg-curl", name: "Leg curl" }],
      sessions: [{ ...raw.sessions[0], exercise: "Leg curl", weights: [6] }],
    }
    const data = parseBackup(encode(old))
    expect(data.exercises[0].name).toBe("Flexion des jambes")
    expect(series(data, data.exercises[0], "load")[0].value).toBe(6)
    expect(parseBackup(encode(backup(data))).legacy[0].exercise).toBe("Leg curl")
  })

  it("importe les achats sans date du premier format", () => {
    const data = parseBackup(
      encode({ xp: 100, sessions: [], rewards: initial.rewards, redeemed: ["cinema", "cinema", "supprime"] }),
    )
    expect(data.coins).toBe(100)
    expect(data.redeemed).toHaveLength(3)
    expect(data.redeemed[0].date).toBeNull()
  })
  it("accepte les exports historiques, conserve les activités, les réglages et la séance ouverte", () => {
    const data = parseBackup(encode(legacy))
    expect(data).toEqual(parseBackup(encode(raw)))
    expect(data.legacy).toEqual(raw.sessions)
    expect(data.exercises[0]).toMatchObject(raw.exercises[0])
    expect(data.totalXp).toBe(505)
    const v2 = { ...data, active: done }
    expect(parseBackup(encode(backup(v2)))).toEqual(v2)
  })
  it("refuse les incohérences, valeurs négatives, versions et champs inconnus", () => {
    for (const bad of [
      { ...legacy, schemaVersion: 9 },
      { ...raw, coins: -1 },
      { ...raw, unexpected: true },
      { ...raw, exercises: [{}] },
      { ...raw, sessions: [{ ...raw.sessions[0], weights: [-1] }] },
      backup({ ...initial, plans: [{ ...initial.plans[0], exerciseIds: ["absent"] }] }),
      backup({ ...saved, active: done }),
      backup({ ...initial, active: { ...done, index: 100 } }),
    ]) {
      expect(() => parseBackup(encode(bad))).toThrow()
    }
  })
  it("vérifie la migration, protège la copie de secours et refuse une écriture périmée", async () => {
    const db = await openDB()
    await expect(load(db, () => "{}")).rejects.toThrow()
    expect(await read(db)).toBeNull()
    const first = await load(db, () => encode(raw))
    expect(first.data.coins).toBe(12)
    await write(db, saved, first.revision, true)
    expect((await read(db, "rescue"))?.data).toEqual(first.data)
    await expect(write(db, initial, first.revision, true)).rejects.toBeInstanceOf(Conflict)
    expect((await load(db, () => encode(raw))).data).toEqual(saved)
    db.close()
  })
})
describe("progression", () => {
  it("change de niveau tous les 250 XP", () => {
    expect([0, 249, 250, 501].map(level)).toEqual([1, 1, 2, 3])
  })
  it("attribue un bonus de régularité sans récompenser les entraînements répétés", () => {
    const days = [0, 1, 2, 3].map((n) => ({ ...session, date: new Date(now + n * 86400000).toISOString() }))
    expect(earn([session], now).xp).toBe(0)
    expect(earn(days.slice(0, 2), now + 2 * 86400000).xp).toBe(125)
    expect(earn(days, now + 4 * 86400000).coins).toBe(0)
    expect(earn(days, now + 7 * 86400000).xp).toBe(75)
  })
  it("refuse découvert et achat dupliqué, conserve les XP", () => {
    expect(redeem(saved, "cinema", "a", now)).toBe(saved)
    const after = redeem({ ...saved, coins: 2100 }, "cinema", "a", now)
    expect(after.coins).toBe(1100)
    expect(after.totalXp).toBe(saved.totalXp)
    expect(redeem(after, "cinema", "a", now)).toBe(after)
  })
})

import { series, totals } from "../src/domain/stats"
import { move, removeExercise } from "../src/domain/admin"
import { week } from "../src/domain/progress"
describe("bilan et administration", () => {
  it("calcule uniquement les mesures réellement renseignées", () => {
    expect(totals(saved.sessions)).toMatchObject({ duration: 10, count: 1, reps: 7 })
    expect(series(saved, exercise, "load")[0].value).toBe(5.5)
    expect(series(saved, exercise, "reps")[0].value).toBe(7)
    expect(series(saved, exercise, "distance")).toEqual([])
    expect(week(saved.sessions, new Date(2027, 0, 3))).toHaveLength(1)
    expect(week(saved.sessions, new Date(2027, 0, 4))).toHaveLength(0)
  })
  it("réorganise les programmes et garde l’historique en cas de suppression", () => {
    expect(move(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"])
    const next = removeExercise(saved, exercise.id)
    expect(next.sessions).toEqual(saved.sessions)
    expect(next.plans[0].exerciseIds).not.toContain(exercise.id)
    expect(stateSchema.safeParse(removeExercise(next, "treadmill")).success).toBe(true)
  })
})
