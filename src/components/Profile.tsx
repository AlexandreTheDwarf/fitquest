import { useState } from "react"
import { CalendarDays, ScrollText, CheckCircle2 } from "lucide-react"
import { avatars, titles, type State, type Update } from "../domain/model"
import { day, week, level, activeDays } from "../domain/progress"
import { useClock } from "../services/useClock"

const colors = {
  renard: ["#ff9350", "#fff2db"],
  chat: ["#af88ef", "#ffebf9"],
  loup: ["#739ad1", "#e4efff"],
  panda: ["#f5ede3", "#fffaf4"],
}
export function Portrait({ animal }: { animal: State["profile"]["avatar"] }) {
  const [fur, cream] = colors[animal]
  const panda = animal === "panda"
  return (
    <svg viewBox="0 0 96 96" className="portrait" role="img" aria-label={"Avatar " + animal}>
      <circle cx="48" cy="48" r="46" fill="#453172" stroke="#ad82f6" strokeWidth="3" />
      <path d="M17 81Q24 62 48 59Q72 62 79 81Q48 106 17 81" fill="#9064ef" />
      <path d="M27 67L48 86L69 67" stroke="#ffe199" strokeWidth="4" fill="none" />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(48 0) scale(${side} 1)`}>
          {panda ? (
            <circle cx="22" cy="26" r="13" fill="#29233a" />
          ) : (
            <>
              <path d="M8 28Q33 4 34 14L32 51Z" fill={fur} />
              <path d="M17 29L29 20L27 40Z" fill="#8f4b65" />
            </>
          )}
        </g>
      ))}
      <path d="M13 57L19 39Q27 21 48 22Q69 21 77 39L83 57L69 68L48 77L27 68Z" fill={fur} />
      <path d="M14 56Q26 47 48 61Q70 47 82 56Q61 75 48 77Q35 75 14 56" fill={cream} />
      {[34, 62].map((x) => (
        <g key={x}>
          {panda && <ellipse cx={x} cy="48" rx="10" ry="12" fill="#302a44" />}
          <ellipse cx={x} cy="49" rx="4" ry="6" fill="#23182d" />
          <circle cx={x + 1} cy="47" r="1.7" fill="white" />
          <ellipse cx={x < 48 ? 26 : 70} cy="57" rx="5" ry="2" fill="#f697ac" />
        </g>
      ))}
      <path d="M43 58Q48 56 53 58Q48 68 43 58" fill="#281931" />
      <path d="M42 65Q48 70 54 65" fill="none" stroke="#37223e" strokeWidth="2" strokeLinecap="round" />
      <path d="M48 75L55 83L48 92L41 83Z" fill="#75f6df" stroke="#ffedac" strokeWidth="2" />
    </svg>
  )
}
export function Profile({ data, update }: { data: State; update: Update }) {
  const [profile, set] = useState(data.profile)
  const rank = level(data.totalXp)
  const [status, show] = useState("")
  return (
    <form
      className="panel stack"
      onChange={() => show("")}
      onSubmit={(event) => {
        event.preventDefault()
        const name = profile.name.trim()
        if (!name) return
        update((s) => ({ ...s, profile: { ...profile, name } }))
        show("Profil enregistré.")
      }}
    >
      <div className="row">
        <Portrait animal={profile.avatar} />
        <div>
          <h2>{data.profile.name}</h2>
          <small>
            Niveau {rank} · {data.totalXp} XP
          </small>
        </div>
      </div>
      <label>
        Pseudo
        <input
          maxLength={32}
          required
          value={profile.name}
          onChange={(event) => set({ ...profile, name: event.target.value })}
        />
      </label>
      <div className="avatars">
        {avatars.map((animal) => (
          <button
            type="button"
            aria-label={animal}
            aria-pressed={profile.avatar === animal}
            key={animal}
            onClick={() => {
              show("")
              set({ ...profile, avatar: animal })
            }}
          >
            <Portrait animal={animal} />
          </button>
        ))}
      </div>
      <label>
        Titre
        <select
          value={profile.title}
          onChange={(event) => set({ ...profile, title: event.target.value as typeof profile.title })}
        >
          {titles.map((title, i) => (
            <option key={title} value={title} disabled={rank < [1, 2, 3, 5][i]}>
              {title} · niveau {[1, 2, 3, 5][i]}
            </option>
          ))}
        </select>
      </label>
      <label className="inline">
        <input
          type="checkbox"
          checked={profile.motion}
          onChange={() => set({ ...profile, motion: !profile.motion })}
        />
        Animations
      </label>
      <button className="primary" disabled={!profile.name.trim()}>
        Enregistrer mon profil
      </button>
      {status && <small role="status">{status}</small>}
    </form>
  )
}
export function Quests({ data }: { data: State }) {
  const today = new Date(useClock(60000))
  const days = activeDays(week(data.sessions, today))
  const done = days.has(day(today))
  return (
    <section className="panel quests">
      <h2>Mes quêtes</h2>
      <div className="row line">
        <ScrollText />
        <div className="grow">
          <b>Quotidienne</b>
          <small>
            {done
              ? "Séance enregistrée"
              : days.size >= 4
                ? "Semaine accomplie, profite du repos."
                : "Enregistrer une séance, même partielle"}
          </small>
        </div>
        {done ? <CheckCircle2 aria-label="Accomplie" /> : days.size < 4 && <span>+75 XP</span>}
      </div>
      <div className="row line">
        <CalendarDays />
        <div className="grow">
          <b>Hebdomadaire</b>
          <small>3 jours actifs · bonus de 50 XP et 35 pièces</small>
        </div>
        {days.size >= 3 ? <CheckCircle2 aria-label="Accomplie" /> : <span>{days.size} / 3</span>}
      </div>
      <small className="line">
        Les jours de repos ne te font rien perdre. Gains automatiques une fois par jour, jusqu’à 4 jours par
        semaine.
      </small>
    </section>
  )
}
