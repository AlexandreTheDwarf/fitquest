import { describe, it, expect } from "vitest"
import { initial } from "../src/domain/catalog"
import { pressArts, stateSchema, type Exercise } from "../src/domain/model"
import {
  configureWalk,
  exampleWalk,
  formOf,
  guideTime,
  instruction,
  parseWalk,
  phaseAt,
  skipStage,
  totalMinutes,
} from "../src/domain/walk"
import { finish, start, pause, seconds, elapsed } from "../src/domain/workout"
import { parseBackup, backup } from "../src/services/backup"

const treadmill = initial.exercises.find((e) => e.id === "treadmill")!
const walk = exampleWalk(treadmill)
const exercise = configureWalk(treadmill)!
describe("marche guidée", () => {
  it("affiche le bon palier à chaque limite et après un retour tardif", () => {
    expect(totalMinutes(walk)).toBe(10)
    expect(phaseAt(walk, 119)).toMatchObject({ index: 0, remaining: 1 })
    expect(phaseAt(walk, 120)).toMatchObject({ index: 1, remaining: 360 })
    expect(phaseAt(walk, 480)).toMatchObject({ index: 2, remaining: 120 })
    expect(phaseAt(walk, 675)).toMatchObject({ stage: null, remaining: 0 })
    expect(instruction(walk, 1)).toBe("Augmente la vitesse à 3,5 km/h et la pente à 1 %.")
    expect(instruction(walk, 2)).toBe("Réduis la vitesse à 3 km/h et la pente à 0 %.")
    const custom = { ...walk, stages: [walk.stages[0], { minutes: 3, speed: 2.5, incline: 1 }] }
    expect(instruction(custom, 1)).toBe("Réduis la vitesse à 2,5 km/h. Augmente la pente à 1 %.")
  })
  it("valide les décimales françaises et refuse les données invalides, y compris à l’import", () => {
    const fields = formOf(walk)
    expect(parseWalk(fields)).toEqual(walk)
    for (const bad of [
      { speed: "" },
      { incline: "-1" },
      { minutes: "0" },
      { minutes: "2.5" },
      { speed: "NaN" },
      { incline: "21" },
    ]) {
      const invalid = { ...fields, stages: [{ ...fields.stages[0], ...bad }] }
      expect(parseWalk(invalid)).toBeNull()
      expect(configureWalk(exercise, invalid)).toBeNull()
      expect(configureWalk(exercise, { ...invalid, guided: false })?.walk?.guided).toBe(false)
    }
    const active = start("Cardio", [exercise], 0)
    active.steps[0].exercise = { ...exercise, walk: { ...walk, stages: [] } }
    expect(() => parseBackup(JSON.stringify(backup({ ...initial, active })))).toThrow()
    expect(
      stateSchema.safeParse({ ...initial, exercises: initial.exercises.map((e) => ({ ...e, walk })) })
        .success,
    ).toBe(false)
  })
  it("conserve le guide après pause et restauration, sans ajouter le temps sauté à la durée sportive", () => {
    const active = start("Cardio", [exercise], 1000)
    const advanced = skipStage(active.steps[0], 15500, 0)
    expect(skipStage(advanced, 15500, 0)).toBe(advanced)
    const paused = pause({ ...active, steps: [advanced] }, 16500)
    const restored = parseBackup(JSON.stringify(backup({ ...initial, active: paused }))).active!
    const step = restored.steps[0]
    expect(phaseAt(walk, guideTime(step, step.ms + elapsed(restored, 120000))).index).toBe(1)
    const resumed = pause(restored, 150000)
    expect(seconds(resumed, 151500)).toBe(17)
    const result = finish({ ...initial, active: resumed }, resumed.id, 151500, true)
    expect(result.sessions[0].items[0].cardio).toEqual({
      seconds: 17,
      speed: null,
      incline: null,
      distance: null,
    })
  })
  it("laisse les échauffements et retours au calme libres et ne change pas le vélo", () => {
    expect(configureWalk(initial.exercises[0])?.walk?.guided).toBe(false)
    expect(configureWalk(initial.exercises.find((e) => e.id === "treadmill-cooldown")!)?.walk?.guided).toBe(
      false,
    )
    const bike = initial.exercises.find((e) => e.id === "bike")!
    expect(configureWalk(bike)).toBe(bike)
  })
})
describe("passage du catalogue 3 au catalogue 4", () => {
  const oldArts: Exercise["art"][] = ["press-center", "press-high", "press-wide", "press-high-wide"]
  const old = oldArts.map((art) => ({
    ...initial.exercises.find((e) => e.id === "press-wide")!,
    art,
    id: art,
    name: art === "press-wide" ? "Presse · pieds écartés" : art,
    rest: 75,
  }))
  const exercises = [...initial.exercises.filter((e) => !e.id.startsWith("press-")), ...old]
  const glutes = {
    ...initial.plans[0],
    exerciseIds: [
      "treadmill-warmup",
      ...oldArts,
      "hip-abductor",
      "glute-bridge",
      "glute-kickback",
      "treadmill-cooldown",
    ],
  }
  const active = start("Fessiers", old, 2000)
  const prior = { ...initial, exercises, plans: [glutes], active }
  const migrate = (data: typeof prior) => parseBackup(JSON.stringify({ ...backup(data), schemaVersion: 3 }))
  it("conserve les anciennes positions, les réglages et la séance en cours", () => {
    const migrated = migrate(prior)
    expect(migrated.active).toEqual(active)
    expect(migrated.plans[0].exerciseIds.slice(1, 5)).toEqual([
      "press-low-close",
      "press-wide",
      "press-mid-close",
      "press-high-close",
    ])
    expect(migrated.exercises.find((e) => e.id === "press-wide")).toMatchObject({
      rest: 75,
      name: "Presse · pieds écartés au centre",
    })
    expect(migrated.exercises.find((e) => e.id === "press-center")).toEqual(old[0])
    expect(parseBackup(JSON.stringify(backup(migrated)))).toEqual(migrated)
  })
  it("respecte une routine personnalisée", () => {
    const edited = { ...prior, plans: [{ ...glutes, name: "Ma presse" }] }
    const next = migrate(edited)
    expect(next.plans).toEqual(edited.plans)
    expect(next.exercises.filter((e) => pressArts.some((a) => a === e.id))).toHaveLength(4)
  })
})
