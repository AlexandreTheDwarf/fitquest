import { test, expect, type Page } from "@playwright/test"
import { initial } from "../src/domain/catalog"
import { backup } from "../src/services/backup"
import { readFileSync } from "node:fs"
import type { State } from "../src/domain/model"

const button = (p: Page, name: RegExp | string) =>
  p.getByRole("button", { name, exact: typeof name === "string" })
async function ready(page: Page) {
  await expect(page.locator("footer")).toContainText("Prête hors ligne · Enregistré", { timeout: 15000 })
}
async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  )
}
const protectsChanges = (page: Page) =>
  page.evaluate(() => !window.dispatchEvent(new Event("beforeunload", { cancelable: true })))

for (const [width, height] of [
  [320, 640],
  [360, 800],
  [390, 844],
  [430, 932],
]) {
  test(
    "séance complète sans réseau, contrôles et photos à " + width + " px",
    async ({ page, context }, info) => {
      const issues: string[] = []
      page.on("pageerror", (e) => issues.push(e.message))
      page.on("request", (r) => {
        if (/^https?:/.test(r.url()) && !r.url().startsWith(String(info.project.use.baseURL)))
          issues.push(r.url())
      })
      page.on("response", (r) => {
        if (r.status() >= 400) issues.push(r.url())
      })
      await page.setViewportSize({ width, height })
      await page.goto("./")
      await ready(page)
      await fits(page)
      await page.screenshot({ path: info.outputPath("accueil-" + width + ".png") })
      await button(page, /Fessiers/).click()
      await fits(page)
      const nav = await page.locator(".sidebar").evaluate((e) => e.getBoundingClientRect().top)
      expect(
        await page
          .locator(".press-choice button")
          .last()
          .evaluate((e) => e.getBoundingClientRect().bottom),
      ).toBeLessThan(nav)
      await page.screenshot({ path: info.outputPath("choix-" + width + ".png") })
      await context.setOffline(true)
      await page.reload()
      await ready(page)
      await button(page, "Séances").click()
      await page.getByLabel("Rechercher une machine").fill("leg press")
      await expect(page.locator("summary.exercise-summary")).toHaveCount(5)
      await page.getByLabel("Rechercher une machine").fill("fessiers")
      await expect(page.locator("summary.exercise-summary").first()).toBeVisible()
      await page.getByLabel("Rechercher une machine").fill("")
      await page
        .getByLabel("Rechercher une machine")
        .evaluate((e) => e.closest("section")?.scrollIntoView({ block: "start" }))
      await page.screenshot({ path: info.outputPath("catalogue.png") })
      await page.locator("summary.exercise-summary").filter({ hasText: "Machine abducteurs" }).click()
      await button(page, "Agrandir la photo de la machine").click()
      await expect(page.locator("dialog[open] img")).toHaveJSProperty("naturalWidth", 500)
      await page.screenshot({ path: info.outputPath("photo.png") })
      await button(page, "Fermer la photo").click()
      await button(page, /Jambes/)
        .first()
        .click()
      await fits(page)
      await button(page, "Démarrer la séance").click()
      await page.getByText("Interrompre ou passer").click()
      await button(page, "Passer l’exercice").click()
      await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "2")
      await expect(page.getByText(/Ensuite · Flexion des jambes/)).toBeVisible()
      await fits(page)
      expect(
        await button(page, "Valider la série 1").evaluate((e) => e.getBoundingClientRect().bottom),
      ).toBeLessThan(nav)
      await page.screenshot({ path: info.outputPath("serie.png") })
      for (const n of [3, 2, 2]) {
        for (let i = 1; i <= n; i++) await button(page, "Valider la série " + i).click()
        await button(page, "Exercice suivant").click()
      }
      await button(page, "Passer l’exercice").click()
      await page.getByText("Interrompre ou passer").click()
      page.once("dialog", (d) => d.accept())
      await button(page, "Passer et terminer").click()
      await expect(page.getByText("Séance terminée")).toBeVisible()
      await ready(page)
      await fits(page)
      await page.screenshot({ path: info.outputPath("recapitulatif.png"), animations: "disabled" })
      for (const name of ["Bilan", "Trophées", "Boutique", /Réglages et administration/]) {
        await button(page, name).click()
        await fits(page)
      }
      await page.getByText("Installer sur Android ou iPhone").click()
      await expect(page.getByText(/Dans Safari/)).toBeVisible()
      await expect(page.getByText(/Dans Chrome/)).toBeVisible()
      await fits(page)
      expect(issues).toEqual([])
    },
  )
}

