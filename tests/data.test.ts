import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import ca from "../messages/ca.json";
import en from "../messages/en.json";
import es from "../messages/es.json";
import centresJson from "@/data/centres.json";
import countriesJson from "@/data/index.json";
import map from "@/data/map.json";
import type { Centre, Country, CountrySummary } from "@/lib/types";

const DATA = path.resolve(import.meta.dirname, "../src/data");
const countries = countriesJson as Array<CountrySummary>;
const centres = centresJson as Array<Centre>;
const country = (iso: string) => countries.find((candidate) => candidate.iso === iso)!;
const detail = (iso: string) => JSON.parse(readFileSync(path.join(DATA, `countries/${iso}.json`), "utf8")) as Country;

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): Array<[string, string]> {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string" ? [[`${prefix}${key}`, value] as [string, string]] : flatten(value, `${prefix}${key}.`),
  );
}
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)[},]/g)].map((match) => match[1]).toSorted();

describe("messages", () => {
  it.each([
    ["es", es],
    ["en", en],
  ])("say the same things in %s as in Catalan, with the same values", (_, messages) => {
    const translated = new Map(flatten(messages));
    expect([...translated.keys()]).toEqual(flatten(ca).map(([key]) => key));
    for (const [key, text] of flatten(ca)) {
      expect(placeholders(translated.get(key) ?? ""), key).toEqual(placeholders(text));
    }
  });
});

describe("countries", () => {
  it("have a file, a place on the map and an address of their own", () => {
    const shapes = new Set(map.shapes.map((shape) => shape.iso));
    expect(readdirSync(path.join(DATA, "countries"))).toHaveLength(countries.length);
    for (const { iso } of countries) {
      expect(existsSync(path.join(DATA, `countries/${iso}.json`)), iso).toBe(true);
      expect(shapes.has(iso), iso).toBe(true);
    }
    for (const locale of ["ca", "es", "en"] as const) {
      expect(new Set(countries.map(({ slug }) => slug[locale])).size).toBe(countries.length);
    }
  });

  // Read by a person in the documents the data comes from.
  it("match the official documents", () => {
    expect(country("KE")).toMatchObject({
      malaria: { level: "medication", everywhere: true, types: ["C"] },
      yellowFever: { entry: "fromRisk", advice: "someAreas", atRisk: true, ageMonths: 12 },
    });
    expect(country("MY")).toMatchObject({ malariaDisputed: true, yellowFever: { transitHours: 12, atRisk: false } });
    expect(country("FR").malaria.level).toBe("none");
    expect(country("GH").yellowFever.entry).toBe("all");
    expect(country("KE").vaccines.find(({ id }) => id === "rabies")?.longTripsOnly).toBe(true);
    expect(country("IN").mentions).toContain("typhoid");
  });

  it("keep the official text of everything they claim", () => {
    for (const { iso, malaria, yellowFever } of countries) {
      const { malaria: full, yellowFever: fever, vaccines } = detail(iso);
      if (malaria.level === "medication" || malaria.level === "bites") {
        expect(full?.quote, iso).toBeTruthy();
      }
      if (yellowFever.entry !== "unclear") {
        expect(fever?.quote, iso).toBeTruthy();
      }
      for (const vaccine of vaccines ?? []) {
        expect(vaccine.quote, `${iso} ${vaccine.id}`).not.toBe("");
      }
    }
  });
});

describe("centres", () => {
  it("cover every community, with an address and a way to get in touch", () => {
    expect(new Set(centres.map((centre) => centre.community)).size).toBe(19);
    for (const { id, name, address, city } of centres) {
      expect(name, id).not.toBe("");
      expect(address + city, id).toMatch(/\d{5}/);
    }
    expect(new Set(centres.map((centre) => centre.id)).size).toBe(centres.length);
  });

  it("have been checked one by one in Catalonia", () => {
    const catalan = centres.filter((centre) => centre.community === "Catalunya");
    expect(catalan).toHaveLength(18);
    for (const { checked, phones } of catalan) {
      expect(checked?.source).toMatch(/^https?:/);
      expect(phones.length).toBeGreaterThan(0);
    }
  });
});
