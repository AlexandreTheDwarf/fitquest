import { additions, initial, oldIntros } from "../domain/catalog"
import type { Plan, State } from "../domain/model"

// Seules les fiches livrées à l'identique au format 2 peuvent être remplacées.
const previous: Plan[] = [
  {
    id: "glutes",
    name: "Fessiers",
    duration: "30–40 min",
    description: "Une séance douce pour découvrir les mouvements.",
    exerciseIds: ["treadmill-warmup", "hip-abductor", "glute-bridge", "glute-kickback", "treadmill-cooldown"],
  },
  {
    id: "legs",
    name: "Jambes",
    duration: "30–40 min",
    description: "Renforcement guidé, à charge confortable.",
    exerciseIds: ["treadmill-warmup", "leg-press", "leg-curl", "leg-extension", "treadmill-cooldown"],
  },
  {
    id: "upper",
    name: "Haut du corps",
    duration: "25–35 min",
    description: "Un parcours simple sur machines guidées.",
    exerciseIds: [
      "treadmill-warmup",
      "chest-press-machine",
      "seated-row",
      "lat-pulldown",
      "treadmill-cooldown",
    ],
  },
  {
    id: "cardio",
    name: "Cardio",
    duration: "Durée libre",
    description: "Tapis de marche ou vélo, à ton allure.",
    exerciseIds: ["treadmill"],
  },
]
export function upgradeCatalog(data: State): State {
  const ids = new Set(data.exercises.map((e) => e.id))
  const exercises = [...data.exercises, ...additions.filter((e) => !ids.has(e.id))]
  const plans = data.plans.map((plan) => {
    const original = previous.find((p) => p.id === plan.id)
    if (
      !original ||
      plan.name !== original.name ||
      plan.duration !== original.duration ||
      plan.description !== original.description ||
      plan.exerciseIds.join(",") !== original.exerciseIds.join(",")
    )
      return plan
    const replacement = initial.plans.find((p) => p.id === plan.id)
    if (
      !replacement ||
      replacement.exerciseIds.some((id) => !original.exerciseIds.includes(id) && ids.has(id))
    )
      return plan
    return replacement
  })
  return { ...data, exercises, plans }
}

// Le seul placement commun aux deux séances est celui au centre, pieds écartés.
// Le reste du catalogue (dont les anciennes positions) et la séance ouverte sont conservés.
export function upgradePlacements(data: State): State {
  const current = initial.plans.find((p) => p.id === "glutes")!
  const oldIds = [
    "treadmill-warmup",
    "press-center",
    "press-high",
    "press-wide",
    "press-high-wide",
    "hip-abductor",
    "glute-bridge",
    "glute-kickback",
    "treadmill-cooldown",
  ]
  const fresh = additions.filter((e) => e.id.endsWith("-close"))
  const ids = new Set(data.exercises.map((e) => e.id))
  const exercises = data.exercises.map((e) =>
    e.id === "press-wide" && e.name === "Presse · pieds écartés"
      ? { ...e, name: "Presse · pieds écartés au centre" }
      : e,
  )
  const plans = data.plans.map((p) =>
    p.id === current.id &&
    p.name === current.name &&
    p.duration === current.duration &&
    (p.description === current.description || p.description === oldIntros.glutes) &&
    p.exerciseIds.join(",") === oldIds.join(",") &&
    !fresh.some((e) => ids.has(e.id))
      ? current
      : p,
  )
  return { ...data, plans, exercises: [...exercises, ...fresh.filter((e) => !ids.has(e.id))] }
}
