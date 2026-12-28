import type { State, Session } from "./model"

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
export function activeDays(sessions: Session[]) {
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
