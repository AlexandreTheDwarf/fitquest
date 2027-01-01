import {
  decimal,
  validRow,
  uid,
  type Activity,
  type State,
  type Session,
  type Draft,
  type Step,
  type Exercise,
} from "./model"
import { earn } from "./progress"
import { pressStep } from "./programs"
import { hasWalkTarget } from "./walk"

export const fmt = (seconds: number) =>
  [Math.floor(seconds / 60), Math.floor(seconds % 60)].map((n) => String(n).padStart(2, "0")).join(":")
export function prepare(exercise: Exercise): Step {
  return {
    exercise,
    rows: Array.from({ length: exercise.cardio ? 0 : exercise.sets }, () => ({
      reps: String(exercise.reps),
      weight: "",
      done: false,
    })),
    ms: 0,
    fields: { minutes: "", speed: "", incline: "", distance: "" },
    result: null,
  }
}
export function start(name: string, exercises: Exercise[], now = Date.now()): Draft {
  return {
    id: uid(),
    name,
    index: 0,
    steps: exercises.map(prepare),
    // L’installation sur le tapis ne compte pas comme un temps de marche.
    since: hasWalkTarget(exercises[0]) ? null : now,
    restUntil: null,
    autoRest: true,
  }
}
export const elapsed = (d: Draft, now: number) => (d.since === null ? 0 : Math.max(0, now - d.since))
export const seconds = (d: Draft, now: number) =>
  Math.floor((elapsed(d, now) + d.steps.reduce((sum, s) => sum + s.ms, 0)) / 1000)
export const remaining = (d: Draft, now: number) => Math.max(0, Math.ceil(((d.restUntil ?? 0) - now) / 1000))
export function editStep(d: Draft, fn: (step: Step) => Step): Draft {
  const steps = d.steps.slice()
  steps[d.index] = fn(steps[d.index])
  return { ...d, steps }
}
export function pause(d: Draft, now: number) {
  return {
    ...editStep(d, (s) => ({ ...s, ms: s.ms + elapsed(d, now) })),
    since: d.since === null ? now : null,
  }
}
function betweenPlacements(d: Draft) {
  const next = d.steps[d.index + 1]
  return !!next && pressStep(d.steps[d.index].exercise) && pressStep(next.exercise)
}
export function check(d: Draft, index: number, now: number): Draft {
  const s = d.steps[d.index],
    r = s.rows[index]
  if (!r || r.done || !validRow(r) || d.since === null) return d
  const next = editStep(d, (s) => ({
    ...s,
    rows: s.rows.map((r, i) => (i === index ? { ...r, done: true } : r)),
  }))
  if (
    d.autoRest &&
    s.exercise.rest &&
    (next.steps[d.index].rows.some((r) => !r.done) || betweenPlacements(d))
  )
    return { ...next, restUntil: now + s.exercise.rest * 1000 }
  return next
}
export function cardioResult(step: Step, ms: number): Activity["cardio"] {
  const { minutes, speed, incline, distance } = step.fields
  const seconds = minutes ? Math.round(decimal(minutes) * 60) : Math.floor(ms / 1000)
  const slope = incline.startsWith("-") ? -decimal(incline.slice(1)) : decimal(incline)
  if (
    !Number.isSafeInteger(seconds) ||
    seconds <= 0 ||
    seconds > 86400 ||
    (speed && !(decimal(speed) <= 1000)) ||
    (distance && !(decimal(distance) <= 9999)) ||
    (incline && !(Math.abs(slope) <= 100))
  )
    return null
  return {
    seconds,
    speed: speed ? decimal(speed) : null,
    distance: distance ? decimal(distance) : null,
    incline: incline ? slope : null,
  }
}
export function activity(step: Step): Activity | null {
  const sets = step.rows.flatMap((r, i) =>
    r.done ? [{ index: i + 1, reps: Number(r.reps), weight: r.weight ? decimal(r.weight) : null }] : [],
  )
  if (!sets.length && !step.result) return null
  return { id: step.exercise.id, name: step.exercise.name, sets, cardio: step.result }
}
// Durée saisie sur le tapis prioritaire sur le temps mesuré pendant cette étape.
function closeStep(d: Draft, now: number, saveCardio: boolean): Draft | null {
  const step = d.steps[d.index]
  const ms = step.ms + elapsed(d, now)
  const result = saveCardio && step.exercise.cardio ? cardioResult(step, ms) : null
  if (step.exercise.cardio && saveCardio && !result) return null
  return {
    ...editStep(d, (s) => ({ ...s, ms: result ? result.seconds * 1000 : ms, result })),
    since: null,
    restUntil: null,
  }
}
export function advance(d: Draft, now: number, saveCardio = false): Draft {
  const next = d.steps[d.index + 1]
  if (!next || (d.since === null && !hasWalkTarget(d.steps[d.index].exercise))) return d
  const closed = closeStep(d, now, saveCardio)
  // Le repos d’une série de presse continue pendant le changement de placement.
  const restUntil = betweenPlacements(d) && remaining(d, now) > 0 ? d.restUntil : null
  return closed
    ? { ...closed, index: d.index + 1, since: hasWalkTarget(next.exercise) ? null : now, restUntil }
    : d
}
export function finish(state: State, id: string, now: number, saveCardio = false): State {
  const d = state.active
  if (!d || d.id !== id || state.sessions.some((s) => s.id === id)) return state
  const closed = closeStep(d, now, saveCardio)
  if (!closed) return state
  const items = closed.steps.map(activity).filter((a): a is Activity => a !== null)
  if (!items.length) return { ...state, active: null }
  const partial = closed.steps.some(
    (s) => !s.exercise.optional && (s.exercise.cardio ? !s.result : s.rows.some((r) => !r.done)),
  )
  const { xp, coins } = earn(state.sessions, now)
  const session: Session = {
    id,
    name: d.name,
    items,
    partial,
    date: new Date(now).toISOString(),
    duration: seconds(closed, now),
    xp,
    coins,
  }
  return {
    ...state,
    sessions: [session, ...state.sessions],
    totalXp: state.totalXp + xp,
    coins: state.coins + coins,
    active: null,
  }
}
