import { expect, test } from "@playwright/test";

// Estas pruebas no necesitan una base de datos: cubren las pantallas públicas,
// la redirección al login y el idioma. Los flujos con sesión se prueban contra
// Supabase local (ver docs/configuracion-inicial.md).

test.describe("acceso sin sesión", () => {
  test("una ruta protegida redirige al login y recuerda a dónde iba", async ({ page }) => {
    await page.goto("/expedientes");
    await expect(page).toHaveURL(/\/ingresar\?siguiente=%2Fexpedientes$/);
    await expect(page.getByRole("button", { name: "Continuar con Google" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
  });

  test("la API de identidad no responde sin sesión", async ({ request }) => {
    const respuesta = await request.get("/api/identidad?numero=101110111");
    expect(respuesta.status()).toBe(401);
  });

  test("el endpoint de recordatorios exige el secreto", async ({ request }) => {
    const respuesta = await request.post("/api/recordatorios");
    expect(respuesta.status()).toBe(401);
  });
});

test.describe("páginas legales", () => {
  test("la política de privacidad es pública y enlaza desde el login", async ({ page }) => {
    await page.goto("/ingresar");
    await page.getByRole("link", { name: "Política de privacidad" }).click();
    await expect(page).toHaveURL(/\/privacidad$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Política de privacidad");
    await expect(page.getByText("uso limitado", { exact: false })).toBeVisible();
  });

  test("los términos son públicos", async ({ page }) => {
    await page.goto("/terminos");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Términos de uso");
  });
});

test.describe("sin cookie, el idioma sigue al navegador", () => {
  test.use({ locale: "en-US" });

  test("un navegador en inglés ve el login en inglés", async ({ page }) => {
    await page.goto("/ingresar");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("link", { name: "Privacy policy" })).toBeVisible();
  });
});

test("la cookie NEXT_LOCALE manda sobre el navegador", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "NEXT_LOCALE", value: "en", url: baseURL! }]);
  await page.goto("/terminos");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Terms of use");
});
