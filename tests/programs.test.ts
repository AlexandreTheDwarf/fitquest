import { describe, it, expect } from "vitest"
import { initial, additions } from "../src/domain/catalog"
import { pressArts, stateSchema } from "../src/domain/model"
import { cardioPhases, programSteps, pressStep } from "../src/domain/programs"
import { advance, check, finish, remaining, start } from "../src/domain/workout"
import { backup, parseBackup } from "../src/services/backup"
import { removeExercise } from "../src/domain/admin"
import { lastWeight } from "../src/domain/history"
import { series } from "../src/domain/stats"

const press = programSteps(initial.plans[0], initial.exercises, false, []).filter(pressStep)
const before = {
  ...initial,
  exercises: initial.exercises.filter((e) => !additions.includes(e)),
  plans: [
    {
      id: "glutes",
      name: "Fessiers",
      duration: "30–40 min",
      description: "Une séance douce pour découvrir les mouvements.",
      exerciseIds: [
        "treadmill-warmup",
        "hip-abductor",
        "glute-bridge",
        "glute-kickback",
        "treadmill-cooldown",
      ],
    },
  ],
}
describe("programmes guidés", () => {
  it("propose quatre placements différents sans additionner quatre programmes de presse", () => {
    expect(press.map((e) => e.art)).toEqual(pressArts)
    expect(press.map((e) => e.sets)).toEqual([1, 1, 1, 1])
    expect(press[3].optional).toBe(true)
    const original = programSteps(initial.plans[0], initial.exercises, false, [...pressArts])
    expect(original.map((e) => e.id)).toEqual(before.plans[0].exerciseIds)
    expect(initial.plans[1].exerciseIds).toContain("leg-press")
  })
  it("maintient l’échéance du repos pendant le changement de pieds puis la reprise", () => {
    const started = start("Fessiers", press, 100)
    const done = check(started, 0, 5000)
    const next = advance(done, 20000)
    expect(remaining(next, 20000)).toBe(75)
    const restored = parseBackup(JSON.stringify(backup({ ...initial, active: next })))
    expect(remaining(restored.active!, 95000)).toBe(0)
    expect(restored.active!.steps[1].rows[0].weight).toBe("")
    expect(check({ ...started, autoRest: false }, 0, 1000).restUntil).toBeNull()
    expect(advance(started, 10000).restUntil).toBeNull()
  })
  it("permet de passer le quatrième placement et attribue une seule récompense", () => {
    let active = start("Presse", press, 0)
    for (let i = 0; i < 3; i++) active = advance(check(active, 0, 10000 + i * 100000), 20000 + i * 100000)
    const data = finish({ ...initial, active }, active.id, 400000)
    expect(data.sessions[0].items.map((a) => a.id)).toEqual(pressArts.slice(0, 3))
    expect(data.sessions[0].partial).toBe(false)
    expect(data.totalXp).toBe(75)
    expect(data.coins).toBe(40)
    expect(stateSchema.parse(data)).toEqual(data)
  })
  it("adapte les phases cardio à la durée de la fiche", () => {
    expect(cardioPhases(20).map((p) => p.end)).toEqual([4, 16, 20])
    expect(cardioPhases(10).map((p) => p.start)).toEqual([0, 2, 8])
  })
})
describe("passage au catalogue enrichi", () => {
  it("conserve l’ancienne presse sans attribuer son historique aux quatre placements", () => {
    const date = "2026-01-02T12:00:00.000Z"
    const exercise = {
      id: "leg-press",
      name: "Presse à jambes",
      area: "Jambes",
      sets: 3,
      reps: 10,
      note: "Amplitude confortable, mouvement contrôlé.",
      icon: "🦵",
    }
    const session = {
      id: "p1",
      date,
      exercise: exercise.name,
      exerciseId: exercise.id,
      plan: "Jambes",
      sets: 1,
      completedSets: 1,
      reps: 10,
      actualReps: [8],
      weights: [7.5],
      duration: 40,
      xp: 35,
    }
    const data = parseBackup(
      JSON.stringify({
        app: "FitQuest",
        schemaVersion: 1,
        exportedAt: date,
        data: {
          totalXp: 35,
          coins: 35,
          exercises: [exercise],
          sessions: [session],
          rewards: [],
          redeemed: [],
        },
      }),
    )
    const classic = data.exercises.find((e) => e.id === exercise.id)!
    expect(lastWeight(data, classic)).toBe(7.5)
    expect(series(data, classic, "reps")).toEqual([{ date, value: 8 }])
    expect(data.exercises.filter(pressStep)).toHaveLength(4)
    for (const e of data.exercises.filter(pressStep)) {
      expect(lastWeight(data, e)).toBeUndefined()
      expect(series(data, e, "reps")).toEqual([])
    }
    expect(parseBackup(JSON.stringify(backup(data))).legacy).toEqual([session])
  })
  it("ajoute les variantes sans modifier une séance ouverte ni recréer les suppressions après export", () => {
    const active = start("Fessiers", before.exercises.slice(0, 3))
    const raw = { ...backup({ ...before, active, totalXp: 230, coins: 12 }), schemaVersion: 2 }
    const upgraded = parseBackup(JSON.stringify(raw))
    expect(upgraded.plans).toEqual(initial.plans.slice(0, 1))
    expect(upgraded.active).toEqual(active)
    expect(upgraded.totalXp).toBe(230)
    expect(upgraded.coins).toBe(12)
    const edited = removeExercise(upgraded, "press-high-close")
    expect(parseBackup(JSON.stringify(backup(edited)))).toEqual(edited)
  })
  it("préserve également un programme personnalisé, une suppression et une fiche modifiée", () => {
    const custom = {
      ...before,
      plans: [{ ...before.plans[0], name: "Ma routine" }],
      exercises: before.exercises.map((e) => ({ ...e, rest: 75 })),
    }
    const next = parseBackup(JSON.stringify({ ...backup(custom), schemaVersion: 2 }))
    expect(next.plans).toEqual(custom.plans)
    expect(next.exercises[0].rest).toBe(75)
    expect(next.exercises.filter(pressStep)).toHaveLength(4)
  })
})
