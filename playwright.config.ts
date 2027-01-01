import { defineConfig, devices } from "@playwright/test";

const enCI = Boolean(process.env.CI);
// Puerto configurable por si el 3000 ya está ocupado en la máquina local.
const puerto = Number(process.env.PORT ?? 3000);
const url = `http://localhost:${puerto}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // Pocos workers: con muchos navegadores a la vez contra un servidor recién
  // iniciado, las primeras cargas superan el tiempo límite.
  workers: enCI ? 2 : 3,
  forbidOnly: enCI,
  retries: enCI ? 1 : 0,
  reporter: enCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: url,
    locale: "es-CR",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], locale: "es-CR" } }],
  webServer: {
    // En CI se prueba el build de producción; en local, el servidor de desarrollo.
    command: `${enCI ? "npm run start" : "npm run dev"} -- --port ${puerto}`,
    url,
    reuseExistingServer: !enCI,
    timeout: 120_000,
  },
});
