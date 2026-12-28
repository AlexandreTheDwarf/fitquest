import { chromium } from "@playwright/test"
import { readFileSync, writeFileSync } from "node:fs"
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const page = await browser.newPage()
const icon = readFileSync("public/fitquest-icon.svg", "utf8")
for (const [size, mask] of [
  [180, false],
  [192, false],
  [512, false],
  [512, true],
]) {
  const png = await page.evaluate(
    async ({ size, mask, icon }) => {
      const canvas = document.createElement("canvas")
      canvas.width = canvas.height = size
      const ctx = canvas.getContext("2d")
      ctx.fillStyle = "#171426"
      ctx.fillRect(0, 0, size, size)
      const img = new Image()
      img.src = "data:image/svg+xml," + encodeURIComponent(icon)
      await img.decode()
      const margin = mask ? 32 : 0
      ctx.drawImage(img, margin, margin, size - 2 * margin, size - 2 * margin)
      return canvas.toDataURL().split(",")[1]
    },
    { size, mask, icon },
  )
  writeFileSync("public/" + (mask ? "maskable" : "icon") + "-" + size + ".png", Buffer.from(png, "base64"))
}
await browser.close()
