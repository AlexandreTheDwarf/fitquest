import { decimal, walkSchema, type Exercise, type Interval, type Walk, type Step } from "./model"

export const isTreadmill = (e: Exercise) => e.cardio && e.art === "treadmill"
export const isStrengthWalk = (e: Exercise) =>
  isTreadmill(e) && (e.id === "treadmill-warmup" || e.id === "treadmill-cooldown")
// Une séance déjà ouverte en marche libre garde son mode jusqu'à la fin.
export const hasWalkTarget = (e: Exercise) => isStrengthWalk(e) && !!e.walk?.guided
export const frenchNumber = (n: number) => String(n).replace(".", ",")
export const totalMinutes = (walk: Walk) => walk.stages.reduce((n, stage) => n + stage.minutes, 0)
export const stageLabel = (s: Interval) =>
  s.minutes + " min à " + frenchNumber(s.speed) + " km/h · pente " + frenchNumber(s.incline) + " %"

export function exampleWalk(e: Exercise): Walk {
  const minutes = Math.min(e.reps, 180)
  const easy = Math.max(1, Math.round(minutes / 5))
  const gentle = { minutes: easy, speed: e.id === "treadmill-cooldown" ? 2.5 : 3, incline: 0 }
  const simple = e.id !== "treadmill" || minutes < 3
  return {
    guided: e.id === "treadmill" || isStrengthWalk(e),
    stages: simple
      ? [{ ...gentle, minutes }]
      : [gentle, { minutes: minutes - 2 * easy, speed: 3.5, incline: 1 }, { ...gentle }],
  }
}

// La V1 enregistrait « libre » même sans intervention. Ne jamais activer
// ses anciens paliers inactifs ni remplacer un parcours guidé personnalisé.
export function strengthWalk(e: Exercise): Walk {
  return e.walk?.guided ? e.walk : exampleWalk(e)
}

export type StageFields = Record<keyof Interval, string>
export type WalkForm = { guided: boolean; stages: StageFields[] }
export function formOf(walk: Walk): WalkForm {
  return {
    guided: walk.guided,
    stages: walk.stages.map((s) => ({
      minutes: String(s.minutes),
      speed: frenchNumber(s.speed),
      incline: frenchNumber(s.incline),
    })),
  }
}

export function parseWalk(form: WalkForm): Walk | null {
  const result = walkSchema.safeParse({
    guided: form.guided,
    stages: form.stages.map((r) => ({
      minutes: decimal(r.minutes),
      speed: decimal(r.speed),
      incline: decimal(r.incline),
    })),
  })
  return result.success ? result.data : null
}

// La marche libre conserve le dernier parcours valable pour la prochaine séance.
export function configureWalk(e: Exercise, form?: WalkForm): Exercise | null {
  if (!isTreadmill(e)) return e
  if (isStrengthWalk(e)) return { ...e, walk: strengthWalk(e) }
  const last = e.walk ?? exampleWalk(e)
  const walk = form ? parseWalk(form) : last
  if (!walk && form?.guided) return null
  return { ...e, walk: walk ?? { ...last, guided: false } }
}

export function phaseAt(walk: Walk, seconds: number) {
  let end = 0
  for (const [index, stage] of walk.stages.entries()) {
    end += stage.minutes * 60
    if (seconds < end) return { index, stage, remaining: end - seconds, end }
  }
  return { index: walk.stages.length, stage: null, remaining: 0, end }
}

// Sauter un palier fait avancer le guide seulement. Le chrono sportif reste inchangé.
export const guideTime = (step: Step, ms: number) => Math.floor(ms / 1000) + (step.skippedSeconds ?? 0)
export function skipStage(step: Step, ms: number, index: number): Step {
  const walk = step.exercise.walk
  if (!walk?.guided) return step
  const phase = phaseAt(walk, guideTime(step, ms))
  if (!phase.stage || phase.index !== index) return step
  return { ...step, skippedSeconds: (step.skippedSeconds ?? 0) + phase.remaining }
}

function verb(value: number, previous?: number) {
  if (previous === undefined) return "Règle"
  return value > previous ? "Augmente" : value < previous ? "Réduis" : "Garde"
}
export function instruction(walk: Walk, index: number, exercise?: Exercise) {
  const current = walk.stages[index]
  if (!current && exercise && isStrengthWalk(exercise)) {
    const end = exercise.id === "treadmill-warmup" ? "Échauffement terminé." : "Retour au calme terminé."
    return end + " Ralentis progressivement. Attends l’arrêt du tapis avant de descendre."
  }
  if (!current) return "Paliers terminés. Ralentis progressivement ou continue à ton rythme."
  const prev = walk.stages[index - 1]
  const { speed, incline } = current
  const a = verb(speed, prev?.speed),
    b = verb(incline, prev?.incline)
  return (
    a +
    " la vitesse à " +
    frenchNumber(speed) +
    " km/h" +
    (a === b ? " et " : ". " + b + " ") +
    "la pente à " +
    frenchNumber(incline) +
    " %."
  )
}
