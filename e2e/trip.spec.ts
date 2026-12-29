import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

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
  await expect(page.locator(".map-tag")).toHaveText("Kenya");
  await brazil.click();
  await expect(page.locator(".map-tag")).toHaveText("Brasil");
  await expect(page.getByRole("link", { name: "Veure Brasil" })).toBeVisible();
  await expect(page.locator('[data-iso="CL"]')).toHaveAttribute("data-level", "none");
  await page.getByRole("radio", { name: "Febre groga" }).check({ force: true });
  await expect(page.locator('[data-iso="TZ"]')).toHaveAttribute("data-level", "mid");
  await page.getByRole("radio", { name: "Hepatitis A" }).check({ force: true });
  await expect(page.locator('[data-iso="FR"]')).toHaveAttribute("data-level", "none");
});

const zoomOf = (page: Page) =>
  page.locator(".map-zoom").evaluate((element) => Number(getComputedStyle(element).getPropertyValue("--zoom")));

test("drags and zooms the map without choosing a country", async ({ page }) => {
  await page.goto("/ca");
  const map = page.locator(".map-frame");
  await page.getByRole("button", { name: "Amplia el mapa" }).click();
  await expect.poll(() => zoomOf(page)).toBeCloseTo(1.8);
  const box = (await map.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const before = await page.locator(".map-zoom").getAttribute("style");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 80, y - 20, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator(".map-zoom")).not.toHaveAttribute("style", before!);
  await expect(page.locator(".map-tag")).toHaveText("Kenya");
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -50);
  await page.keyboard.up("Control");
  await expect.poll(() => zoomOf(page)).toBeGreaterThan(2);
  await page.getByText("Món", { exact: true }).click();
  await expect.poll(() => zoomOf(page)).toBe(1);
});

/** Real fingers: the browser decides whether they are for the page or for the map. */
async function touchOf(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  return (type: "touchStart" | "touchMove" | "touchEnd", ...points: Array<[number, number]>) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
}

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("scrolls the page over the map until it is zoomed", async ({ page }) => {
    await page.goto("/ca");
    const box = (await page.locator(".map-frame").boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + 200];
    const touch = await touchOf(page);
    await touch("touchStart", [x, y]);
    for (const step of [20, 60, 100, 140]) {
      await touch("touchMove", [x, y - step]);
    }
    await touch("touchEnd");
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(50);
    expect(await zoomOf(page)).toBe(1);
  });

  test("pinches the map, drags it and picks a country", async ({ page }) => {
    await page.goto("/ca");
    const map = page.locator(".map-frame");
    await map.scrollIntoViewIfNeeded();
    const box = (await map.boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    const touch = await touchOf(page);

    await touch("touchStart", [x - 30, y], [x + 30, y]);
    for (const spread of [45, 60, 75, 90]) {
      await touch("touchMove", [x - spread, y], [x + spread, y]);
    }
    await touch("touchEnd");
    await expect.poll(() => zoomOf(page)).toBeCloseTo(3, 0);
    expect(await page.evaluate(() => window.visualViewport?.scale)).toBe(1);

    const [before, scroll] = [
      await page.locator(".map-zoom").getAttribute("style"),
      await page.evaluate(() => scrollY),
    ];
    await touch("touchStart", [x, y]);
    for (const step of [15, 30, 45, 60]) {
      await touch("touchMove", [x, y + step]);
    }
    await touch("touchEnd");
    await expect(page.locator(".map-zoom")).not.toHaveAttribute("style", before!);
    expect(await page.evaluate(() => scrollY)).toBe(scroll);
    await expect(page.locator(".map-tag")).toHaveText("Kenya");

    // Chrome ignores a tap right after a drag, in case it is there to stop the movement.
    await page.waitForTimeout(300);
    await page.touchscreen.tap(x, y);
    await expect(page.locator(".map-tag")).not.toHaveText("Kenya");
  });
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
  const field = page.getByRole("button", { name: "Dia de sortida" });
  const calendar = page.getByRole("dialog", { name: "Dia de sortida" });
  await field.click();
  await expect(calendar.getByRole("button", { name: /^Avui, .*10 de gener/ })).toBeFocused();
  await expect(calendar.getByRole("button", { name: /9 de gener/ }).first()).toBeDisabled();
  await calendar.getByRole("button", { name: "Ves al mes següent" }).click();
  await calendar.getByRole("button", { name: /20 de febrer/ }).click();
  await expect(calendar).toBeHidden();
  await expect(field).toHaveText("20 de febrer del 2027");
  await expect(field).toBeFocused();
  await expect(page.getByText("Demana-la ara")).toBeVisible();

  // The same with the keyboard: from the chosen day, five weeks and a day back.
  await field.press("Enter");
  await expect(calendar.getByRole("button", { name: /20 de febrer/ })).toBeFocused();
  for (const key of ["ArrowUp", "ArrowUp", "ArrowUp", "ArrowUp", "ArrowUp", "ArrowLeft"]) {
    await page.keyboard.press(key);
  }
  await expect(calendar.getByRole("button", { name: /15 de gener/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Truca avui")).toBeVisible();

  await field.click();
  await calendar.getByRole("button", { name: "Treu la data" }).click();
  await expect(field).toHaveText("Tria un dia");
});

test("keeps the departure day in the address of the route", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2030-01-10T10:00:00Z"));
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/ca/ruta?p=KE&d=2030-03-14");
  const field = page.getByRole("button", { name: "Dia de sortida" });
  await field.click();
  const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.getByRole("button", { name: /20 de març/ }).click();
  await expect(page).toHaveURL(/d=2030-03-20/);
  await field.click();
  await page.getByRole("button", { name: "Treu la data" }).click();
  await expect(page).not.toHaveURL(/d=/);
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
