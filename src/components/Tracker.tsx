import { useEffect, useRef } from "react"
import { Check, Play, Pause, SkipForward, Plus, Minus, Timer, ArrowRight } from "lucide-react"
import { type State, type Update, type Draft, type Step, validRow } from "../domain/model"
import {
  activity,
  advance,
  cardioResult,
  check,
  editStep,
  elapsed,
  finish,
  fmt,
  pause,
  remaining,
  seconds,
} from "../domain/workout"
import { useClock } from "../services/useClock"
import { Machine, Advice } from "./Workout"
import { pressStep } from "../domain/programs"
import { WalkGuide } from "./WalkGuide"
import { guideTime, hasWalkTarget, phaseAt, skipStage } from "../domain/walk"
import { CardioGuide } from "./ProgramGuide"

type Props = {
  draft: Draft
  data: State
  update: Update
  complete: (id: string) => void
  pending: boolean
  storageError: string
}
export function Tracker({ draft: d, data, update, complete, pending, storageError }: Props) {
  useClock()
  const now = Date.now()
  const step = d.steps[d.index],
    e = step.exercise,
    paused = d.since === null
  const placements = d.steps.filter((s) => pressStep(s.exercise))
  const number = placements.indexOf(step) + 1
  const last = d.index === d.steps.length - 1,
    rest = remaining(d, now)
  const done = step.rows.filter((r) => r.done).length
  const previousRest = useRef(rest)
  const canVibrate = typeof navigator.vibrate === "function"
  const restEnded = d.restUntil !== null && rest === 0
  useEffect(() => {
    if (previousRest.current && restEnded && !paused && d.vibrate && canVibrate && !document.hidden)
      navigator.vibrate([120, 80, 120])
    previousRest.current = rest
  }, [rest, restEnded, paused, d.vibrate, canVibrate])
  const liveMs = elapsed(d, now) + step.ms
  const target = hasWalkTarget(e)
  const waiting = target && paused && step.ms === 0
  function change(fn: (v: Draft) => Draft) {
    update((s) => {
      if (s.active?.id !== d.id || s.active.index !== d.index) return s
      const active = fn(s.active)
      return active === s.active ? s : { ...s, active }
    })
  }
  function edit(fn: (s: Step) => Step) {
    change((current) => editStep(current, fn))
  }
  function end(include = false) {
    const count = d.steps.filter(activity).length + (include ? 1 : 0)
    const endedAt = Date.now()
    if (
      !window.confirm(
        count
          ? `Terminer la séance avec ${count} exercice${count === 1 ? "" : "s"} ? Seules les séries validées et le cardio enregistré seront retenus.`
          : "Aucun exercice validé. Quitter sans enregistrer cette séance ?",
      )
    )
      return
    update((s) => finish(s, d.id, endedAt, include))
    complete(d.id)
  }
  function next(include = false) {
    if (last) return end(include)
    change((current) => advance(current, Date.now(), include))
    window.scrollTo(0, 0)
  }
  return (
    <div className="stack narrow tracking">
      <div className="clock">
        <div className="row">
          <div className="grow">
            <small>
              {d.name} · {d.index + 1}/{d.steps.length}
            </small>
            <strong>{fmt(seconds(d, now))}</strong>
          </div>
          {rest > 0 && (
            <div className="rest">
              <small>Repos</small>
              <b>{fmt(rest)}</b>
            </div>
          )}
          {restEnded && !paused && (
            <strong role="status" className="rest-done">
              Repos fini
            </strong>
          )}
          {!waiting && (
            <button onClick={() => change((v) => pause(v, Date.now()))}>
              {paused ? (
                <>
                  <Play />
                  Reprendre
                </>
              ) : (
                <>
                  <Pause />
                  Pause
                </>
              )}
            </button>
          )}
        </div>
        <div
          className="progress"
          role="progressbar"
          aria-label="Étape en cours"
          aria-valuenow={d.index + 1}
          aria-valuemax={d.steps.length}
        >
          <i style={{ width: (100 * (d.index + 1)) / d.steps.length + "%" }} />
        </div>
      </div>
      {paused && !waiting && (
        <p className="note" role="status">
          {storageError
            ? "Pause non sauvegardée. Exporte ta progression avant de fermer."
            : pending
              ? "Enregistrement de la pause… Garde l’application ouverte."
              : "Pause enregistrée · tu peux fermer FitQuest."}
        </p>
      )}
      <section key={d.index} className="panel stack">
        <div className="row wrap step-title">
          <small className="grow">
            {last ? "Dernière étape" : "Ensuite · " + d.steps[d.index + 1].exercise.name}
          </small>
          <small className={storageError ? "unsaved" : "saved"}>
            {storageError ? "Non enregistré" : pending ? "Enregistrement…" : "✓ Enregistré"}
          </small>
        </div>
        <div>
          <span className="eyebrow">
            {number > 0 && placements.length > 1 && `Placement ${number}/${placements.length} · `}
            {target
              ? "Marche guidée"
              : e.optional
                ? "Étape facultative"
                : e.cardio
                  ? "Durée libre"
                  : "Charge libre"}
          </span>
          <h1>{e.name}</h1>
        </div>
        {e.walk?.guided && (
          <WalkGuide
            walk={e.walk}
            step={step}
            liveMs={liveMs}
            paused={paused}
            begin={waiting ? () => change((v) => (v.since === null ? pause(v, Date.now()) : v)) : undefined}
            toggle={(notify) => edit((s) => (s.exercise.walk?.guided ? { ...s, notify } : s))}
            stop={() =>
              edit((s) => ({
                ...s,
                notify: undefined,
                skippedSeconds: undefined,
                exercise: { ...s.exercise, walk: { ...e.walk!, guided: false } },
              }))
            }
            skip={(index) =>
              change((current) =>
                editStep(current, (s) => skipStage(s, s.ms + elapsed(current, Date.now()), index)),
              )
            }
          />
        )}
        {e.walk?.guided ? (
          <details className="walk-info">
            <summary>Consignes du tapis et historique</summary>
            <Machine data={data} exercise={e} />
          </details>
        ) : (
          <Machine data={data} exercise={e} />
        )}
        <fieldset disabled={paused && !target} className="stack">
          {e.cardio ? (
            <CardioActions
              step={step}
              liveMs={liveMs}
              waiting={waiting}
              last={last}
              edit={edit}
              next={next}
            />
          ) : (
            <>
              <div className="row">
                <h2 className="grow">
                  Séries · {done}/{step.rows.length}
                </h2>
                <button
                  aria-label="Retirer une série"
                  disabled={step.rows.length <= 1 || step.rows[step.rows.length - 1].done}
                  onClick={() =>
                    edit((s) => ({ ...s, rows: s.rows.slice(0, -1), exercise: { ...e, sets: e.sets - 1 } }))
                  }
                >
                  <Minus />
                </button>
                <button
                  aria-label="Ajouter une série"
                  disabled={step.rows.length >= 100}
                  onClick={() =>
                    edit((s) => ({
                      ...s,
                      rows: [...s.rows, { reps: String(e.reps), weight: "", done: false }],
                      exercise: { ...e, sets: e.sets + 1 },
                    }))
                  }
                >
                  <Plus />
                </button>
              </div>
              <div className="sets">
                <div className="set-row">
                  <span>N°</span>
                  <span>Rép.</span>
                  <span>kg (libre)</span>
                </div>
                {step.rows.map((r, i) => (
                  <div key={i} className={"set-row" + (r.done ? " done" : "")}>
                    <b>{i + 1}</b>
                    {(["reps", "weight"] as const).map((k) => (
                      <input
                        key={k}
                        aria-label={(k === "reps" ? "Répétitions" : "Charge en kg") + " série " + (i + 1)}
                        inputMode={k === "reps" ? "numeric" : "decimal"}
                        maxLength={12}
                        value={r[k]}
                        placeholder="—"
                        disabled={r.done}
                        onChange={(event) => {
                          const value = event.target.value
                          edit((s) => ({
                            ...s,
                            rows: s.rows.map((row, j) => (i === j ? { ...row, [k]: value } : row)),
                          }))
                        }}
                      />
                    ))}
                    {r.done ? (
                      <button
                        className="checked"
                        aria-label={"Corriger la série " + (i + 1)}
                        onClick={() =>
                          confirm("Rouvrir cette série pour la corriger ?") &&
                          change((v) => ({
                            ...editStep(v, (s) => ({
                              ...s,
                              rows: s.rows.map((row, j) => (i === j ? { ...row, done: false } : row)),
                            })),
                            restUntil: null,
                          }))
                        }
                      >
                        <Check />
                        Faite
                      </button>
                    ) : (
                      <button
                        disabled={!validRow(r)}
                        aria-label={"Valider la série " + (i + 1)}
                        onClick={() => change((v) => check(v, i, Date.now()))}
                      >
                        Valider
                      </button>
                    )}
                    {!validRow(r) && (
                      <small role="alert">Répétitions entières positives, charge positive ou vide.</small>
                    )}
                  </div>
                ))}
              </div>
              {done > 0 && (
                <button className="primary full" onClick={() => next()}>
                  {last
                    ? "Terminer la séance"
                    : number > 0 && pressStep(d.steps[d.index + 1].exercise)
                      ? "Placement suivant"
                      : "Exercice suivant"}
                  <ArrowRight />
                </button>
              )}
              <div className="row wrap">
                <label className="grow inline">
                  <input
                    type="checkbox"
                    checked={d.autoRest}
                    onChange={() => change((v) => ({ ...v, autoRest: !v.autoRest }))}
                  />
                  Repos auto
                </label>
                <label className="inline">
                  Repos (s)
                  <input
                    className="short"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="3600"
                    value={e.rest || ""}
                    placeholder="0"
                    onChange={(event) => {
                      const rest = Number(event.target.value)
                      if (Number.isInteger(rest) && rest >= 0 && rest <= 3600)
                        edit((s) => ({ ...s, exercise: { ...s.exercise, rest } }))
                    }}
                  />
                </label>
              </div>
              {canVibrate && (
                <label className="inline">
                  <input
                    type="checkbox"
                    checked={!!d.vibrate}
                    onChange={() => change((v) => ({ ...v, vibrate: !v.vibrate }))}
                  />
                  Vibrer en fin de repos
                </label>
              )}
              <button
                disabled={!rest && !e.rest}
                onClick={() => change((v) => ({ ...v, restUntil: rest ? null : Date.now() + e.rest * 1000 }))}
              >
                <Timer />
                {rest ? "Arrêter le repos · " + fmt(rest) : "Lancer le repos · " + fmt(e.rest)}
              </button>
              {restEnded && <small role="status">Repos écoulé. Repars à ton rythme.</small>}
            </>
          )}
          {!done && !e.cardio && (
            <button onClick={() => next()}>
              <SkipForward />
              {last ? "Passer et terminer" : "Passer l’exercice"}
            </button>
          )}
        </fieldset>
      </section>
      {(!last || (paused && !target)) && (
        <button className="link" onClick={() => end()}>
          Terminer la séance{e.cardio ? " sans ce cardio" : ""}
        </button>
      )}
      <Advice />
    </div>
  )
}

