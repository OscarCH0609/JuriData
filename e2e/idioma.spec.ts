import { expect, test } from "@playwright/test";

test.describe("layout e idioma", () => {
  test("la raíz lleva al escritorio en español", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/escritorio$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Escritorio");
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
  });

  test("cambiar a inglés traduce la interfaz sin recargar y se mantiene", async ({ page }) => {
    await page.goto("/clientes");
    const nav = page.getByRole("navigation", { name: "Navegación principal" });
    await expect(nav.getByRole("link", { name: "Expedientes" })).toBeVisible();

    // Marca en window: si la página se recargara por completo, se perdería.
    await page.evaluate(() => {
      (window as unknown as { sinRecarga: boolean }).sinRecarga = true;
    });

    await page.getByRole("button", { name: "Inglés" }).click();

    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Clients");
    const navEn = page.getByRole("navigation", { name: "Main navigation" });
    await expect(navEn.getByRole("link", { name: "Case files" })).toBeVisible();
    await expect(page).toHaveTitle("Clients · JuriData");
    await expect(page).toHaveURL(/\/clientes$/);
    expect(
      await page.evaluate(() => (window as unknown as { sinRecarga?: boolean }).sinRecarga),
    ).toBe(true);

    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Clients");

    // Y de vuelta a español.
    await page.getByRole("button", { name: "Spanish" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Clientes");
  });

  test("la 404 está traducida", async ({ page }) => {
    const respuesta = await page.goto("/no-existe");
    expect(respuesta?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("No encontramos esta página");
  });

  test("con el teclado, el primer foco es «Saltar al contenido»", async ({ page }) => {
    await page.goto("/agenda");
    await page.keyboard.press("Tab");
    const saltar = page.getByRole("link", { name: "Saltar al contenido" });
    await expect(saltar).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#contenido")).toBeFocused();
  });
});

test.describe("sin cookie, el idioma sigue al navegador", () => {
  test.use({ locale: "en-US" });

  test("un navegador en inglés ve la interfaz en inglés", async ({ page }) => {
    await page.goto("/escritorio");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dashboard");
  });
});

test.describe("pantallas angostas", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("el menú se abre, navega y se cierra con Esc", async ({ page }) => {
    await page.goto("/escritorio");
    await page.getByRole("button", { name: "Menú" }).click();
    const menu = page.getByRole("dialog", { name: "Navegación principal" });
    await expect(menu).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();

    await page.getByRole("button", { name: "Menú" }).click();
    await menu.getByRole("link", { name: "Protocolo notarial" }).click();
    await expect(page).toHaveURL(/\/protocolo$/);
    await expect(menu).toBeHidden();
  });
});
