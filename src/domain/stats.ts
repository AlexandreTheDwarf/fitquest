import { matches } from "./history"
import type { Session, State } from "./model"

export function totals(sessions: Session[]) {
  const items = sessions.flatMap((s) => s.items)
  const rows = items.flatMap((item) => item.sets)
  return {
    count: sessions.length,
    duration: sessions.reduce((total, s) => total + s.duration, 0),
    reps: rows.reduce((total, r) => total + r.reps, 0),
    cardio: items.reduce((total, a) => total + (a.cardio?.seconds ?? 0), 0),
    distanceCount: items.filter((a) => a.cardio?.distance != null).length,
    distance: items.reduce((total, a) => total + (a.cardio?.distance ?? 0), 0),
  }
}
export function duration(seconds: number) {
  const h = Math.floor(seconds / 3600),
    m = Math.floor((seconds % 3600) / 60)
  return [h ? h + " h" : "", m ? m + " min" : "", seconds % 60 || !seconds ? (seconds % 60) + " s" : ""]
    .filter(Boolean)
    .join(" ")
}
export const metrics = {
  load: ["Dernière charge saisie", "kg"],
  reps: ["Répétitions effectuées", "rép."],
  minutes: ["Durée cardio", "min"],
  speed: ["Vitesse", "km/h"],
  distance: ["Distance", "km"],
  incline: ["Inclinaison", "%"],
}
export type Metric = keyof typeof metrics
export type Point = { date: string; value: number }
export function series(data: State, exercise: { id: string; name: string }, metric: Metric) {
  const points: Point[] = []
  function add(date: string, value?: number | null) {
    if (value !== undefined && value !== null) points.push({ date, value })
  }
  for (const s of data.sessions) {
    for (const a of s.items) {
      if (a.id !== exercise.id) continue
      if (a.cardio) {
        if (metric === "minutes") add(s.date, a.cardio.seconds / 60)
        if (metric === "speed" || metric === "distance" || metric === "incline") add(s.date, a.cardio[metric])
      } else {
        if (metric === "load")
          add(
            s.date,
            a.sets
              .slice()
              .reverse()
              .find((r) => r.weight !== null)?.weight,
          )
        if (metric === "reps")
          add(
            s.date,
            a.sets.reduce((sum, r) => sum + r.reps, 0),
          )
      }
    }
  }
  for (const s of data.legacy) {
    if (!matches(s, exercise)) continue
    if (metric === "minutes") add(s.date, s.cardioMinutes)
    if (metric === "load")
      add(
        s.date,
        s.weights
          ?.slice()
          .reverse()
          .find((w) => w !== null),
      )
    if (metric === "reps")
      add(
        s.date,
        s.actualReps?.reduce((sum, r) => sum + r, 0),
      )
  }
  return points.sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
}
