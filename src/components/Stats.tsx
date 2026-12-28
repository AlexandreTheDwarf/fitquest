import { useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { State } from "../domain/model"
import { activeDays, day, monday, week } from "../domain/progress"
import { metrics, series, totals, duration, type Metric } from "../domain/stats"
import { History } from "./History"
import { useClock } from "../services/useClock"

const short = (date: Date) => date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })
const pretty = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 2 })
function Trend({ data }: { data: State }) {
  const options = new Map<string, { name: string; id: string; cardio: boolean }>()
  for (const s of data.sessions)
    for (const a of s.items) {
      if (!options.has(a.id)) options.set(a.id, { id: a.id, name: a.name, cardio: !!a.cardio })
    }
  for (const s of data.legacy) {
    const id = s.exerciseId ?? data.exercises.find((e) => e.name === s.exercise)?.id ?? s.exercise
    if (!options.has(id)) options.set(id, { name: s.exercise, id, cardio: s.cardioMinutes !== undefined })
  }
  const [key, select] = useState("")
  const [chosen, setMetric] = useState<Metric>()
  const exercise = options.get(key) ?? Array.from(options.values())[0]
  if (!exercise)
    return (
      <section className="panel">
        <h2>Progression par exercice</h2>
        <p>Enregistre une série ou du cardio pour découvrir ton premier graphique.</p>
      </section>
    )
  const list: Metric[] = exercise.cardio ? ["minutes", "distance", "speed", "incline"] : ["load", "reps"]
  const metric = chosen ?? (series(data, exercise, list[0]).length ? list[0] : list[1])
  const values = series(data, exercise, metric).slice(-6)
  const max = Math.max(...values.map((p) => Math.abs(p.value)))
  return (
    <section className="panel stack">
      <h2>Progression par exercice</h2>
      <div className="stack">
        <label>
          Exercice
          <select
            value={exercise.id}
            onChange={(event) => {
              select(event.target.value)
              setMetric(undefined)
            }}
          >
            {Array.from(options.values()).map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Mesure
          <select value={metric} onChange={(event) => setMetric(event.target.value as Metric)}>
            {list.map((k) => (
              <option key={k} value={k}>
                {metrics[k][0]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {values.length ? (
        <figure>
          <figcaption>Dernières mesures · {metrics[metric][1]}</figcaption>
          {values.map((p, i) => (
            <div className="bar row" key={i}>
              <span>{short(new Date(p.date))}</span>
              <div className="grow">
                <i
                  style={{ width: (max ? (Math.abs(p.value) * 100) / max : 0) + "%" }}
                  className={p.value < 0 ? "negative" : ""}
                />
              </div>
              <b>{pretty(p.value)}</b>
            </div>
          ))}
        </figure>
      ) : (
        <small>Aucune valeur enregistrée pour cette mesure.</small>
      )}
    </section>
  )
}

export function Stats({ data }: { data: State }) {
  const today = new Date(useClock(60000))
  const [anchor, setAnchor] = useState(today)
  const [filter, setFilter] = useState("")
  const [scope, setScope] = useState<"month" | "week" | "all">("all")
  const sessions = data.sessions
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
  const count = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate()
  const month = sessions.filter((s) => day(new Date(s.date)).slice(0, 7) === day(first).slice(0, 7))
  const days = activeDays(month)
  const weekly = week(sessions, anchor),
    summary = totals(weekly)
  const from = monday(anchor),
    to = new Date(from)
  to.setDate(from.getDate() + 6)
  const selection = filter
    ? sessions.filter((s) => day(new Date(s.date)) === filter)
    : scope === "all"
      ? sessions
      : scope === "week"
        ? weekly
        : month
  function shift(n: number) {
    setAnchor(new Date(first.getFullYear(), first.getMonth() + n, 1))
    setScope("month")
    setFilter("")
  }
  return (
    <>
      <h1>Mon bilan</h1>
      <div className="grid2 stats">
        <div className="panel">
          <small>Séances au total</small>
          <h2>{sessions.length}</h2>
        </div>
        <div className="panel">
          <small>Temps total</small>
          <h2>
            {duration(totals(sessions).duration + data.legacy.reduce((n, s) => n + (s.duration ?? 0), 0))}
          </h2>
        </div>
      </div>
      <div className="plans align-top">
        <div className="stack">
          <section className="panel stack">
            <div className="row">
              <button onClick={() => shift(-1)} aria-label="Mois précédent">
                <ChevronLeft />
              </button>
              <h2 className="grow center">
                {first.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}
              </h2>
              <button onClick={() => shift(1)} aria-label="Mois suivant">
                <ChevronRight />
              </button>
            </div>
            <div className="calendar">
              {"LMMJVSD".split("").map((d, i) => (
                <small key={"d" + i}>{d}</small>
              ))}
              {Array.from({ length: count }, (_, i) => {
                const date = new Date(first.getFullYear(), first.getMonth(), i + 1),
                  key = day(date),
                  has = days.has(key)
                return (
                  <button
                    key={key}
                    style={i === 0 ? { gridColumnStart: ((first.getDay() + 6) % 7) + 1 } : undefined}
                    aria-label={short(date) + (has ? ", séance enregistrée" : "")}
                    aria-pressed={key === filter}
                    className={(has ? "trained " : "") + (key === day(today) ? "today" : "")}
                    onClick={() => {
                      setAnchor(date)
                      setFilter(key === filter ? "" : key)
                      setScope("month")
                    }}
                  >
                    {i + 1}
                  </button>
                )
              })}
            </div>
            <small>
              ● Jour de séance · {month.length} séance{month.length !== 1 ? "s" : ""} ce mois
            </small>
            <button
              onClick={() => {
                setAnchor(today)
                setScope("week")
                setFilter("")
              }}
            >
              Cette semaine
            </button>
          </section>
          <section className="panel stack">
            <span className="eyebrow">Bilan de la semaine</span>
            <h2>
              {short(from)} – {short(to)}
            </h2>
            <div className="grid2 stats">
              <div>
                <small>Séances</small>
                <b>{summary.count}</b>
              </div>
              <div>
                <small>Temps</small>
                <b>{duration(summary.duration)}</b>
              </div>
              <div>
                <small>Répétitions</small>
                <b>{summary.reps}</b>
              </div>
              <div>
                <small>Cardio</small>
                <b>{duration(summary.cardio)}</b>
              </div>
            </div>
            {summary.distance > 0 && <small>Distance renseignée · {pretty(summary.distance)} km</small>}
          </section>
        </div>
        <Trend data={data} />
      </div>
      <div className="row wrap">
        {(["all", "month", "week"] as const).map((k, i) => (
          <button
            key={k}
            aria-pressed={!filter && scope === k}
            onClick={() => {
              setScope(k)
              setFilter("")
            }}
          >
            {["Tout", "Mois", "Semaine"][i]}
          </button>
        ))}
        {filter && <small>{short(anchor)}</small>}
      </div>
      <History data={data} sessions={selection} />
    </>
  )
}
