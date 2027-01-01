import type { State } from "./model"

export function upsert<T extends { id: string }>(all: T[], item: T): T[] {
  return all.some((a) => a.id === item.id) ? all.map((a) => (a.id === item.id ? item : a)) : [...all, item]
}
export function removeExercise(state: State, id: string): State {
  return {
    ...state,
    exercises: state.exercises.filter((e) => e.id !== id),
    plans: state.plans
      .map((p) => ({ ...p, exerciseIds: p.exerciseIds.filter((key) => key !== id) }))
      .filter((p) => p.exerciseIds.length),
  }
}
export function move(ids: string[], from: number, to: number) {
  if (from < 0 || to < 0 || from >= ids.length || to >= ids.length) return ids
  const copy = ids.slice()
  copy.splice(to, 0, ...copy.splice(from, 1))
  return copy
}