test("échec de sauvegarde, protection de fermeture et nouvelle tentative", async ({ page }) => {
  await page.goto("./")
  await ready(page)
  expect(await protectsChanges(page)).toBe(false)
  await button(page, /Jambes/).click()
  await button(page, "Démarrer la séance").click()
  await button(page, "Démarrer la marche").click()
  await ready(page)
  await page.evaluate(() => {
    const original = IDBDatabase.prototype.transaction
    IDBDatabase.prototype.transaction = function (...args) {
      if (args[1] === "readwrite") {
        IDBDatabase.prototype.transaction = original
        throw new DOMException("Test", "QuotaExceededError")
      }
      return original.apply(this, args)
    }
  })
  await button(page, "Pause").click()
  await expect(page.getByText(/Espace insuffisant/)).toBeVisible()
  await expect(page.getByText(/Pause non sauvegardée/)).toBeVisible()
  expect(await protectsChanges(page)).toBe(true)
  await button(page, "Réessayer").click()
  await ready(page)
  await expect(page.getByText(/Pause enregistrée/)).toBeVisible()
  expect(await protectsChanges(page)).toBe(false)
  await page.reload()
  await button(page, /Retrouver ma séance/).click()
  await expect(button(page, "Reprendre")).toBeVisible()
})

test("stockage indisponible, données d’origine préservées", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("fitquest-state", "copie d’origine")
    IDBFactory.prototype.open = () => {
      throw new DOMException("Test", "SecurityError")
    }
  })
  await page.goto("./")
  await expect(page.getByText(/Lecture impossible/)).toBeVisible()
  await expect(button(page, "Télécharger l’ancienne copie locale")).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem("fitquest-state"))).toBe("copie d’origine")
})

test("deux onglets, aucune perte ni écrasement silencieux", async ({ page, context }) => {
  await page.goto("./")
  await ready(page)
  const other = await context.newPage()
  await other.goto("./")
  await ready(other)
  await button(page, /Jambes/).click()
  await button(page, "Démarrer la séance").click()
  await ready(page)
  await button(other, /Fessiers/).click()
  await button(other, "Démarrer la séance").click()
  await expect(other.getByText(/autre onglet/)).toBeVisible()
  await expect(button(other, "Exporter en JSON")).toBeVisible()
  expect(await protectsChanges(other)).toBe(true)
  await page.reload()
  await expect(button(page, /Retrouver ma séance · Jambes/)).toBeVisible()
})

test("cache incomplet détecté puis réparé, fichiers locaux et installation", async ({ page }) => {
  await page.goto("./")
  await ready(page)
  await page.evaluate(() => {
    const install = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
      prompt: async () => {},
      userChoice: Promise.resolve({ outcome: "dismissed" }),
    })
    window.dispatchEvent(install)
  })
  await button(page, /Réglages et administration/).click()
  await button(page, "Installer FitQuest").click()
  await expect(page.getByText(/Installation annulée/)).toBeVisible()
  const resources = await page.evaluate(async () => {
    const key = (await caches.keys()).find((k) => k.startsWith("fitquest-shell-"))!
    const cache = await caches.open(key)
    const urls = (await cache.keys()).map((req) => req.url)
    await cache.delete(urls.find((u) => u.includes("Leg_press_machine.jpg"))!)
    return urls
  })
  expect(resources.filter((u) => u.includes("/machines/"))).toHaveLength(5)
  expect(resources.some((u) => u.endsWith(".woff2"))).toBe(true)
  expect(resources.every((u) => u.startsWith(new URL("./", page.url()).href))).toBe(true)
  await button(page, "Vérifier le cache hors ligne").click()
  await expect(page.locator("footer")).toContainText("Cache incomplet")
  await button(page, "Réparer le cache hors ligne").click()
  await ready(page)
  expect(await page.evaluate(async () => !!(await caches.match("./machines/Leg_press_machine.jpg")))).toBe(
    true,
  )
})