function CardioActions({
  step,
  liveMs,
  waiting,
  last,
  edit,
  next,
}: {
  step: Step
  liveMs: number
  waiting: boolean
  last: boolean
  edit: (fn: (s: Step) => Step) => void
  next: (include?: boolean) => void
}) {
  const e = step.exercise
  const target = hasWalkTarget(e)
  const finished = target && e.walk && !phaseAt(e.walk, guideTime(step, liveMs)).stage
  const valid = !!cardioResult(step, liveMs)
  const fields = (
    <div className="stack">
      <h2>Cardio · {fmt(Math.floor(liveMs / 1000))}</h2>
      <CardioGuide exercise={e} seconds={Math.floor(liveMs / 1000)} />
      {e.walk?.guided && (
        <small>Note les valeurs réelles du tapis. Les consignes ne sont pas ajoutées aux statistiques.</small>
      )}
      <small>
        La durée mesurée est utilisée si tu laisses les minutes vides. Les autres champs sont facultatifs.
      </small>
      <div className="grid2">
        {(
          [
            ["minutes", "Durée (min)"],
            ["speed", "Vitesse (km/h)"],
            ["incline", "Pente (%)"],
            ["distance", "Distance (km)"],
          ] as const
        ).map(([field, label]) => (
          <label key={field}>
            {label}
            <input
              inputMode="decimal"
              maxLength={12}
              value={step.fields[field]}
              onChange={(event) => {
                const value = event.target.value
                edit((s) => ({ ...s, fields: { ...s.fields, [field]: value } }))
              }}
              placeholder={field === "minutes" ? "Chrono" : "—"}
            />
          </label>
        ))}
      </div>
    </div>
  )
  const save = (
    <button className="primary full" disabled={!valid} onClick={() => next(true)}>
      <Check />
      {last ? "Enregistrer et terminer" : "Enregistrer le cardio"}
    </button>
  )
  const skip = (
    <button onClick={() => next()}>
      <SkipForward />
      {last ? "Passer et terminer" : "Passer l’exercice"}
    </button>
  )
  return (
    <>
      {!waiting &&
        (target ? (
          <details className="walk-info">
            <summary>Relevé du tapis · {fmt(Math.floor(liveMs / 1000))}</summary>
            {fields}
          </details>
        ) : (
          fields
        ))}
      {!valid && liveMs >= 1000 && <small role="alert">Vérifie la durée et les valeurs numériques.</small>}
      {(!target || finished) && save}
      {target ? (
        <details className="walk-info">
          <summary>{finished ? "Passer sans enregistrer" : "Interrompre ou passer"}</summary>
          <div className="stack">
            {!waiting && !finished && save}
            {skip}
          </div>
        </details>
      ) : (
        skip
      )}
    </>
  )
}
