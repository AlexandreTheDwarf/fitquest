import { z } from "zod"

export const pressArts = ["press-low-close", "press-wide", "press-mid-close", "press-high-close"] as const
// Les anciennes illustrations restent valides dans le catalogue et les séances ouvertes.
export const oldPressNames = {
  "press-center": "Presse · pieds centrés",
  "press-high": "Presse · pieds hauts",
  "press-high-wide": "Presse · hauts et écartés",
} as const
const allPressArts = [
  ...pressArts,
  ...(Object.keys(oldPressNames) as (keyof typeof oldPressNames)[]),
] as const
export type PressArt = (typeof allPressArts)[number]
export function isPressArt(art: string): art is PressArt {
  return allPressArts.some((value) => value === art)
}
export const artNames = [
  ...allPressArts,
  "calf-raise",
  "seated-curl",
  "triceps-pushdown",
  "treadmill",
  "bike",
  "hip-abductor",
  "glute-bridge",
  "glute-kickback",
  "leg-press",
  "leg-curl",
  "leg-extension",
  "chest-press-machine",
  "seated-row",
  "lat-pulldown",
  "free",
] as const
const id = z.string().regex(/^[A-Za-z0-9_-]{1,100}$/)
const name = z
  .string()
  .max(200)
  .refine((s) => !!s.trim())
const text = z.string().max(2000)
const count = z.int().nonnegative()
const positive = z.int().positive()
const value = z.number().nonnegative().max(Number.MAX_SAFE_INTEGER)
const iso = z.iso.datetime()
const rest = count.max(3600)
export const unique = (list: { id: string }[]) => new Set(list.map((item) => item.id)).size === list.length
const baseExercise = z.strictObject({
  id,
  name,
  area: name,
  sets: positive.max(100),
  reps: positive.max(9999),
  note: text,
  icon: text,
})
export const intervalSchema = z.strictObject({
  minutes: positive.max(180),
  speed: z.number().min(0.1).max(20),
  incline: z.number().min(0).max(20),
})
export const walkSchema = z.strictObject({
  guided: z.boolean(),
  stages: z
    .array(intervalSchema)
    .min(1)
    .max(20)
    .refine((rows) => rows.reduce((n, r) => n + r.minutes, 0) <= 360),
})
export type Walk = z.infer<typeof walkSchema>
export type Interval = z.infer<typeof intervalSchema>
export const exerciseSchema = baseExercise
  .extend({
    english: text,
    setup: text,
    alternative: text,
    rest,
    optional: z.boolean(),
    cardio: z.boolean(),
    art: z.enum(artNames),
    walk: walkSchema.optional(),
    photo: z
      .string()
      .max(400000)
      .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/)
      .optional(),
  })
  .refine((e) => !e.walk || (e.cardio && e.art === "treadmill"))
export const planSchema = z.strictObject({
  id,
  name,
  description: text,
  duration: text,
  exerciseIds: z
    .array(id)
    .min(1)
    .max(100)
    .refine((ids) => new Set(ids).size === ids.length),
})
export const rewardSchema = z.strictObject({ id, name, cost: value.positive(), description: text })
const redeemed = z.strictObject({
  id,
  rewardId: id.optional(),
  name,
  cost: value.positive().nullable(),
  date: iso.nullable(),
})
const legacySession = z
  .strictObject({
    id,
    date: iso,
    exercise: name,
    sets: positive.max(100),
    reps: positive,
    xp: count,
    duration: count.optional(),
    weights: z.array(value.nullable()).max(100).optional(),
    completedSets: count.optional(),
    actualReps: z.array(positive).optional(),
    exerciseId: id.optional(),
    plan: name.optional(),
    cardioMinutes: value.optional(),
  })
  .refine(
    (s) =>
      (!s.actualReps || s.actualReps.length === s.sets) &&
      (s.completedSets === undefined || s.completedSets === s.sets),
  )
const oldData = {
  sessions: z.array(legacySession).refine(unique),
  rewards: z.array(rewardSchema).refine(unique),
}
export const v1Schema = z.strictObject({
  ...oldData,
  totalXp: count,
  coins: value,
  exercises: z.array(baseExercise).refine(unique),
  redeemed: z.array(z.strictObject({ id, name, cost: value.positive(), date: iso })).refine(unique),
})
export const v0Schema = z.strictObject({ ...oldData, xp: count, redeemed: z.array(id) })
export type Exercise = z.infer<typeof exerciseSchema>
export type Plan = z.infer<typeof planSchema>
export type Reward = z.infer<typeof rewardSchema>
export type OldSession = z.infer<typeof legacySession>

