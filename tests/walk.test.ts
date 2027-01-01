import { describe, it, expect } from "vitest"
import { initial, oldIntros, planIntro } from "../src/domain/catalog"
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
import { advance, finish, start, pause, seconds, elapsed } from "../src/domain/workout"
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
  const warmup = initial.exercises.find((e) => e.id === "treadmill-warmup")!
  const cooldown = initial.exercises.find((e) => e.id === "treadmill-cooldown")!
  it("guide les deux marches à plat, sans changer le cardio, le vélo ni les tapis personnalisés", () => {
    for (const [e, speed] of [
      [warmup, 3],
      [cooldown, 2.5],
    ] as const) {
      const preset = configureWalk(e)!.walk!
      expect(preset).toEqual({ guided: true, stages: [{ minutes: 5, speed, incline: 0 }] })
      expect(phaseAt(preset, 299).remaining).toBe(1)
      expect(phaseAt(preset, 300).stage).toBeNull()
      expect(instruction(preset, 1, e)).toContain("Attends l’arrêt du tapis")
    }
    expect(configureWalk({ ...treadmill, id: "ma-marche" })!.walk!.guided).toBe(false)
    expect(configureWalk(treadmill, { ...formOf(walk), guided: false })!.walk!.guided).toBe(false)
    const bike = initial.exercises.find((e) => e.id === "bike")!
    expect(configureWalk(bike)).toBe(bike)
  })
  it("applique les consignes aux nouvelles séances sans écraser un guide personnalisé ou une séance ouverte", () => {
    const old = { ...cooldown, walk: { guided: false, stages: [{ minutes: 8, speed: 5, incline: 3 }] } }
    const active = start("Retour", [old], 1000)
    const saved = parseBackup(JSON.stringify(backup({ ...initial, active })))
    expect(saved.active).toEqual(active)
    expect(active.since).toBe(1000)
    expect(configureWalk(old)!.walk).toEqual(exampleWalk(cooldown))
    expect(configureWalk({ ...warmup, walk })!.walk).toEqual(walk)
    expect(old.walk.guided).toBe(false)
  })
  it("exclut l’installation et la pause, permet un arrêt anticipé et ne fabrique aucune mesure", () => {
    const d = start("Tapis", [configureWalk(warmup)!, configureWalk(cooldown)!], 0)
    expect(seconds(d, 90000)).toBe(0)
    expect(advance(d, 90000).steps[0].result).toBeNull()
    const paused = pause(pause(d, 90000), 120000)
    const next = advance(paused, 180000, true)
    expect(next.steps[0].result).toEqual({ seconds: 30, speed: null, incline: null, distance: null })
    expect(seconds(next, 240000)).toBe(30)
    const active = pause(next, 240000)
    const saved = finish({ ...initial, active }, active.id, 540000, true)
    expect(saved.sessions[0].duration).toBe(330)
    expect(saved.sessions[0].items[1].cardio).toEqual({
      seconds: 300,
      speed: null,
      incline: null,
      distance: null,
    })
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
    description: oldIntros.glutes,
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
    expect(planIntro(glutes)).toBe(initial.plans[0].description)
    expect(planIntro({ ...glutes, description: "Mon circuit" })).toBe("Mon circuit")
    const edited = { ...prior, plans: [{ ...glutes, name: "Ma presse" }] }
    const next = migrate(edited)
    expect(next.plans).toEqual(edited.plans)
    expect(next.exercises.filter((e) => pressArts.some((a) => a === e.id))).toHaveLength(4)
  })
})
