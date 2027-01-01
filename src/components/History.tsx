import { details } from "../domain/history"
import type { OldSession, Session, State } from "../domain/model"
import { fmt } from "../domain/workout"

export const dateLabel = (date: string) =>
  new Date(date).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })
export function Results({ session }: { session: Session }) {
  return (
    <>
      {session.items.map((a, i) => (
        <div key={i} className="line">
          <b>{a.name}</b>
          <small>{details(a)}</small>
        </div>
      ))}
      <p className="accent">
        +{session.xp} XP · +{session.coins} pièces
      </p>
    </>
  )
}
export function OldRecord({ row: s }: { row: OldSession }) {
  return (
    <div className="line">
      <b>{s.exercise}</b>
      <small>
        {dateLabel(s.date)} · {s.plan} {s.duration !== undefined && fmt(s.duration)} · +{s.xp} XP
      </small>
      {s.cardioMinutes !== undefined && <small>Cardio · {fmt(Math.round(s.cardioMinutes * 60))}</small>}
      {s.cardioMinutes === undefined && (
        <small>
          {s.actualReps ? s.actualReps.join(" / ") + " rép." : s.sets + " × " + s.reps + " rép. prévues"}
        </small>
      )}
      {s.weights?.length ? (
        <small>{s.weights.map((w) => (w === null ? "—" : w + " kg")).join(" / ")}</small>
      ) : null}
    </div>
  )
}
export function History({ data, sessions = data.sessions }: { data: State; sessions?: Session[] }) {
  return (
    <section className="panel">
      <h2>Historique</h2>
      {!sessions.length && <p>Aucune séance pour cette période.</p>}
      {sessions.map((s) => (
        <details key={s.id}>
          <summary>
            {s.name}
            {s.partial ? " · partielle" : ""}
            <small>
              {dateLabel(s.date)} · {fmt(s.duration)} · +{s.xp} XP
            </small>
          </summary>
          <Results session={s} />
        </details>
      ))}
      {sessions === data.sessions && data.legacy.length > 0 && (
        <details>
          <summary>Anciennes activités ({data.legacy.length})</summary>
          <p>Enregistrées par exercice, elles sont exclues des décomptes de séances.</p>
          {data.legacy.map((s) => (
            <OldRecord key={s.id} row={s} />
          ))}
        </details>
      )}
    </section>
  )
}
