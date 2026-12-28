import { useState } from "react"
import { ArrowLeft, ChevronRight, Play, HeartPulse, Footprints, Dumbbell, Flame } from "lucide-react"
import { type Exercise, type State, type Plan, type Update } from "../domain/model"
import { lastWeight, performances, matches, details } from "../domain/history"
import { start } from "../domain/workout"
import { ExerciseVisual } from "./ExerciseVisual"
import { dateLabel, OldRecord } from "./History"
import { Tracker } from "./Tracker"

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
                {p.exerciseIds.length} exercice{p.exerciseIds.length !== 1 ? "s" : ""} · {p.duration}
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
            : e.sets + " séries × " + e.reps + " rép. · repos " + e.rest + " s"}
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
  if (data.active) return <Tracker draft={data.active} data={data} update={update} complete={complete} />
  function launch(name: string, list: Exercise[]) {
    const active = start(name, list)
    update((s) => (s.active ? s : { ...s, active }))
    setBike(false)
    select(null)
  }
  if (!selected)
    return (
      <>
        <h1>Choisis ta séance</h1>
        <PlanCards plans={data.plans} select={select} />
        {!data.plans.length && <p>Crée ton premier programme dans les réglages.</p>}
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
  const exercises = selected.exerciseIds.map((id) =>
    alternative && bike ? alternative : data.exercises.find((e) => e.id === id)!,
  )
  return (
    <div className="narrow stack">
      <button
        className="link"
        onClick={() => {
          setBike(false)
          select(null)
        }}
      >
        <ArrowLeft />
        Programmes
      </button>
      <section>
        <span className="eyebrow">Séance guidée · {selected.duration}</span>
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
      <section className="panel">
        <h2>Au programme</h2>
        {exercises.map((e) => (
          <ExerciseRow key={e.id} data={data} exercise={e} />
        ))}
      </section>
      <Advice />
      <button className="primary full" onClick={() => launch(selected.name, exercises)}>
        <Play />
        Démarrer la séance
      </button>
    </div>
  )
}
