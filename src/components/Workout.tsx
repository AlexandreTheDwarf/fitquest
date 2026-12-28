import { useState } from "react"
import { ArrowLeft, ChevronRight, Play, HeartPulse, Footprints, Dumbbell, Flame } from "lucide-react"
import { type Exercise, type State, type Plan, type Update } from "../domain/model"
import { lastWeight, performances, matches, details } from "../domain/history"
import { start } from "../domain/workout"
import { ExerciseVisual } from "./ExerciseVisual"
import { dateLabel, OldRecord } from "./History"
import { Tracker } from "./Tracker"
import { pressStep, programSteps } from "../domain/programs"
import { PressSelector } from "./Press"
import { WeekExample, CardioGuide } from "./ProgramGuide"

export function Advice() {
  return (
    <p className="note">
      Ces exemples sont modulables. En cas de douleur au dos, fais valider les mouvements par un professionnel
      de santé. Arrête tout exercice douloureux. Tu peux toujours passer une étape.
    </p>
  )
}
export function Machine({ data, exercise: e }: { data: State; exercise: Exercise }) {
  const last = lastWeight(data, e)
  const recent = performances(data, e)
  const older = data.legacy.filter((s) => matches(s, e))
  return (
    <div className="machine">
      <ExerciseVisual exercise={e} />
      <small>
        {e.english && (
          <>
            <span lang="en">{e.english}</span> ·{" "}
          </>
        )}
        {e.area}
      </small>
      {pressStep(e) && (
        <small className="accent">Presse inclinée · chariot verrouillé avant tout changement de pieds.</small>
      )}
      <p>
        {e.setup} {e.note}
      </p>
      <small>Autre option · {e.alternative}</small>
      {!e.cardio && <small>Dernière charge · {last === undefined ? "aucune saisie" : last + " kg"}</small>}
      <details>
        <summary>Performances ({recent.length + older.length})</summary>
        {!recent.length && !older.length && <p>Pas encore de données pour cet exercice.</p>}
        {recent.map((a, i) => (
          <div key={i} className="line">
            {dateLabel(a.date)}
            <small>{details(a)}</small>
          </div>
        ))}
        {older.map((s) => (
          <OldRecord key={s.id} row={s} />
        ))}
      </details>
    </div>
  )
}
export function PlanCards({ plans, select }: { plans: Plan[]; select: (p: Plan) => void }) {
  return (
    <div className="plans">
      {plans.map((p, i) => {
        const Icon = [Flame, Footprints, Dumbbell, HeartPulse][i % 4]
        return (
          <button key={p.id} className={"plan tint" + (i % 4)} onClick={() => select(p)}>
            <span className="emblem">
              <Icon />
            </span>
            <span className="grow">
              <b>{p.name}</b>
              <small>
                {p.exerciseIds.length} étape{p.exerciseIds.length !== 1 ? "s" : ""} · {p.duration}
              </small>
            </span>
            <ChevronRight size={19} />
          </button>
        )
      })}
    </div>
  )
}
export function ExerciseRow({
  data,
  exercise: e,
  solo,
}: {
  data: State
  exercise: Exercise
  solo?: () => void
}) {
  return (
    <details>
      <summary>
        {e.name}
        {e.optional ? " · facultatif" : ""}
        <small>
          {e.cardio
            ? "Durée libre · repère de " + e.reps + " min"
            : e.sets +
              (e.sets === 1 ? " série × " : " séries × ") +
              e.reps +
              (e.id === "glute-kickback" ? " rép. par côté · repos " : " rép. · repos ") +
              e.rest +
              " s"}
        </small>
      </summary>
      <Machine data={data} exercise={e} />
      {solo && (
        <button className="primary full" onClick={solo}>
          <Play />
          Faire cet exercice seul
        </button>
      )}
    </details>
  )
}
type Props = {
  data: State
  update: Update
  selected: Plan | null
  select: (p: Plan | null) => void
  complete: (id: string) => void
}
export function Workout({ data, update, selected, select, complete }: Props) {
  const [bike, setBike] = useState(false)
  const [excluded, setExcluded] = useState<string[]>([])
  function toggle(id: string) {
    setExcluded((values) => (values.includes(id) ? values.filter((key) => key !== id) : [...values, id]))
  }
  if (data.active) return <Tracker draft={data.active} data={data} update={update} complete={complete} />
  function launch(name: string, list: Exercise[]) {
    const active = start(name, list)
    update((s) => (s.active ? s : { ...s, active }))
    select(null)
  }
  if (!selected)
    return (
      <>
        <h1>Choisis ta séance</h1>
        <PlanCards plans={data.plans} select={select} />
        {!data.plans.length && <p>Crée ton premier programme dans les réglages.</p>}
        <WeekExample plans={data.plans} select={select} />
        <Advice />
        <section className="panel">
          <h2>Catalogue des exercices</h2>
          {data.exercises.map((e) => (
            <ExerciseRow key={e.id} exercise={e} data={data} solo={() => launch(e.name, [e])} />
          ))}
          {!data.exercises.length && <p>Ajoute un exercice dans les réglages.</p>}
        </section>
      </>
    )
  const alternative =
    selected.id === "cardio" &&
    selected.exerciseIds.length === 1 &&
    selected.exerciseIds[0] === "treadmill" &&
    data.exercises.find((e) => e.id === "bike")
  const available = programSteps(selected, data.exercises, !!alternative && bike, [])
  const positions = available.filter(pressStep)
  const exercises = programSteps(selected, data.exercises, !!alternative && bike, excluded)
  const sets = exercises.reduce((total, e) => total + (e.cardio ? 0 : e.sets), 0)
  return (
    <div className="narrow stack">
      <div className="row plan-header">
        <button className="link" onClick={() => select(null)}>
          <ArrowLeft />
          Programmes
        </button>
        <span className="eyebrow">{selected.duration}</span>
      </div>
      <section>
        <h1>{selected.name}</h1>
        <p>{selected.description}</p>
      </section>
      {alternative && (
        <div className="row">
          <button aria-pressed={!bike} onClick={() => setBike(false)}>
            Tapis de marche
          </button>
          <button aria-pressed={bike} onClick={() => setBike(true)}>
            Vélo
          </button>
        </div>
      )}
      {positions.length > 1 && <PressSelector positions={positions} excluded={excluded} toggle={toggle} />}
      {exercises.length === 1 && <CardioGuide exercise={exercises[0]} />}
      <Advice />
      <button
        disabled={!exercises.length}
        className="primary full start-plan"
        onClick={() => launch(selected.name, exercises)}
      >
        <Play />
        Démarrer la séance
      </button>
      <section className="panel">
        <h2>Au programme</h2>
        {!!sets && (
          <small>
            {sets} série{sets > 1 ? "s" : ""} de renforcement, options comprises. Ajuste selon ton confort.
          </small>
        )}
        {!exercises.length && <p>Sélectionne au moins une étape.</p>}
        {exercises.map((e) => (
          <ExerciseRow key={e.id} data={data} exercise={e} />
        ))}
      </section>
    </div>
  )
}
