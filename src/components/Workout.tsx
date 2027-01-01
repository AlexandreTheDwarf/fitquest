import { useState } from "react"
import { ArrowLeft, ChevronRight, Play, HeartPulse, Footprints, Dumbbell, Flame } from "lucide-react"
import { type Exercise, type State, type Plan, type Update } from "../domain/model"
import { lastWeight, performances, matches, details } from "../domain/history"
import { start } from "../domain/workout"
import { planIntro } from "../domain/catalog"
import { MachinePhoto } from "./MachinePhoto"
import { safety } from "../domain/safety"
import { ExerciseVisual } from "./ExerciseVisual"
import { dateLabel, OldRecord } from "./History"
import { Tracker } from "./Tracker"
import { pressStep, programSteps } from "../domain/programs"
import { WalkEditor } from "./WalkEditor"
import {
  configureWalk,
  isTreadmill,
  isStrengthWalk,
  strengthWalk,
  stageLabel,
  totalMinutes,
  type WalkForm,
} from "../domain/walk"
import { PressSelector } from "./Press"
import { WeekExample, CardioGuide } from "./ProgramGuide"

export function Advice() {
  return (
    <p className="note">
      Exemples modulables. En cas de douleur au dos, demande un avis médical avant de commencer. Les images ne
      remplacent pas une démonstration en salle. Arrête en cas de douleur et passe l’étape si besoin.
    </p>
  )
}
export function Machine({
  data,
  exercise: e,
  showVisual = true,
}: {
  data: State
  exercise: Exercise
  showVisual?: boolean
}) {
  const last = lastWeight(data, e)
  const recent = performances(data, e)
  const older = data.legacy.filter((s) => matches(s, e))
  const guidance = (
    <>
      <small>
        {e.english && (
          <>
            <span lang="en">{e.english}</span> ·{" "}
          </>
        )}
        {e.area}
      </small>
      {e.setup && (
        <p>
          <b>Réglage</b> · {e.setup}
        </p>
      )}
      {e.note && (
        <p>
          <b>Geste</b> · {e.note}
        </p>
      )}
      {!showVisual && (
        <p className="safety">
          <b>Précaution</b> · {safety(e.art)}
        </p>
      )}
      {e.alternative && <small>Autre option · {e.alternative}</small>}
    </>
  )
  const load = !e.cardio && (
    <small className="load">Dernière charge · {last === undefined ? "aucune saisie" : last + " kg"}</small>
  )
  return (
    <div className="machine">
      {showVisual ? (
        <>
          <ExerciseVisual exercise={e} />
          <small className="safety">{safety(e.art)}</small>
          <div className="machine-tools">
            <div>
              {load}
              {e.cardio && <small>{e.area}</small>}
            </div>
            <MachinePhoto exercise={e} />
          </div>
        </>
      ) : (
        <>
          <div className="machine-tools">
            {load}
            <MachinePhoto exercise={e} />
          </div>
          {guidance}
        </>
      )}
      <details>
        <summary>
          {showVisual ? "Réglages, geste et historique" : "Performances"} ({recent.length + older.length})
        </summary>
        {showVisual && guidance}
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
  const target = isStrengthWalk(e) ? strengthWalk(e) : null
  return (
    <details>
      <summary className="exercise-summary">
        <span className="exercise-preview" aria-hidden="true">
          <ExerciseVisual exercise={e} />
        </span>
        <span className="exercise-label">
          {e.name}
          {e.optional && !target ? " · facultatif" : ""}
          <small>
            {target
              ? target.stages.map(stageLabel).join(" puis ")
              : e.cardio
                ? e.walk?.guided
                  ? totalMinutes(e.walk) + " min de paliers · durée libre"
                  : "Durée libre · repère de " + e.reps + " min"
                : e.sets +
                  (e.sets === 1 ? " série × " : " séries × ") +
                  e.reps +
                  (e.id === "glute-kickback" ? " rép. par côté · repos " : " rép. · repos ") +
                  e.rest +
                  " s"}
          </small>
        </span>
        <ChevronRight className="exercise-chevron" size={18} aria-hidden="true" />
      </summary>
      <Machine data={data} exercise={e} showVisual={false} />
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
  pending: boolean
  storageError: string
  select: (p: Plan | null) => void
  complete: (id: string) => void
}
export function Workout({ data, update, selected, select, complete, pending, storageError }: Props) {
  const [query, setQuery] = useState("")
  if (data.active)
    return (
      <Tracker
        draft={data.active}
        data={data}
        update={update}
        complete={complete}
        pending={pending}
        storageError={storageError}
      />
    )
  function launch(name: string, list: Exercise[]) {
    const steps = list.map((e) => configureWalk(e))
    if (!steps.length || !steps.every((e): e is Exercise => e !== null)) return
    const active = start(name, steps)
    const saved = new Map(
      steps.filter((e) => isTreadmill(e) && !isStrengthWalk(e)).map((e) => [e.id, e.walk]),
    )
    update((s) =>
      s.active
        ? s
        : {
            ...s,
            active,
            exercises: s.exercises.map((e) => (saved.has(e.id) ? { ...e, walk: saved.get(e.id) } : e)),
          },
    )
    select(null)
  }
  if (selected)
    return <PlanPreview key={selected.id} data={data} selected={selected} select={select} launch={launch} />
  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
  const words = normalize(query).split(/\s+/).filter(Boolean)
  const matchesQuery = data.exercises.filter((e) => {
    const haystack = normalize([e.name, e.english, e.area].join(" "))
    return words.every((word) => haystack.includes(word))
  })
  return (
    <>
      <h1>Choisis ta séance</h1>
      <PlanCards plans={data.plans} select={select} />
      {!data.plans.length && <p>Crée ton premier programme dans les réglages.</p>}
      <WeekExample plans={data.plans} select={select} />
      <Advice />
      <section className="panel">
        <h2>Catalogue des exercices</h2>
        <label className="catalog-search">
          Rechercher une machine
          <input
            type="search"
            placeholder="Nom, zone ou nom anglais…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <small role="status">
          {matchesQuery.length} exercice{matchesQuery.length !== 1 ? "s" : ""}
        </small>
        {matchesQuery.map((e) => (
          <ExerciseRow key={e.id} exercise={e} data={data} solo={() => launch(e.name, [e])} />
        ))}
        {!data.exercises.length ? (
          <p>Ajoute un exercice dans les réglages.</p>
        ) : (
          !matchesQuery.length && <p>Aucun résultat. Essaie un autre nom ou une autre zone.</p>
        )}
      </section>
    </>
  )
}
function PlanPreview({
  data,
  selected,
  select,
  launch,
}: {
  data: State
  selected: Plan
  select: Props["select"]
  launch: (name: string, list: Exercise[]) => void
}) {
  // Les choix appartiennent à cette préparation et ne sont pas conservés après sa fermeture.
  const [bike, setBike] = useState(false)
  const [walks, setWalks] = useState<Map<string, WalkForm>>(new Map())
  const configure = (e: Exercise) => configureWalk(e, walks.get(e.id))
  const [excluded, setExcluded] = useState<string[]>([])
  function toggle(id: string) {
    setExcluded((values) => (values.includes(id) ? values.filter((key) => key !== id) : [...values, id]))
  }
  const alternative =
    selected.id === "cardio" &&
    selected.exerciseIds.length === 1 &&
    selected.exerciseIds[0] === "treadmill" &&
    data.exercises.find((e) => e.id === "bike")
  const available = programSteps(selected, data.exercises, !!alternative && bike, [])
  const positions = available.filter(pressStep)
  const exercises = available.filter((e) => !excluded.includes(e.id))
  const targets = exercises.filter(isStrengthWalk)
  const steps = exercises.map(configure)
  const valid = steps.every((e): e is Exercise => e !== null)
  const sets = exercises.reduce((total, e) => total + (e.cardio ? 0 : e.sets), 0)
  return (
    <div className="narrow stack preview">
      <div className="row plan-header">
        <button className="link" onClick={() => select(null)}>
          <ArrowLeft />
          Programmes
        </button>
        <span className="eyebrow">{selected.duration}</span>
      </div>
      <section>
        <h1>{selected.name}</h1>
        <p>{planIntro(selected)}</p>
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
      {targets.length > 0 && (
        <section className="panel stack walk-plan">
          <h2 className="row">
            <Footprints /> Tapis guidé
          </h2>
          {targets.map((e) => (
            <div key={e.id}>
              <b>{e.name}</b>
              {strengthWalk(e).stages.map((s, i) => (
                <small key={i}>{stageLabel(s)}</small>
              ))}
            </div>
          ))}
        </section>
      )}
      {exercises
        .filter((e) => isTreadmill(e) && !isStrengthWalk(e))
        .map((e) => (
          <WalkEditor
            key={e.id}
            exercise={e}
            compact={exercises.length > 1}
            form={walks.get(e.id)}
            change={(form) => setWalks((prev) => new Map(prev).set(e.id, form))}
          />
        ))}
      {exercises.length === 1 && <CardioGuide exercise={exercises[0]} />}
      <Advice />
      {!valid && (
        <p className="warning" role="alert">
          Vérifie les paliers du tapis avant de démarrer.
        </p>
      )}
      <button
        disabled={!exercises.length || !valid}
        className="primary full start-plan"
        onClick={() => valid && launch(selected.name, steps)}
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
          <ExerciseRow key={e.id} data={data} exercise={configure(e) ?? e} />
        ))}
      </section>
    </div>
  )
}
