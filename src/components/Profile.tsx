import { useState } from "react"
import { CalendarDays, ScrollText, CheckCircle2 } from "lucide-react"
import { avatars, frames, titles, type State, type Update } from "../domain/model"
import { day, week, level, activeDays, titleLevels, unlocks } from "../domain/progress"
import { useClock } from "../services/useClock"

const colors = {
  renard: ["#ff9350", "#fff2db"],
  chat: ["#af88ef", "#ffebf9"],
  loup: ["#739ad1", "#e4efff"],
  panda: ["#f5ede3", "#fffaf4"],
}
const rims = ["#ad82f6", "#7ef5d6", "#ff95bc", "#ffce70", "#a9dbff"]
export function Portrait({
  animal,
  frame,
}: {
  animal: State["profile"]["avatar"]
  frame?: State["profile"]["frame"]
}) {
  const idx = frames.indexOf(frame ?? frames[0])
  const color = rims[idx]
  const [fur, cream] = colors[animal]
  const panda = animal === "panda"
  return (
    <svg viewBox="0 0 96 96" className="portrait" role="img" aria-label={"Avatar " + animal}>
      <circle cx="48" cy="48" r="46" fill="#453172" stroke={color} strokeWidth="4" />
      <path d="M17 81Q24 62 48 59Q72 62 79 81Q48 106 17 81" fill={idx ? color : "#9064ef"} />
      {idx > 0 && <path d="M40 11l4 4 4-9 4 9 4-4-1 8H41Z" fill={color} />}
      {idx > 1 &&
        [-1, 1].map((side) => (
          <path
            key={side}
            transform={"translate(48) scale(" + side + " 1)"}
            d="M36 35l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"
            fill={color}
          />
        ))}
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
export function LevelPath({ data, gained = 0 }: { data: State; gained?: number }) {
  const rank = level(data.totalXp)
  const next = unlocks(rank + 1)
  const advanced = rank > level(data.totalXp - gained)
  return (
    <div className="level-path">
      <div className="row">
        <Portrait animal={data.profile.avatar} frame={data.profile.frame} />
        <div className="grow">
          <b>
            {data.profile.name} · Niv. {rank}
          </b>
          <div
            className="progress"
            role="progressbar"
            aria-label="Expérience du niveau"
            aria-valuenow={data.totalXp % 250}
            aria-valuemax={250}
          >
            <i style={{ width: (data.totalXp % 250) / 2.5 + "%" }} />
          </div>
          <small>
            {data.totalXp % 250} / 250 XP · {data.totalXp} XP au total
          </small>
        </div>
      </div>
      {advanced && unlocks(rank) && <p className="saved">Débloqué · {unlocks(rank)}</p>}
      <small>
        Encore {250 - (data.totalXp % 250)} XP pour le niveau {rank + 1}
        {next && " · " + next}
      </small>
    </div>
  )
}
export function Profile({
  data,
  update,
  pending,
  error,
}: {
  data: State
  update: Update
  pending: boolean
  error: string
}) {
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
        <Portrait animal={profile.avatar} frame={profile.frame} />
        <div>
          <h2>{profile.name || "Ton personnage"}</h2>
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
            <Portrait animal={animal} frame={profile.frame} />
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
            <option key={title} value={title} disabled={rank < titleLevels[i]}>
              {title} · niveau {titleLevels[i]}
            </option>
          ))}
        </select>
      </label>
      <label>
        Cadre d’avatar
        <select
          value={profile.frame ?? frames[0]}
          onChange={(event) => set({ ...profile, frame: event.target.value as typeof profile.frame })}
        >
          {frames.map((name, i) => (
            <option key={name} value={name} disabled={rank < i + 1}>
              {name} · niveau {i + 1}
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
      {status && (
        <small role="status">{error ? "Profil non enregistré." : pending ? "Enregistrement…" : status}</small>
      )}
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
      <LevelPath data={data} />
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
        {done ? (
          <CheckCircle2 aria-label="Accomplie" />
        ) : (
          days.size < 4 && (
            <span>
              +75 XP
              <br />
              +40 pièces
            </span>
          )
        )}
      </div>
      <div className="row line">
        <CalendarDays />
        <div className="grow">
          <b>Hebdomadaire</b>
          <small>3 jours actifs · bonus de 50 XP et 35 pièces</small>
        </div>
        {days.size >= 3 ? <CheckCircle2 aria-label="Accomplie" /> : <span>{days.size} / 3</span>}
      </div>
      <div className="quest-dots" aria-label={Math.min(days.size, 3) + " jours sur 3"}>
        {[1, 2, 3].map((n) => (
          <i key={n} className={days.size >= n ? "won" : ""} />
        ))}
      </div>
      <small className="line">
        Les jours de repos ne te font rien perdre. Gains automatiques une fois par jour, jusqu’à 4 jours par
        semaine.
      </small>
    </section>
  )
}
