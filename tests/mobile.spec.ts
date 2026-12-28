import { test, expect, type Page } from "@playwright/test"
const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" })
async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}
async function ready(page: Page) {
  await expect(page.getByText(/Prête hors ligne · Enregistré/)).toBeVisible()
  await fits(page)
}
test("fermeture et reprise hors ligne, séries et bilan", async ({ page, context }, info) => {
  await page.goto("./")
  await ready(page)
  await page.screenshot({ path: info.outputPath("accueil.png") })
  await button(page, /Fessiers/).click()
  await button(page, "Démarrer la séance").click()
  await button(page, "Passer l’exercice").click()
  await page.getByLabel("Répétitions série 1").fill("8")
  await page.getByLabel("Charge en kg série 1").fill("5,5")
  await button(page, "Valider la série 1").click()
  await expect(button(page, /Arrêter le repos/)).toBeVisible()
  await ready(page)
  await page.screenshot({ path: info.outputPath("suivi.png"), fullPage: true })
  await context.setOffline(true)
  await page.close()
  const reopened = await context.newPage()
  reopened.on("requestfailed", (req) => console.log("Requête", req.url(), req.failure()))
  reopened.on("pageerror", (err) => console.log("Erreur", err.message))
  await reopened.goto("./?retour")
  await ready(reopened)
  await button(reopened, /Retrouver ma séance/).click()
  await expect(reopened.getByLabel("Charge en kg série 1")).toHaveValue("5,5")
  await expect(reopened.getByRole("img", { name: /Illustration/ })).toBeVisible()
  await button(reopened, "Pause").click()
  await reopened.reload()
  await button(reopened, /Retrouver ma séance/).click()
  await button(reopened, "Reprendre").click()
  await button(reopened, "Exercice suivant").click()
  reopened.once("dialog", (dialog) => dialog.accept())
  await button(reopened, "Terminer la séance").click()
  await expect(reopened.getByText("Séance partielle")).toBeVisible()
  await expect(reopened.getByText(/8 rép. × 5.5 kg/)).toBeVisible()
  await button(reopened, "Voir mon bilan").click()
  await reopened
    .getByText(/Fessiers · partielle/)
    .first()
    .click()
  await expect(reopened.getByText(/8 rép. × 5.5 kg/).first()).toBeVisible()
  await fits(reopened)
})
test("cardio et alternative", async ({ page }) => {
  await page.goto("./")
  await button(page, /Cardio/).click()
  await button(page, "Vélo").click()
  await button(page, "Démarrer la séance").click()
  await page.getByLabel("Durée (min)").fill("12")
  await page.getByLabel("Vitesse (km/h)").fill("5")
  await page.getByLabel("Distance (km)").fill("1")
  await fits(page)
  page.once("dialog", (d) => d.accept())
  await button(page, "Enregistrer et terminer").click()
  await expect(page.getByText("Vélo d’appartement")).toBeVisible()
  await expect(page.getByText(/12 min 0 s · 5 km\/h · 1 km/)).toBeVisible()
})
test("migration, import contrôlé, secours et export", async ({ page }) => {
  const old = { xp: 123, sessions: [], rewards: [], redeemed: [] }
  await page.addInitScript((saved) => localStorage.setItem("fitquest-state", JSON.stringify(saved)), old)
  await page.goto("./")
  await ready(page)
  await expect(button(page, /123 pièces/)).toBeVisible()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("fitquest-state")!))).toEqual(old)
  await button(page, /Réglages et administration/).click()
  const file = (data: unknown) =>
    page
      .locator('input[accept*="json"]')
      .setInputFiles({
        name: "test.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(data)),
      })
  await file({ ...old, xp: -1 })
  await expect(page.getByText(/Restauration impossible/)).toBeVisible()
  page.once("dialog", (d) => d.dismiss())
  await file({ ...old, xp: 999 })
  await expect(button(page, /123 pièces/)).toBeVisible()
  page.once("dialog", (d) => d.accept())
  await file({ ...old, xp: 456 })
  await expect(button(page, /456 pièces/)).toBeVisible()
  page.once("dialog", (d) => d.accept())
  await button(page, "Restaurer la copie de secours").click()
  await expect(button(page, /123 pièces/)).toBeVisible()
  const download = page.waitForEvent("download")
  await button(page, "Exporter en JSON").click()
  const stream = await (await download).createReadStream()
  let json = ""
  for await (const chunk of stream) json += chunk
  expect(JSON.parse(json)).toMatchObject({ schemaVersion: 2, data: { totalXp: 123 } })
})
