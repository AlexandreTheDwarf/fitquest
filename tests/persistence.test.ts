import { describe, it, expect } from "vitest"
import { readFileSync } from "node:fs"
import "fake-indexeddb/auto"
import { initial } from "../src/domain/catalog"
import { start, check, pause, finish } from "../src/domain/workout"
import { parseBackup, backup } from "../src/services/backup"
import { openDB, load, read, write } from "../src/services/storage"
import { safety } from "../src/domain/safety"

describe("données personnelles et changements de version", () => {
  const ex = {
    ...initial.exercises[1],
    id: "perso",
    name: "Ma machine",
    photo:
      "data:image/jpeg;base64," +
      readFileSync("public/machines/Lat_pulldown_machine_20180112.jpg").toString("base64"),
  }
  const first = check(start("Première", [ex], 10000), 0, 13000)
  const state = {
    ...finish({ ...initial, active: first }, first.id, 16000),
    coins: 47,
    totalXp: 800,
    exercises: [ex],
    plans: [{ ...initial.plans[0], exerciseIds: [ex.id] }],
    active: pause(check(start("Pause", [ex], 20000), 1, 22000), 24000),
    redeemed: [{ id: "achat", name: "Lecture", date: new Date(19000).toISOString(), cost: 31 }],
  }
  it.each([2, 3, 4])("relit le format %i avec photo, achats, séries et reprise", (version) => {
    const data = parseBackup(JSON.stringify({ ...backup(state), schemaVersion: version }))
    expect(data).toMatchObject({ ...state, exercises: expect.arrayContaining([ex]) })
    expect(parseBackup(JSON.stringify(backup(data)))).toEqual(data)
  })
  it("protège le premier enregistrement de deux onglets et la copie de secours", async () => {
    const a = await openDB(),
      b = await openDB()
    try {
      const both = await Promise.all([load(a, () => JSON.stringify(backup(state))), load(b, () => null)])
      expect(both[0]).toEqual(both[1])
      const rev = await write(a, state, both[0].revision, true)
      await expect(write(b, initial, rev - 1, true)).rejects.toThrow()
      expect((await read(a, "rescue"))?.data).toEqual(both[0].data)
      expect((await read(a))?.data).toEqual(state)
    } finally {
      a.close()
      b.close()
    }
  })
  it("contient un repère de sécurité et des indications pour chacune des 20 fiches", () => {
    expect(initial.exercises).toHaveLength(20)
    for (const e of initial.exercises) {
      for (const field of [e.area, e.setup, e.note, e.alternative, e.english, safety(e.art)])
        expect(field.trim().length).toBeGreaterThan(3)
    }
  })
})
