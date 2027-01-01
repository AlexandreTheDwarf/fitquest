import type { Activity, Exercise, OldSession, State } from "./model"

export function matches(s: OldSession, e: Pick<Exercise, "name" | "id">) {
  return s.exerciseId ? s.exerciseId === e.id : s.exercise === e.name
}
export function performances(data: State, exercise: Pick<Exercise, "id" | "name">) {
  return data.sessions.flatMap((s) =>
    s.items.filter((a) => a.id === exercise.id).map((a) => ({ ...a, date: s.date })),
  )
}
export function lastWeight(data: State, e: Exercise) {
  const results = [
    ...performances(data, e).map((a) => ({ date: a.date, weights: a.sets.map((s) => s.weight) })),
    ...data.legacy.filter((s) => matches(s, e)).map((s) => ({ date: s.date, weights: s.weights ?? [] })),
  ].sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
  for (const item of results) {
    const value = item.weights
      .slice()
      .reverse()
      .find((w) => w !== null)
    if (value !== undefined) return value
  }
  return undefined
}
export function details(a: Activity) {
  if (!a.cardio)
    return a.sets
      .map((s) => `S${s.index} · ${s.reps} rép.${s.weight === null ? "" : " × " + s.weight + " kg"}`)
      .join("   /   ")
  const { seconds, speed, incline, distance } = a.cardio
  return [
    Math.floor(seconds / 60) + " min " + (seconds % 60) + " s",
    speed === null ? "" : speed + " km/h",
    incline === null ? "" : incline + " %",
    distance === null ? "" : distance + " km",
  ]
    .filter(Boolean)
    .join(" · ")
}
