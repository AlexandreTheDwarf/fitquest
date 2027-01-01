import { defineConfig } from "@playwright/test"

const baseURL = "http://127.0.0.1:4173/fitquest/"
const webkit = process.env.FITQUEST_BROWSER === "webkit"
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  timeout: 90000,
  webServer: { command: "npm run preview -- --host 127.0.0.1 --port 4173 --strictPort", url: baseURL },
  use: {
    baseURL,
    browserName: webkit ? "webkit" : "chromium",
    // Le navigateur complet en mode sans fenêtre fournit les notifications persistantes du service worker.
    channel: webkit || process.env.CHROMIUM_PATH ? undefined : "chromium",
    launchOptions: { executablePath: webkit ? process.env.WEBKIT_PATH : process.env.CHROMIUM_PATH },
    isMobile: true,
    hasTouch: true,
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "qualite", testMatch: "**/quality.spec.ts", use: { viewport: { width: 360, height: 800 } } },
    { name: "360", testMatch: "**/mobile.spec.ts", use: { viewport: { width: 360, height: 800 } } },
    { name: "390", testMatch: "**/mobile.spec.ts", use: { viewport: { width: 390, height: 844 } } },
  ],
})
