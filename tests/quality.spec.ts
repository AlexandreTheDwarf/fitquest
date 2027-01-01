import { test, expect, type Page } from "@playwright/test"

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
      await page.getByLabel("Rechercher une machine").scrollIntoViewIfNeeded()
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
      page.once("dialog", (d) => d.accept())
      await button(page, "Passer et terminer").click()
      await expect(page.getByText("Séance terminée")).toBeVisible()
      await ready(page)
      await fits(page)
      await page.screenshot({ path: info.outputPath("recapitulatif.png") })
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
