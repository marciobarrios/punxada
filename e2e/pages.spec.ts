import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = [
  "/ca",
  "/es",
  "/ca/pais/kenya",
  "/es/pais/malasia",
  "/ca/pais/curacao",
  "/ca/ruta?p=KE,TZ&d=2030-01-01",
  "/ca/llista?p=KE,TZ&l=1",
  "/es/centros",
  "/ca/fonts",
  "/en",
  "/en/country/democratic-republic-of-the-congo",
  "/en/route?p=KE,TZ&d=2030-01-01",
  "/en/list?p=KE,TZ&l=1",
  "/en/centres",
  "/en/sources",
];

for (const path of PAGES) {
  test(`${path} is accessible and fits on a phone`, async ({ page }) => {
    const errors: Array<string> = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html.slice(0, 160)}`)).toEqual([]);
    await page.setViewportSize({ width: 360, height: 780 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    expect(errors).toEqual([]);
  });
}
