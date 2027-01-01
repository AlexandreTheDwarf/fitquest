import { useState } from "react"
import {
  Home,
  Dumbbell,
  ChartNoAxesCombined,
  ShoppingBag,
  Trophy,
  Settings,
  Coins,
  ArrowRight,
  Sparkles,
  Play,
  CheckCircle2,
} from "lucide-react"
import { useStorage } from "./services/useStorage"
import { WalkAlerts } from "./components/WalkGuide"
import { InstallPanel, useInstallation } from "./components/InstallPanel"
import { useOffline } from "./services/useOffline"
import { Export, Recovery, Backups } from "./components/Backups"
import { PlanCards, Workout } from "./components/Workout"
import { Admin } from "./components/Admin"
import { Stats } from "./components/Stats"
import { Results } from "./components/History"
import { level, week } from "./domain/progress"
import { fmt } from "./domain/workout"
import { type Plan } from "./domain/model"
import { Portrait, Profile, Quests, LevelPath } from "./components/Profile"
import { Shop, Badges } from "./components/Rewards"

const nav = [
  { id: "home", label: "Accueil", icon: Home },
  { id: "workout", label: "Séances", icon: Dumbbell },
  { id: "history", label: "Bilan", icon: ChartNoAxesCombined },
  { id: "rewards", label: "Boutique", icon: ShoppingBag },
  { id: "badges", label: "Trophées", icon: Trophy },
]
const top = () => window.scrollTo(0, 0)
export default function App() {
  const { data, update, error, pending, restore, rescue, retry } = useStorage()
  const { message, waiting, install, verify, repair } = useOffline()
  const installation = useInstallation()
  const [restoreId, setRestoreId] = useState(0)
  const [tab, setTab] = useState("home")
  const [selected, setSelected] = useState<Plan | null>(null)
  const [summary, setSummary] = useState("")
  if (!data)
    return (
      <main className="narrow stack">
        <h1>FitQuest</h1>
        <p role="status">{error || "Ouverture de ton aventure…"}</p>
        {error && <Recovery />}
      </main>
    )
  const rank = level(data.totalXp),
    recent = week(data.sessions, new Date())
  const result = data.sessions.find((s) => s.id === summary)
  function go(tab: string, plan: Plan | null = null) {
    setSummary("")
    setTab(tab)
    setSelected(plan)
    top()
  }
  const resume = (
    <button className="primary full" onClick={() => go("workout")}>
      <Play />
      Retrouver ma séance · {data.active?.name}
    </button>
  )
  const brand = (
    <span className="brand">
      <img width="34" height="34" src={import.meta.env.BASE_URL + "fitquest-icon.svg"} alt="" />
      FitQuest
    </span>
  )
  return (
    <div className={"app-shell" + (data.profile.motion ? "" : " still")}>
      <aside className="sidebar">
        {brand}
        <button className="desktop identity" onClick={() => go("badges")}>
          <Portrait animal={data.profile.avatar} frame={data.profile.frame} />
          <span>
            {data.profile.name}
            <small>Niveau {rank}</small>
          </span>
        </button>
        <nav aria-label="Navigation principale">
          {nav.map((item) => (
            <button
              key={item.id}
              aria-current={tab === item.id ? "page" : undefined}
              onClick={() => go(item.id)}
            >
              <item.icon />
              {item.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className="link" onClick={() => go("admin")}>
            <Settings />
            Réglages
          </button>
        </div>
      </aside>
      <main>
        <header className="topbar row">
          {brand}
          <span className="desktop eyebrow">Mon aventure</span>
          <button
            className="coins"
            aria-label={data.coins + " pièces · Boutique"}
            onClick={() => go("rewards")}
          >
            <Coins />
            {data.coins}
          </button>
          <button className="icon" aria-label="Réglages et administration" onClick={() => go("admin")}>
            <Settings />
          </button>
          <button
            className="mobile-profile"
            aria-label="Personnaliser mon profil"
            onClick={() => go("badges")}
          >
            <Portrait animal={data.profile.avatar} frame={data.profile.frame} />
          </button>
        </header>
        <section className="page stack">
          {error && (
            <div className="warning stack" role="alert">
              {error}
              <Export data={data} />
              <button onClick={retry}>Réessayer</button>
            </div>
          )}
          {waiting && (
            <button disabled={pending || !!error} onClick={install}>
              Mise à jour prête · Actualiser{data.active ? " et reprendre la séance" : ""}
            </button>
          )}
          {data.active?.steps[data.active.index].exercise.walk?.guided && (
            <WalkAlerts
              key={data.active.id + "-" + data.active.index}
              draft={data.active}
              show={tab !== "workout"}
            />
          )}
          {data.active && tab !== "workout" && resume}
          {tab === "home" && (
            <>
              <div className="hero">
                <span className="eyebrow">
                  <Sparkles />
                  Niveau {rank} · {data.profile.title}
                </span>
                <h1>
                  Chaque petit pas
                  <br />
                  te rend plus forte.
                </h1>
                <div className="level-mini">
                  <div className="progress">
                    <i style={{ width: (data.totalXp % 250) / 2.5 + "%" }} />
                  </div>
                  <small>
                    {data.totalXp % 250} / 250 XP · Niveau {rank + 1}
                  </small>
                </div>
                {!data.active && (
                  <button className="primary" onClick={() => go("workout")}>
                    Lancer une séance
                    <ArrowRight />
                  </button>
                )}
              </div>
              <div className="home-grid">
                <div className="stack">
                  <div className="row">
                    <h2 className="grow">Séances guidées</h2>
                    <button className="link" onClick={() => go("workout")}>
                      Catalogue <ArrowRight />
                    </button>
                  </div>
                  {!data.active ? (
                    <PlanCards plans={data.plans.slice(0, 4)} select={(plan) => go("workout", plan)} />
                  ) : (
                    <p>Tu as déjà une séance en cours.</p>
                  )}
                  <button className="panel row" onClick={() => go("history")}>
                    <CheckCircle2 />
                    Cette semaine · {recent.length} séance{recent.length !== 1 ? "s" : ""}
                    <ArrowRight />
                  </button>
                </div>
                <Quests data={data} />
              </div>
              {!installation.standalone && (
                <button onClick={() => go("admin")} className="link">
                  Installation et mode hors ligne <ArrowRight />
                </button>
              )}
            </>
          )}
          {tab === "workout" &&
            (result ? (
              <section className="panel narrow stack recap">
                <span className="eyebrow">Séance {result.partial ? "partielle" : "terminée"}</span>
                <h1>
                  {result.name} · {fmt(result.duration)}
                </h1>
                {level(data.totalXp - result.xp) < rank && (
                  <h2 className="celebrate">✦ Niveau {rank} atteint !</h2>
                )}
                <small className={error ? "unsaved" : "saved"} role="status">
                  {error
                    ? "Séance non sauvegardée. Exporte une copie avant de fermer."
                    : pending
                      ? "Enregistrement de la séance…"
                      : "✓ Séance enregistrée sur cet appareil"}
                </small>
                <LevelPath data={data} gained={result.xp} />
                <Results session={result} />
                {result.xp > 0 && (
                  <p>
                    Quête quotidienne accomplie !{result.xp === 125 ? " Bonus de régularité inclus." : ""}
                  </p>
                )}
                {!result.xp && <p>Les gains sont limités à une fois par jour et quatre jours par semaine.</p>}
                {level(data.totalXp - result.xp) < rank && (
                  <button onClick={() => go("badges")}>Personnaliser mon personnage</button>
                )}
                <button className="primary" onClick={() => go("history")}>
                  Voir mon bilan
                </button>
                <button onClick={() => go("home")}>Retour à l’accueil</button>
              </section>
            ) : (
              <Workout
                key={selected?.id}
                {...{ data, update, selected, pending, storageError: error }}
                select={(p) => {
                  setSelected(p)
                  top()
                }}
                complete={(id) => {
                  setSummary(id)
                  top()
                }}
              />
            ))}
          {tab === "history" && <Stats data={data} />}
          {tab === "rewards" && <Shop data={data} update={update} />}
          {tab === "badges" && (
            <>
              <h1>Mon personnage</h1>
              <div className="plans align-top">
                <Profile data={data} update={update} pending={pending} error={error} />
                <Quests data={data} />
              </div>
              <Badges data={data} />
            </>
          )}
          {tab === "admin" && (
            <>
              <h1>Réglages</h1>
              <p>Administration locale de cet appareil, sans compte ni mot de passe.</p>
              <div className="narrow stack">
                <div className="row wrap shortcuts">
                  <button
                    className="grow"
                    onClick={() => document.getElementById("gestion")?.scrollIntoView()}
                  >
                    Administration
                  </button>
                  <button
                    className="grow"
                    onClick={() => document.getElementById("copies")?.scrollIntoView()}
                  >
                    Sauvegardes
                  </button>
                </div>
                <InstallPanel
                  {...installation}
                  message={message}
                  verify={() => void verify(true)}
                  repair={() => void repair()}
                />
                <Backups
                  data={data}
                  rescue={rescue}
                  restore={async (next) => {
                    await restore(next)
                    setRestoreId((v) => v + 1)
                  }}
                  disabled={pending || !!error}
                />
                <Admin key={restoreId} data={data} update={update} pending={pending} error={error} />
              </div>
            </>
          )}
        </section>
        <footer>
          {message} ·{" "}
          {error ? "Sauvegarde en attente" : pending ? "Enregistrement…" : "Enregistré sur cet appareil"}
        </footer>
      </main>
    </div>
  )
}
