import { expect, test } from "@playwright/test";

test("finds a country and opens its page", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/ca$/);
  const search = page.getByRole("combobox", { name: "País on vas" });
  // The Spanish name works in the Catalan page too.
  await search.fill("kenia");
  await page.getByRole("option", { name: "Kenya" }).click();
  await expect(page.getByRole("heading", { name: "Kenya" })).toBeVisible();
  await page.getByRole("button", { name: "Mira-ho" }).click();
  await expect(page).toHaveURL(/\/ca\/pais\/kenya$/);
  await expect(page.getByRole("heading", { level: 1, name: "Kenya" })).toBeVisible();
  await expect(page.locator("#malaria")).toContainText("Hi ha risc a tot el país");
  await page.locator("#vacunes").getByText("Què diu Sanitat").first().click();
  await expect(page.locator("#vacunes blockquote").first()).toContainText("tétanos");
});

test("picks a country on the map and changes what it shows", async ({ page }) => {
  await page.goto("/ca");
  const brazil = page.locator('[data-iso="BR"]');
  await expect(brazil).toHaveAttribute("data-level", "high");
  await brazil.click();
  await expect(page.getByRole("link", { name: "Veure Brasil" })).toBeVisible();
  await expect(page.locator('[data-iso="CL"]')).toHaveAttribute("data-level", "none");
  await page.getByRole("radio", { name: "Febre groga" }).check({ force: true });
  await expect(page.locator('[data-iso="TZ"]')).toHaveAttribute("data-level", "mid");
  await page.getByRole("radio", { name: "Hepatitis A" }).check({ force: true });
  await expect(page.locator('[data-iso="FR"]')).toHaveAttribute("data-level", "none");
});

test("warns about yellow fever only when the order calls for it", async ({ page }) => {
  await page.goto("/ca/ruta?p=KE");
  await page.getByRole("combobox", { name: "Afegeix un país" }).fill("tanz");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/p=KE(,|%2C)TZ/);
  const warning = page.getByText("Et demanaran el certificat, perquè abans passes per Kenya.");
  await expect(warning).toBeVisible();
  await page.getByRole("button", { name: "Puja Tanzània" }).click();
  await expect(page).toHaveURL(/p=TZ(,|%2C)KE/);
  await expect(warning).toBeHidden();
});

test("turns the route into a list for the appointment", async ({ page }) => {
  await page.goto("/ca/ruta?p=KE,IN&d=2030-03-14");
  await expect(page.getByRole("rowheader", { name: /Ràbia/ })).toBeHidden();
  await page.getByRole("checkbox", { name: "Seré fora més de 30 dies" }).check();
  await expect(page).toHaveURL(/l=1/);
  await page.getByRole("link", { name: "Fes la llista per a la cita" }).click();
  await expect(page).toHaveURL(/\/ca\/llista\?/);
  await expect(page.getByText("14 de març del 2030")).toBeVisible();
  await expect(page.getByRole("rowheader", { name: /Ràbia/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Imprimeix la llista" })).toBeVisible();
});

test("says when to ask for the appointment", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-01-10T10:00:00Z"));
  await page.goto("/ca");
  const date = page.getByLabel("Dia de sortida");
  // A date written before the page is ready goes unnoticed, so it is written again until there is an answer.
  await expect(async () => {
    await date.fill("");
    await date.fill("2027-02-20");
    await expect(page.getByText("Demana-la ara")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10_000 });
  await date.fill("2027-01-15");
  await expect(page.getByText("Truca avui")).toBeVisible();
});

test("keeps the page when the language changes", async ({ page }) => {
  await page.goto("/ca/pais/alemanya");
  await page.getByRole("button", { name: "Idioma" }).click();
  await expect(page.getByRole("menuitem", { name: "Català" })).toHaveAttribute("aria-current", "true");
  await page.getByRole("menuitem", { name: "Castellano" }).click();
  await expect(page).toHaveURL(/\/es\/pais\/alemania$/);
  await expect(page.getByRole("heading", { level: 1, name: "Alemania" })).toBeVisible();
  await page.getByRole("button", { name: "Idioma" }).click();
  await page.getByRole("menuitem", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/country\/germany$/);
  await expect(page.getByRole("heading", { level: 1, name: "Germany" })).toBeVisible();
  await page.goto("/ca/ruta?p=KE,TZ");
  await page.getByRole("button", { name: "Idioma" }).press("Enter");
  await expect(page.getByRole("menuitem", { name: "Català" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Castellano" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/es\/ruta\?p=KE(,|%2C)TZ/);
});

test("answers an unknown address in its language", async ({ page }) => {
  const response = await page.goto("/es/pais/narnia");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Esta página no existe" })).toBeVisible();
});
