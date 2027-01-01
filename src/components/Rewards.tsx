import { type State, type Update, uid } from "../domain/model"
import { redeem, milestones } from "../domain/progress"
import { useState } from "react"
import { dateLabel } from "./History"

export function Shop({ data, update }: { data: State; update: Update }) {
  const [purchase, show] = useState("")
  return (
    <>
      <h1>Boutique</h1>
      <div className="panel">
        <h2>{data.coins} pièces</h2>
        <p>Échange tes pièces contre des moments à organiser dans la vraie vie.</p>
      </div>
      {purchase && (
        <div role="status" className="note won-message">
          ✦ {purchase} · Retrouve ce moment dans tes récompenses obtenues.
        </div>
      )}
      {!data.rewards.length && <p>Ajoute une récompense dans les réglages.</p>}
      <div className="plans">
        {[...data.rewards]
          .sort((a, b) => a.cost - b.cost)
          .map((r, i) => (
            <div className="panel stack" key={r.id}>
              <h2>
                {r.id === "cinema"
                  ? "🍿"
                  : r.id === "brunch"
                    ? "🥐"
                    : r.id === "selfcare"
                      ? "🧸"
                      : ["🎀", "🌷"][i % 2]}{" "}
                {r.name}
              </h2>
              <p>{r.description}</p>
              <div>
                <div className="progress gold">
                  <i style={{ width: Math.min((data.coins / r.cost) * 100, 100) + "%" }} />
                </div>
                <small>
                  {data.coins >= r.cost
                    ? "Disponible · " +
                      (data.coins - r.cost).toLocaleString("fr-FR") +
                      " pièces après échange"
                    : "Encore " + (r.cost - data.coins).toLocaleString("fr-FR") + " pièces"}
                </small>
              </div>
              <button
                className="primary"
                disabled={data.coins < r.cost}
                onClick={() => {
                  if (confirm("Échanger " + r.cost + " pièces contre « " + r.name + " » ?")) {
                    const transaction = uid()
                    update((s) => redeem(s, r.id, transaction, Date.now()))
                    show(r.name)
                  }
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
  const badges = milestones(data)
  return (
    <section className="stack">
      <h2>
        Trophées · {badges.filter((b) => b.value >= b.goal).length}/{badges.length}
      </h2>
      <div className="plans">
        {badges.map((b) => {
          const unlocked = b.value >= b.goal
          return (
            <div className={"panel badge" + (unlocked ? " unlocked" : "")} key={b.name}>
              <span aria-hidden="true">{b.icon}</span>
              <div>
                <h3>{b.name}</h3>
                <p>{b.detail}</p>
                <small>{unlocked ? "✓ Débloqué" : Math.min(b.goal, b.value) + " / " + b.goal}</small>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
