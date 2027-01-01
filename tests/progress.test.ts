import { it, expect } from "vitest"
import { initial } from "../src/domain/catalog"
import { earn, milestones, unlocks, level } from "../src/domain/progress"
import { lastWeight } from "../src/domain/history"
import { totals, series } from "../src/domain/stats"
import type { Session } from "../src/domain/model"

const exercise = initial.exercises[1]
function sample(d: number): Session {
  return {
    id: "test" + d,
    name: "Séance",
    duration: 600,
    xp: 75,
    coins: 40,
    partial: true,
    date: new Date(2026, 11, d, 12).toISOString(),
    items: [{ id: exercise.id, name: exercise.name, sets: [{ index: 1, weight: d, reps: 5 }], cardio: null }],
  }
}
it.each([
  [
    3,
    155,
    [
      [9, 3],
      [14, 5],
      [20, 7],
    ],
  ],
  [
    4,
    195,
    [
      [10, 3],
      [15, 4],
      [21, 6],
    ],
  ],
] as const)("vérifie chaque prix à partir de zéro, à %i jours par semaine", (days, weekly, expected) => {
  const sessions: Session[] = []
  let balance = 0
  const costs = initial.rewards.map((r) => r.cost).sort((a, b) => a - b)
  const reached: number[][] = []
  for (let week = 0; week < 7; week++) {
    for (let i = 0; i < days; i++) {
      const s = sample(7 + 7 * week + 2 * i)
      balance += earn(sessions, Date.parse(s.date)).coins
      sessions.push(s)
      if (balance >= costs[reached.length]) reached.push([sessions.length, week + 1])
    }
    expect(balance).toBe(weekly * (week + 1))
  }
  expect(reached).toEqual(expected)
})
it("distingue les jours, même avec cinq anciennes activités la même journée", () => {
  const legacy = Array.from({ length: 5 }, (_, i) => ({
    id: String(i),
    date: sample(1).date,
    exercise: exercise.name,
    sets: 1,
    reps: 7,
    xp: 10,
  }))
  const data = { ...initial, legacy, sessions: [sample(1), sample(3)] }
  expect(milestones(data).find((b) => b.name === "Régularité")?.value).toBe(2)
  expect(milestones(data).find((b) => b.name === "Exploratrice")?.value).toBe(1)
  expect(unlocks(level(250))).toBe("Titre Exploratrice · Cadre Jade")
})
it("prend la charge datée la plus récente malgré un import désordonné et sépare données absentes et zéros", () => {
  const data = { ...initial, sessions: [sample(1), sample(3), sample(2)] }
  expect(lastWeight(data, exercise)).toBe(3)
  expect(series(data, exercise, "load").map((p) => p.value)).toEqual([1, 2, 3])
  const cardio = {
    ...sample(1),
    items: [
      {
        id: "treadmill",
        name: "Tapis",
        sets: [],
        cardio: { seconds: 60, distance: 0, speed: null, incline: 0 },
      },
    ],
  }
  expect(totals(data.sessions).distanceCount).toBe(0)
  expect(totals([cardio]).distanceCount).toBe(1)
  expect(series({ ...initial, sessions: [cardio] }, cardio.items[0], "speed")).toEqual([])
})
