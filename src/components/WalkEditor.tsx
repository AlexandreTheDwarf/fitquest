import { Plus, Trash2 } from "lucide-react"
import type { Exercise } from "../domain/model"
import {
  exampleWalk,
  formOf,
  parseWalk,
  totalMinutes,
  isStrengthWalk,
  strengthWalk,
  type WalkForm,
  type StageFields,
} from "../domain/walk"

type Props = { exercise: Exercise; form?: WalkForm; change: (next: WalkForm) => void; compact: boolean }
const columns = [
  ["minutes", "Minutes"],
  ["speed", "Vitesse (km/h)"],
  ["incline", "Pente (%)"],
] as const
export function WalkEditor({ exercise: e, form, change, compact }: Props) {
  const example = exampleWalk(e)
  const preset = isStrengthWalk(e)
  const values = form ?? formOf(preset ? strengthWalk(e) : (e.walk ?? example))
  const { stages, guided } = values
  const walk = parseWalk(values)
  const summary =
    guided && walk
      ? totalMinutes(walk) + " min · " + stages.length + " palier" + (stages.length === 1 ? "" : "s")
      : guided
        ? "À vérifier"
        : "Marche libre"
  function edit(i: number, field: keyof StageFields, value: string) {
    change({ ...values, stages: stages.map((s, k) => (k === i ? { ...s, [field]: value } : s)) })
  }
  const content = (
    <>
      {!preset && (
        <div className="walk-mode grid2">
          <button aria-pressed={guided} onClick={() => change({ ...values, guided: true })}>
            Par paliers
          </button>
          <button aria-pressed={!guided} onClick={() => change({ ...values, guided: false })}>
            Marche libre
          </button>
        </div>
      )}
      {guided ? (
        <>
          <small>
            Exemple modifiable. Adapte les réglages à ton confort. Tu peux garder la pente à zéro.
          </small>
          <div className="stage-editor">
            <div className="stage-row" aria-hidden="true">
              <span>Nº</span>
              <span>Min</span>
              <span>km/h</span>
              <span>Pente %</span>
            </div>
            {stages.map((s, i) => (
              <div key={i} className="stage-row">
                <b>{i + 1}</b>
                {columns.map(([field, label]) => (
                  <input
                    key={field}
                    aria-label={label + " du palier " + (i + 1)}
                    inputMode={field === "minutes" ? "numeric" : "decimal"}
                    maxLength={6}
                    value={s[field]}
                    onChange={(ev) => edit(i, field, ev.target.value)}
                  />
                ))}
                <button
                  type="button"
                  aria-label={"Retirer le palier " + (i + 1)}
                  disabled={stages.length === 1}
                  onClick={() => change({ ...values, stages: stages.filter((_, k) => i !== k) })}
                >
                  <Trash2 />
                </button>
              </div>
            ))}
          </div>
          {!walk && (
            <small className="warning" role="alert">
              Par palier, indique 1 à 180 minutes entières, 0,1 à 20 km/h et 0 à 20 % de pente. Durée totale
              limitée à 360 min.
            </small>
          )}
          <div className="row wrap">
            <button
              type="button"
              className="grow"
              disabled={stages.length >= 20}
              onClick={() => change({ ...values, stages: [...stages, { ...stages[stages.length - 1] }] })}
            >
              <Plus />
              Ajouter un palier
            </button>
            <button
              type="button"
              className="link"
              onClick={() => change(formOf({ ...example, guided: true }))}
            >
              Réinitialiser
            </button>
          </div>
          <small>
            À chaque changement, FitQuest affiche la vitesse et la pente à régler sur le tapis. Les
            notifications du téléphone sont facultatives.
          </small>
        </>
      ) : (
        <small>Marche à ton rythme, sans consigne de vitesse ni de pente.</small>
      )}
      <small>
        {preset
          ? "Ces consignes s’appliqueront aux prochaines séances après enregistrement."
          : "Tes choix sont mémorisés au démarrage."}
      </small>
    </>
  )
  if (compact)
    return (
      <details className="panel walk-compact">
        <summary>
          {e.name}
          <small>{summary} · Modifier</small>
        </summary>
        <div className="stack">{content}</div>
      </details>
    )
  return (
    <section className="panel walk-editor stack">
      <div className="row wrap">
        <h2 className="grow">{preset ? "Consignes du tapis" : "Ma marche"}</h2>
        <strong className="accent" aria-live="polite">
          {summary}
        </strong>
      </div>
      {content}
    </section>
  )
}
