import { isPressArt, type Exercise, type Plan } from "./model"

export function programSteps(plan: Plan, catalog: Exercise[], bike: boolean, excluded: string[]) {
  const byId = new Map(catalog.map((e) => [e.id, e]))
  return plan.exerciseIds
    .map((id) => byId.get(bike && id === "treadmill" && byId.has("bike") ? "bike" : id)!)
    .filter((e) => !excluded.includes(e.id))
}
export function pressStep(exercise: Exercise) {
  return !exercise.cardio && isPressArt(exercise.art)
}
export function cardioPhases(minutes: number) {
  const easy = Math.max(1, Math.round(minutes / 5))
  return [
    { start: 0, end: easy, label: "Départ tranquille" },
    { start: easy, end: minutes - easy, label: "Allure où tu peux parler" },
    { start: minutes - easy, end: minutes, label: "Retour au calme" },
  ]
}