test("repos avec vibration facultative, une seule alerte et minuteur actualisé", async ({ page }) => {
  await page.clock.install()
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "vibrate", {
      value: () => {
        window.dispatchEvent(new Event("test-vibration"))
        return true
      },
    })
    window.addEventListener("test-vibration", () => {
      document.title += "!"
    })
  })
  await page.goto("./")
  await ready(page)
  await button(page, /Jambes/).click()
  await button(page, "Démarrer la séance").click()
  await page.getByText("Interrompre ou passer").click()
  await button(page, "Passer l’exercice").click()
  await expect(page.getByLabel("Vibrer en fin de repos")).not.toBeChecked()
  await page.getByLabel("Vibrer en fin de repos").check()
  await page.getByLabel("Repos (s)").fill("25")
  await button(page, "Valider la série 1").click()
  await expect(button(page, /Arrêter le repos/)).toBeVisible()
  await page.clock.fastForward(26000)
  await expect(page.getByText("Repos fini")).toBeVisible()
  await page.clock.fastForward(100000)
  expect((await page.title()).match(/!/g)).toHaveLength(1)
})

test("fermeture pendant une transaction IndexedDB en attente", async ({ page }) => {
  await page.goto("./")
  await ready(page)
  await button(page, /Jambes/).click()
  // Retarder l'écriture derrière une transaction de lecture, sans émuler le hook React.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const req = indexedDB.open("fitquest")
        req.onsuccess = () => {
          const db = req.result
          const tx = db.transaction("snapshots", "readonly")
          const store = tx.objectStore("snapshots")
          let hold = true
          window.addEventListener(
            "release-read",
            () => {
              hold = false
            },
            { once: true },
          )
          const read = () => {
            if (hold) store.get("current").onsuccess = read
          }
          read()
          tx.oncomplete = () => db.close()
          resolve()
        }
      }),
  )
  await button(page, "Démarrer la séance").click()
  await expect(page.locator("footer")).toContainText("Enregistrement…")
  await expect.poll(() => protectsChanges(page)).toBe(true)
  await page.evaluate(() => window.dispatchEvent(new Event("release-read")))
  await ready(page)
  await expect.poll(() => protectsChanges(page)).toBe(false)
})

function example(): State {
  const dates = [24, 22, 19, 17, 15, 12, 10, 8, 2]
  const sessions = dates.map((d, i) => ({
    id: "s" + d,
    name: "Ma séance",
    partial: i % 2 === 0,
    duration: 1200,
    xp: 75,
    coins: 40,
    date: new Date(2026, 11, d, 12).toISOString(),
    items: [
      {
        id: "leg-press",
        name: "Presse à jambes",
        sets: [{ index: 1, weight: i === 2 ? null : 9 - i * 0.5, reps: 10 - i }],
        cardio: null,
      },
      {
        id: "treadmill",
        name: "Tapis de marche",
        sets: [],
        cardio: {
          seconds: 600,
          speed: i % 2 ? null : 3.5,
          incline: i === 2 ? -1 : 0,
          distance: i === 4 ? null : 0.5,
        },
      },
    ],
  }))
  return {
    ...initial,
    totalXp: 915,
    coins: 530,
    sessions,
    profile: { ...initial.profile, name: "Lila", avatar: "panda", frame: "Jade", title: "Exploratrice" },
    legacy: [
      {
        id: "ancien",
        exercise: "Vélo",
        date: sessions[0].date,
        sets: 1,
        reps: 1,
        xp: 30,
        duration: 150,
        cardioMinutes: 2.5,
      },
    ],
    redeemed: [{ id: "a", name: "Lecture au calme", date: sessions[0].date, cost: 80 }],
  }
}
async function loadExample(page: Page, data = example()) {
  await page.addInitScript((raw) => localStorage.setItem("fitquest-state", raw), JSON.stringify(backup(data)))
  await page.clock.setFixedTime(new Date(2026, 11, 26, 12))
  await page.goto("./")
  await ready(page)
}

