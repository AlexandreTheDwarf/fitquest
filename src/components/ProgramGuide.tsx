import { CalendarDays } from "lucide-react"
import type { Exercise, Plan } from "../domain/model"
import { cardioPhases } from "../domain/programs"

export function WeekExample({ plans, select }: { plans: Plan[]; select: (plan: Plan) => void }) {
  const choices = [
    ["Lundi", "glutes"],
    ["Mercredi", "upper"],
    ["Vendredi", "legs"],
    ["Dimanche · option", "cardio"],
  ].flatMap(([day, id]) => {
    const plan = plans.find((p) => p.id === id)
    return plan ? [{ day, plan }] : []
  })
  if (choices.length < 3) return null
  return (
    <details className="panel week-example">
      <summary>
        <CalendarDays />
        Exemple de semaine
      </summary>
      <p>
        Décale ou passe une séance selon ta récupération. Laisse au moins un jour de repos entre deux séances
        de renforcement du bas du corps.
      </p>
      <div className="stack">
        {choices.map(({ day, plan }) => (
          <button key={day} onClick={() => select(plan)}>
            <small>{day}</small>
            <b>{plan.name}</b>
          </button>
        ))}
      </div>
      <p>
        Au début, garde quelques répétitions en réserve. La fois suivante, reprends les mouvements
        confortables. Tu peux conserver les mêmes repères ou réduire les séries.
      </p>
    </details>
  )
}
export function CardioGuide({ exercise: e, seconds }: { exercise: Exercise; seconds?: number }) {
  if (!e.cardio || !["treadmill", "bike"].includes(e.id) || e.reps < 5) return null
  return (
    <section className="cardio-guide">
      <b>Exemple sur {e.reps} min · durée libre</b>
      {cardioPhases(e.reps).map(({ start, end, label }) => {
        const live = seconds !== undefined && seconds >= start * 60 && seconds < end * 60
        return (
          <div key={start} aria-current={live ? "step" : undefined}>
            <span>
              {start}–{end} min
            </span>
            {label}
          </div>
        )
      })}
      {seconds !== undefined && seconds >= e.reps * 60 && (
        <small>Fin du repère. Tu peux enregistrer ta durée ou continuer à ton rythme.</small>
      )}
    </section>
  )
}
