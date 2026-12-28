import { defineConfig } from "@playwright/test"

const baseURL = "http://127.0.0.1:4173/fitquest/"
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  timeout: 45000,
  webServer: { command: "npm run preview -- --host 127.0.0.1 --port 4173 --strictPort", url: baseURL },
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
    isMobile: true,
    hasTouch: true,
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "360", use: { viewport: { width: 360, height: 800 } } },
    { name: "390", use: { viewport: { width: 390, height: 844 } } },
  ],
})
