import { frames, titles, type State, type Session } from "./model"

export const level = (xp: number) => Math.floor(xp / 250) + 1
export function day(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-")
}
export function monday(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7))
}
export function week(sessions: Session[], date: Date) {
  return sessions.filter((s) => day(monday(new Date(s.date))) === day(monday(date)))
}
export function activeDays(sessions: { date: string }[]) {
  return new Set(sessions.map((s) => day(new Date(s.date))))
}
export function earn(sessions: Session[], now: number) {
  const date = new Date(now),
    days = activeDays(week(sessions, date))
  if (days.has(day(date)) || days.size >= 4) return { xp: 0, coins: 0 }
  const bonus = days.size === 2
  return { xp: bonus ? 125 : 75, coins: bonus ? 75 : 40 }
}
export function redeem(data: State, id: string, transaction: string, now: number): State {
  const item = data.rewards.find((r) => r.id === id)
  if (!item || !(item.cost > 0) || data.coins < item.cost || data.redeemed.some((r) => r.id === transaction))
    return data
  return {
    ...data,
    coins: data.coins - item.cost,
    redeemed: [
      { id: transaction, rewardId: id, name: item.name, cost: item.cost, date: new Date(now).toISOString() },
      ...data.redeemed,
    ],
  }
}

export const titleLevels = [1, 2, 3, 5] as const
export function unlocks(rank: number) {
  const title = titles[titleLevels.findIndex((n) => n === rank)]
  const frame = frames[rank - 1]
  return [title && "Titre " + title, frame && "Cadre " + frame].filter(Boolean).join(" · ")
}

export function milestones(data: State) {
  const days = activeDays([...data.sessions, ...data.legacy]).size
  const machines = new Set([
    ...data.sessions.flatMap((s) => s.items.map((a) => a.id)),
    ...data.legacy.map(
      (s) => s.exerciseId ?? data.exercises.find((e) => e.name === s.exercise)?.id ?? s.exercise,
    ),
  ]).size
  return [
    { name: "Premier pas", detail: "Enregistrer une première activité", value: days, goal: 1, icon: "🌱" },
    { name: "Exploratrice", detail: "Tester 3 exercices différents", value: machines, goal: 3, icon: "🧭" },
    { name: "Régularité", detail: "Bouger sur 5 jours différents", value: days, goal: 5, icon: "🔥" },
    {
      name: "Souvenir",
      detail: "Choisir une première récompense",
      value: data.redeemed.length,
      goal: 1,
      icon: "🎁",
    },
    { name: "Niveau 5", detail: "Atteindre le niveau 5", value: level(data.totalXp), goal: 5, icon: "👑" },
    {
      name: "Au fil des saisons",
      detail: "Bouger sur 30 jours, à ton rythme",
      value: days,
      goal: 30,
      icon: "🌙",
    },
  ]
}
