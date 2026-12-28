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
  const known = performances(data, e).flatMap((a) =>
    a.sets
      .slice()
      .reverse()
      .map((s) => s.weight),
  )
  return (
    known.find((w) => w !== null) ??
    data.legacy
      .filter((s) => matches(s, e))
      .flatMap((s) => s.weights?.slice().reverse() ?? [])
      .find((w) => w !== null)
  )
}
export function details(a: Activity) {
  if (!a.cardio)
    return a.sets
      .map((s, i) => `S${i + 1} · ${s.reps} rép.${s.weight === null ? "" : " × " + s.weight + " kg"}`)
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