test("historique varié, calendrier, statistiques réelles et profil à 360 px", async ({ page }, info) => {
  await loadExample(page)
  await button(page, "Bilan").click()
  await expect(page.getByText("3 h 2 min 30 s")).toBeVisible()
  await expect(page.locator(".month-report")).toContainText("54 répétitions · 9 jours de séance")
  await expect(page.locator(".month-report")).toContainText("4 km")
  await expect(page.getByText("40 min", { exact: true })).toBeVisible()
  await expect(page.locator(".bar b")).toHaveText(["6", "6,5", "7", "7,5", "8,5", "9"])
  await fits(page)
  await page.screenshot({ path: info.outputPath("calendrier.png") })
  await page.getByLabel("Mesure").selectOption("reps")
  await expect(page.locator(".bar b")).toHaveText(["5", "6", "7", "8", "9", "10"])
  await page.getByRole("combobox", { name: "Exercice", exact: true }).selectOption("treadmill")
  await page.getByLabel("Mesure").selectOption("speed")
  await expect(page.locator(".bar b")).toHaveText(Array(5).fill("3,5"))
  await page.getByLabel("Mesure").selectOption("incline")
  await expect(page.locator(".bar b")).toHaveText(["0", "0", "0", "-1", "0", "0"])
  await page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "Progression par exercice" }) })
    .last()
    .screenshot({ path: info.outputPath("cardio.png") })
  await page.getByRole("combobox", { name: "Exercice", exact: true }).selectOption("leg-press")
  await page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "Progression par exercice" }) })
    .last()
    .screenshot({ path: info.outputPath("progression.png") })
  await page.getByText(/Anciennes activités/).click()
  await expect(page.getByText("Cardio · 02:30")).toBeVisible()
  await button(page, "Mois précédent").click()
  await expect(page.getByText(/Aucune séance pour cette période/)).toBeVisible()
  await button(page, "Mois suivant").click()
  await button(page, /24 déc.*séance enregistrée/).click()
  await expect(page.locator("summary").filter({ hasText: "Ma séance" })).toHaveCount(1)
  await button(page, "Boutique").click()
  await expect(page.getByText("Encore 170 pièces")).toBeVisible()
  await fits(page)
  await page.screenshot({ path: info.outputPath("boutique.png") })
  await button(page, "Trophées").click()
  await expect(page.getByLabel("Cadre d’avatar")).toHaveValue("Jade")
  await expect(page.locator("option[value=Constellation]")).toBeDisabled()
  await page.getByLabel("Cadre d’avatar").selectOption("Aurore")
  await button(page, "Enregistrer mon profil").click()
  await ready(page)
  await fits(page)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: info.outputPath("profil.png") })
  await page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: /Trophées ·/ }) })
    .last()
    .screenshot({ path: info.outputPath("trophees.png") })
  await page.reload()
  await button(page, "Trophées").click()
  await expect(page.getByLabel("Cadre d’avatar")).toHaveValue("Aurore")
  await button(page, "Accueil").click()
  await button(page, /Jambes/).click()
  await button(page, "Démarrer la séance").click()
  await page.getByText("Interrompre ou passer").click()
  await button(page, "Passer l’exercice").click()
  await page.clock.setFixedTime(new Date(2026, 11, 26, 12, 8))
  await button(page, "Valider la série 1").click()
  page.once("dialog", (d) => d.accept())
  await button(page, "Terminer la séance").click()
  await expect(page.getByText("Débloqué · Titre Légende · Cadre Constellation")).toBeVisible()
  await ready(page)
  await page.screenshot({ path: info.outputPath("niveau.png"), animations: "disabled" })
})
test("administration, coûts, annulation et suppression sans perte d’historique", async ({ page }, info) => {
  await loadExample(page)
  await button(page, /Réglages et administration/).click()
  await button(page, "Administration").click()
  await button(page, "Modifier Jambes").click()
  await page.getByLabel("Nom", { exact: true }).fill("Mon circuit")
  await button(page, "Descendre l’exercice 2").click()
  await button(page, "Retirer l’exercice 1").click()
  await button(page, "Enregistrer").click()
  await button(page, "Modifier Mon circuit").click()
  await expect(page.locator(".order-item").first()).toContainText("Flexion des jambes")
  await button(page, "Annuler").click()
  page.once("dialog", (d) => d.dismiss())
  await button(page, "Supprimer Mon circuit").click()
  await expect(button(page, "Modifier Mon circuit")).toBeVisible()
  page.once("dialog", (d) => d.accept())
  await button(page, "Supprimer Mon circuit").click()
  await expect(button(page, "Modifier Mon circuit")).toHaveCount(0)
  await page.getByLabel("Gérer").selectOption("exercises")
  await page.getByLabel("Filtrer la liste").fill("presse")
  await fits(page)
  await page.screenshot({ path: info.outputPath("gestion.png") })
  await button(page, "Modifier Presse à jambes").click()
  await page.getByLabel("Répétitions", { exact: true }).fill("7")
  await page.getByLabel("Repos (s)").fill("52")
  await page
    .getByLabel("Ma propre photo")
    .setInputFiles({ name: "image.jpg", mimeType: "image/jpeg", buffer: Buffer.from("invalide") })
  await expect(page.getByText(/Image illisible/)).toBeVisible()
  await page.getByLabel("Ma propre photo").setInputFiles("public/icon-180.png")
  await button(page, "Retirer la photo").click()
  await button(page, "Enregistrer").click()
  await button(page, "Modifier Presse à jambes").click()
  await expect(page.getByLabel("Repos (s)")).toHaveValue("52")
  await expect(page.getByLabel("Répétitions", { exact: true })).toHaveValue("7")
  await button(page, "Annuler").click()
  await page.getByLabel("Gérer").selectOption("rewards")
  await button(page, "Modifier Pause cocooning").click()
  await page.getByLabel("Coût en pièces").fill("90")
  await button(page, "Enregistrer").click()
  await button(page, "Boutique").click()
  page.once("dialog", (d) => d.accept())
  await button(page, /Échanger · 90/).click()
  await expect(button(page, /440 pièces/)).toBeVisible()
  await button(page, /Réglages et administration/).click()
  await page.getByLabel("Gérer").selectOption("rewards")
  page.once("dialog", (d) => d.accept())
  await button(page, "Supprimer Pause cocooning").click()
  await ready(page)
  await page.reload()
  await button(page, "Boutique").click()
  await expect(button(page, /Échanger · 90/)).toHaveCount(0)
  await expect(page.locator(".line").filter({ hasText: "Pause cocooning" })).toContainText("90 pièces")
  await button(page, "Bilan").click()
  await expect(page.getByText(/9 séances ce mois/)).toBeVisible()
})
test("restauration stricte avec photo et import d’un schéma 3", async ({ page }) => {
  await page.goto("./")
  await ready(page)
  await button(page, /Réglages et administration/).click()
  const file = page.locator('input[accept*="json"]')
  const data = example()
  const send = (photo: string) => {
    const value = {
      ...backup({ ...data, exercises: [{ ...data.exercises[0], photo }, ...data.exercises.slice(1)] }),
      schemaVersion: 3,
    }
    return file.setInputFiles({
      name: "ancienne.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(value)),
    })
  }
  await send("data:image/jpeg;base64,/9j/AAAA")
  await expect(page.getByText(/Restauration impossible/)).toBeVisible()
  const photo =
    "data:image/jpeg;base64," +
    readFileSync("public/machines/Lat_pulldown_machine_20180112.jpg").toString("base64")
  const handled = page.waitForEvent("dialog").then((d) => d.accept())
  await Promise.all([send(photo), handled])
  await expect(button(page, /530 pièces/)).toBeVisible()
  await ready(page)
  await page.reload()
  await button(page, "Séances").click()
  await expect(page.locator("img.visual").first()).toHaveAttribute("src", photo)
})

test("navigation au clavier, réduction des animations et alertes refusées", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.addInitScript(() => {
    Object.defineProperty(window, "Notification", {
      value: { permission: "denied", requestPermission: async () => "denied" },
      configurable: true,
    })
    if (!ServiceWorkerRegistration.prototype.showNotification)
      ServiceWorkerRegistration.prototype.showNotification = async () => {}
  })
  await page.goto("./")
  await ready(page)
  const workout = button(page, "Séances")
  await workout.focus()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("heading", { name: "Choisis ta séance" })).toBeVisible()
  await button(page, /Cardio/)
    .first()
    .click()
  await button(page, "Démarrer la séance").click()
  await button(page, "Activer les notifications").click()
  await expect(page.getByText(/Notifications indisponibles ou refusées/)).toBeVisible()
  await button(page, "Palier suivant").click()
  await expect(page.getByText(/Augmente la vitesse/)).toBeVisible()
  await page.getByLabel("Durée (min)").fill("4")
  page.once("dialog", (d) => d.accept())
  await button(page, "Enregistrer et terminer").click()
  await expect(page.locator(".recap .accent")).toHaveCSS("animation-name", "none")
  await expect(page.locator(".recap .progress i")).toHaveCSS("transition-duration", "0s")
})
