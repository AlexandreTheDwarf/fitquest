import { type State, type Update, uid } from "../domain/model"
import { level, redeem, activeDays } from "../domain/progress"
import { dateLabel } from "./History"

export function Shop({ data, update }: { data: State; update: Update }) {
  return (
    <>
      <h1>Boutique</h1>
      <div className="panel">
        <h2>{data.coins} pièces</h2>
        <p>Échange tes pièces contre des moments à organiser dans la vraie vie.</p>
      </div>
      {!data.rewards.length && <p>Ajoute une récompense dans les réglages.</p>}
      <div className="plans">
        {data.rewards.map((r, i) => (
          <div className="panel stack" key={r.id}>
            <h2>
              {["🍿", "🥐", "🧸", "🎀", "🌷"][i % 5]} {r.name}
            </h2>
            <p>{r.description}</p>
            <button
              className="primary"
              disabled={data.coins < r.cost}
              onClick={() => {
                if (confirm("Échanger " + r.cost + " pièces contre « " + r.name + " » ?"))
                  update((s) => redeem(s, r.id, uid(), Date.now()))
              }}
            >
              Échanger · {r.cost} pièces
            </button>
          </div>
        ))}
      </div>
      <section className="panel">
        <h2>Récompenses obtenues</h2>
        {!data.redeemed.length && <p>Ta première récompense apparaîtra ici.</p>}
        {data.redeemed.map((r) => (
          <div className="line" key={r.id}>
            {r.name}
            <small>
              {r.date ? dateLabel(r.date) : "Ancien achat"} · {r.cost ?? "?"} pièces
            </small>
          </div>
        ))}
      </section>
    </>
  )
}
export function Badges({ data }: { data: State }) {
  const count = data.legacy.length + data.sessions.length
  const badges = [
    { name: "Premier pas", detail: "Enregistrer une première activité", unlocked: count >= 1, icon: "🌱" },
    {
      name: "Régularité",
      detail: "Bouger sur 5 jours différents",
      unlocked: activeDays(data.sessions).size + data.legacy.length >= 5,
      icon: "🔥",
    },
    {
      name: "Exploratrice",
      detail: "Tester 3 exercices différents",
      unlocked:
        new Set([
          ...data.sessions.flatMap((s) => s.items.map((a) => a.name)),
          ...data.legacy.map((s) => s.exercise),
        ]).size >= 3,
      icon: "🧭",
    },
    { name: "Niveau 5", detail: "Atteindre le niveau 5", unlocked: level(data.totalXp) >= 5, icon: "👑" },
  ]
  return (
    <>
      <h2>Trophées</h2>
      <div className="plans">
        {badges.map((b) => (
          <div className={"panel" + (b.unlocked ? " unlocked" : "")} key={b.name}>
            <h2>
              {b.icon} {b.name}
            </h2>
            <p>{b.detail}</p>
            <small>{b.unlocked ? "✓ Débloqué" : "À débloquer"}</small>
          </div>
        ))}
      </div>
    </>
  )
}