const input = z.string().max(12)
const row = z
  .strictObject({ reps: input, weight: input, done: z.boolean() })
  .refine((r) => !r.done || validRow(r))
export function decimal(s: string) {
  return /^\d+(?:[.,]\d+)?$/.test(s) ? Number(s.replace(",", ".")) : NaN
}
export function validRow(r: { reps: string; weight: string }) {
  return (
    /^\d+$/.test(r.reps) &&
    Number(r.reps) > 0 &&
    Number(r.reps) <= 9999 &&
    (r.weight === "" || decimal(r.weight) <= 99999)
  )
}
const cardio = z.strictObject({
  seconds: positive.max(86400),
  speed: value.max(1000).nullable(),
  incline: z.number().min(-100).max(100).nullable(),
  distance: value.max(9999).nullable(),
})
const activity = z
  .strictObject({
    id,
    name,
    sets: z
      .array(
        z.strictObject({
          index: positive.max(100),
          reps: positive.max(9999),
          weight: value.max(99999).nullable(),
        }),
      )
      .max(100),
    cardio: cardio.nullable(),
  })
  .refine((a) =>
    a.cardio
      ? a.sets.length === 0
      : a.sets.length > 0 && a.sets.every((r, i) => !i || a.sets[i - 1].index < r.index),
  )
const session = z
  .strictObject({
    id,
    date: iso,
    name,
    duration: count,
    xp: count,
    coins: count,
    partial: z.boolean(),
    items: z.array(activity).min(1).max(100).refine(unique),
  })
  .refine((s) => s.items.reduce((t, a) => t + (a.cardio?.seconds ?? 0), 0) <= s.duration)
const step = z
  .strictObject({
    exercise: exerciseSchema,
    rows: z.array(row).max(100),
    ms: count.max(1e14),
    fields: z.strictObject({ minutes: input, speed: input, incline: input, distance: input }),
    result: cardio.nullable(),
    skippedSeconds: count.max(21600).optional(),
    notify: z.boolean().optional(),
  })
  .refine((s) => (s.skippedSeconds === undefined && s.notify === undefined) || !!s.exercise.walk?.guided)
  .refine((s) =>
    s.exercise.cardio
      ? s.rows.length === 0 && (!s.result || s.result.seconds * 1000 === s.ms)
      : s.rows.length === s.exercise.sets && !s.result,
  )
const draft = z
  .strictObject({
    id,
    name,
    index: count,
    steps: z.array(step).min(1).max(100),
    since: count.nullable(),
    restUntil: count.nullable(),
    autoRest: z.boolean(),
    vibrate: z.boolean().optional(),
  })
  .refine(
    (d) =>
      d.index < d.steps.length &&
      unique(d.steps.map((s) => s.exercise)) &&
      d.steps.every((s, i) => i < d.index || (!s.result && (i === d.index || !s.rows.some((r) => r.done)))),
  )
export const avatars = ["renard", "chat", "loup", "panda"] as const
export const frames = ["Améthyste", "Jade", "Aurore", "Soleil", "Constellation"] as const
export const titles = ["Aventurière", "Exploratrice", "Gardienne", "Légende"] as const
export const stateSchema = z
  .strictObject({
    totalXp: count.max(1e14),
    coins: value.max(1e14),
    sessions: z.array(session).refine(unique),
    legacy: z.array(legacySession).refine(unique),
    exercises: z.array(exerciseSchema).refine(unique),
    plans: z.array(planSchema).refine(unique),
    rewards: z.array(rewardSchema).refine(unique),
    redeemed: z.array(redeemed).refine(unique),
    active: draft.nullable(),
    profile: z.strictObject({
      name,
      avatar: z.enum(avatars),
      title: z.enum(titles),
      frame: z.enum(frames).optional(),
      motion: z.boolean(),
    }),
  })
  .refine((s) => {
    const ids = new Set(s.exercises.map((e) => e.id))
    return (
      s.plans.every((p) => p.exerciseIds.every((key) => ids.has(key))) &&
      !s.sessions.some((w) => w.id === s.active?.id) &&
      s.sessions.reduce((sum, w) => sum + w.xp, 0) <= s.totalXp
    )
  })
export type State = z.infer<typeof stateSchema>
export type Draft = NonNullable<State["active"]>
export type Step = Draft["steps"][number]
export type Session = State["sessions"][number]
export type Activity = Session["items"][number]
export type Update = (fn: (data: State) => State) => void
export const uid = () => crypto.randomUUID()
