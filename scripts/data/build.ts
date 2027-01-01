/** Builds src/data from the pages in data/raw. Usage: pnpm data:build */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type {
  Centre,
  Country,
  CountrySummary,
  Disease,
  DiseaseId,
  Localized,
  Malaria,
  Vaccine,
  VaccineId,
  WhoMalaria,
  YellowFever,
} from "../../src/lib/types.ts";
import { parseCentres } from "./centres.ts";
import { RAW } from "./http.ts";
import { countries, fold, fromSisaex, toIso } from "./names.ts";
import {
  hasNotice,
  maecSection,
  maecUpdated,
  mentionsOf,
  parseAnnex,
  parseCdcMalaria,
  parseCountryList,
  text,
} from "./parse.ts";

const OUT = path.resolve(import.meta.dirname, "../../src/data");
const MAEC = "https://www.exteriores.gob.es/es/ServiciosAlCiudadano/Paginas/Detalle-recomendaciones-de-viaje.aspx?trc=";
const read = (file: string) => readFileSync(path.join(RAW, file), "utf8");
const day = (file: string) => statSync(path.join(RAW, file)).mtime.toISOString().slice(0, 10);
const pages = (folder: string) =>
  existsSync(path.join(RAW, folder))
    ? readdirSync(path.join(RAW, folder)).filter((file) => file.endsWith(".html") && file !== "index.html")
    : [];

const VACCINES: Record<string, VaccineId> = {
  "TETANOS-DIFTERIA": "tetanus",
  "HEPATITIS A": "hepatitisA",
  "HEPATITIS B": "hepatitisB",
  "FIEBRE TIFOIDEA": "typhoid",
  POLIO: "polio",
  "ENFERMEDAD MENINGOCÓCICA": "meningitis",
  COLERA: "cholera",
  RABIA: "rabies",
  "ENCEFALITIS JAPONESA": "japaneseEncephalitis",
  "ENCEFALITIS PRIMAVERO-ESTIVAL": "tickEncephalitis",
  GRIPE: "flu",
};
/** Listed among the vaccines, but the text only gives advice against bites or fresh water. */
const NOT_VACCINES: Record<string, DiseaseId> = { DENGUE: "dengue", ESQUISTOSOMIASIS: "schistosomiasis" };
const ORDER = [...new Set(Object.values(VACCINES))];

function disease(quote: string): DiseaseId | null {
  const start = fold(quote).slice(0, 60);
  if (start.startsWith("dengue")) return "dengue";
  if (start.includes("chikungunya")) return "chikungunya";
  if (start.startsWith("esquistosomiasis")) return "schistosomiasis";
  if (start.includes("chagas")) return "chagas";
  if (start.startsWith("leishmaniasis")) return "leishmaniasis";
  return null;
}

const pretty = (quote: string) =>
  quote
    .replaceAll(/([.:,])(?=\p{L})/gu, "$1 ")
    .replaceAll(/\s+/g, " ")
    .trim();

type Advice = { vaccines: Map<VaccineId, Vaccine>; diseases: Map<DiseaseId, Disease> };

function sanidad() {
  const options = [...read("sanidad/countries.html").matchAll(/<option value="([A-Z]{2})"[^>]*>([^<]*)/g)];
  const codes = new Map(options.map((option) => [text(option[2]), option[1]]));
  const result = new Map<string, Advice>();
  const files = pages("sanidad").filter((file) => file.startsWith("advice-"));
  // Short trips first: whatever only shows up afterwards is for long trips.
  for (const file of files.toSorted((a, b) => Number(b.includes("short")) - Number(a.includes("short")))) {
    for (const table of read(`sanidad/${file}`).matchAll(/<table summary="([^"]+)">([\s\S]*?)<\/table>/g)) {
      const cells = [...table[2].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((cell) => text(cell[1]));
      const isVaccines = table[1].startsWith("Vacunas");
      const rows = isVaccines ? cells : cells.slice(1);
      for (let at = 0; at < rows.length; at += isVaccines ? 3 : 2) {
        const code = codes.get(rows[at]);
        if (code === undefined) throw new Error(`${file}: unknown country ${rows[at]}`);
        const iso = fromSisaex(code);
        if (iso === null) continue;
        const advice = result.get(iso) ?? { vaccines: new Map(), diseases: new Map() };
        result.set(iso, advice);
        const label = isVaccines ? rows[at + 1] : "";
        const quote = pretty(rows[at + (isVaccines ? 2 : 1)]);
        const found = isVaccines ? NOT_VACCINES[label] : disease(quote);
        if (found) {
          if (!advice.diseases.has(found)) advice.diseases.set(found, { id: found, quote });
          continue;
        }
        // Yellow fever and malaria come from the 2023 list, which is newer than these texts.
        if (!isVaccines || label === "FIEBRE AMARILLA") continue;
        const id = VACCINES[label];
        if (id === undefined) throw new Error(`${file}: unknown vaccine ${label}`);
        const required = table[1] === "Vacunas obligatorias";
        const known = advice.vaccines.get(id);
        if (known === undefined) advice.vaccines.set(id, { id, required, longTripsOnly: file.includes("long"), quote });
        else if (required) known.required = true;
      }
    }
  }
  return result;
}

function who() {
  const result = new Map<string, WhoMalaria>();
  const rows = (
    JSON.parse(read("who/MALARIA_INDIG_STATUS.json")) as {
      value: { SpatialDim: string; TimeDim: number; Value: string }[];
    }
  ).value;
  const latest = Math.max(...rows.map((row) => row.TimeDim));
  const byIso3 = new Map(countries.map((country) => [country.cca3, country.cca2]));
  for (const row of rows) {
    const iso = byIso3.get(row.SpatialDim);
    if (row.TimeDim !== latest || iso === undefined) continue;
    const status = row.Value.startsWith("One or more")
      ? "cases"
      : row.Value.startsWith("Zero")
        ? "zero"
        : row.Value.startsWith("Certified")
          ? "certified"
          : "never";
    result.set(iso, { status, year: latest });
  }
  return result;
}

const slugify = (name: string) => fold(name).replaceAll(" ", "-");

/** Where the usual name is not the one of the standard. */
const NAMES: Record<string, Localized> = {
  CD: {
    ca: "República Democràtica del Congo",
    es: "República Democrática del Congo",
    en: "Democratic Republic of the Congo",
  },
  CG: { ca: "República del Congo", es: "República del Congo", en: "Republic of the Congo" },
  CI: { ca: "Costa d’Ivori", es: "Costa de Marfil", en: "Ivory Coast" },
  LA: { ca: "Laos", es: "Laos", en: "Laos" },
  HK: { ca: "Hong Kong", es: "Hong Kong", en: "Hong Kong" },
  MO: { ca: "Macau", es: "Macao", en: "Macau" },
};

function names(iso: string): Localized {
  if (NAMES[iso]) return NAMES[iso];
  const [ca, es, en] = ["ca", "es", "en"].map((locale) => new Intl.DisplayNames(locale, { type: "region" }).of(iso)!);
  return { ca, es, en: en.replace(" & ", " and ") };
}

const REGIONS = { Africa: "africa", Americas: "americas", Asia: "asia", Europe: "europe", Oceania: "oceania" } as const;

const list = new Map<string, { yellowFever: YellowFever; malaria: Malaria; other: string | null }>();
const atRisk = new Set(parseAnnex(read("sanidad-pdf/Anexo_1_2023.txt")).map(toIso));
for (const entry of parseCountryList(read("sanidad-pdf/Listado_de_paises_2023.txt"), (heading) =>
  atRisk.has(toIso(heading)),
)) {
  const iso = toIso(entry.heading);
  // Bonaire, Saba and Sint Eustatius share one code; the first one speaks for the three.
  if (iso !== null && !list.has(iso)) list.set(iso, entry);
}

const maec = new Map<string, NonNullable<Country["maec"]>>();
for (const file of pages("maec")) {
  const html = read(`maec/${file}`);
  const name = file.replace(/\.html$/, "");
  const iso = toIso(name.replaceAll("+", " "));
  if (iso === null) continue;
  const papers = maecSection(html, "Documentación y visados");
  const from = papers.findIndex((block) => /^vacunas?\b/i.test(block.text) && block.text.length < 60);
  const after = papers.slice(from + 1);
  const until = after.findIndex((block) => block.kind === "heading" && !/vacun|obligator|recomend/i.test(block.text));
  maec.set(iso, {
    url: `${MAEC}${encodeURIComponent(name).replaceAll("%2B", "+")}`,
    updated: maecUpdated(html),
    notes: maecSection(html, "Notas importantes"),
    health: maecSection(html, "Sanidad"),
    entry: from === -1 ? [] : after.slice(0, until === -1 ? undefined : until),
  });
}

const cdc = new Map<string, Country["cdc"]>();
const cdcSeen = new Set<string>();
for (const file of pages("cdc")) {
  const slug = file.replace(/\.html$/, "");
  const iso = toIso(slug.replaceAll("-", " "));
  if (iso === null) continue;
  cdcSeen.add(iso);
  const malaria = parseCdcMalaria(read(`cdc/${file}`));
  if (malaria) cdc.set(iso, { url: `https://wwwnc.cdc.gov/travel/destinations/clinician/none/${slug}`, ...malaria });
}

const advice = sanidad();
const cases = who();
const summaries: CountrySummary[] = [];
await rm(path.join(OUT, "countries"), { recursive: true, force: true });
await mkdir(path.join(OUT, "countries"), { recursive: true });

for (const { cca2: iso, region } of countries) {
  // Spain is where the trip starts, and uninhabited territories are not destinations.
  if (iso === "ES" || !(region in REGIONS) || !(list.has(iso) || maec.has(iso) || advice.has(iso))) continue;
  if (["BV", "HM", "GS", "TF", "UM", "SJ"].includes(iso)) continue;
  const entry = list.get(iso);
  const found = advice.get(iso);
  const country: Country = {
    iso,
    malaria: entry?.malaria ?? null,
    yellowFever: entry?.yellowFever ?? null,
    otherRequirements: entry?.other ?? null,
    who: cases.get(iso) ?? null,
    cdc: cdc.get(iso) ?? null,
    vaccines: found ? [...found.vaccines.values()].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id)) : null,
    diseases: found ? [...found.diseases.values()] : [],
    maec: maec.get(iso) ?? null,
  };
  const name = names(iso);
  const level = country.malaria?.level ?? "unclear";
  const risky = level === "medication" || level === "bites";
  summaries.push({
    iso,
    name,
    slug: { ca: slugify(name.ca), es: slugify(name.es), en: slugify(name.en) },
    region: REGIONS[region as keyof typeof REGIONS],
    malaria: { level, everywhere: country.malaria?.everywhere ?? false, types: country.malaria?.types ?? [] },
    malariaDisputed: country.who !== null && country.malaria !== null && risky !== (country.who.status === "cases"),
    yellowFever: {
      entry: country.yellowFever?.entry ?? "unclear",
      advice: country.yellowFever?.advice ?? "unclear",
      atRisk: atRisk.has(iso),
      ageMonths: country.yellowFever?.ageMonths ?? null,
      transitHours: country.yellowFever?.transitHours ?? null,
    },
    vaccines: (country.vaccines ?? []).map(({ id, required, longTripsOnly }) => ({ id, required, longTripsOnly })),
    diseases: country.diseases.map(({ id }) => id),
    mentions: country.maec
      ? mentionsOf([...country.maec.health, ...country.maec.entry]).filter(
          (id) => !found?.vaccines.has(id as VaccineId) && !found?.diseases.has(id as DiseaseId),
        )
      : [],
    notice: country.maec ? hasNotice(country.maec.notes) : null,
  });
  await writeFile(path.join(OUT, "countries", `${iso}.json`), `${JSON.stringify(country, null, 1)}\n`);
}

const centres: Centre[] = parseCentres(read("sanidad/centres.html"), path.resolve(RAW, "../catalan-centres.json"));
const meta = {
  sanidad: day("sanidad/countries.html"),
  centres: day("sanidad/centres.html"),
  maec: day("maec/index.html"),
  who: day("who/MALARIA_INDIG_STATUS.json"),
  whoYear: [...cases.values()][0].year,
  cdc: day("cdc/index.html"),
};
summaries.sort((a, b) => a.name.ca.localeCompare(b.name.ca, "ca"));
await writeFile(path.join(OUT, "index.json"), `${JSON.stringify(summaries, null, 1)}\n`);
await writeFile(path.join(OUT, "centres.json"), `${JSON.stringify(centres, null, 1)}\n`);
await writeFile(path.join(OUT, "meta.json"), `${JSON.stringify(meta, null, 1)}\n`);

const count = <T>(items: T[], key: (item: T) => unknown) =>
  Object.entries(Object.groupBy(items, (item) => String(key(item))))
    .map(([name, group]) => `${name} ${group!.length}`)
    .join(", ");
console.log(
  `${summaries.length} countries, ${maec.size} from the Foreign Ministry, ${cdcSeen.size} read from the CDC, ${centres.length} centres`,
);
console.log(`malaria: ${count(summaries, (c) => c.malaria.level)}`);
console.log(
  `malaria disputed: ${summaries
    .filter((c) => c.malariaDisputed)
    .map((c) => c.name.es)
    .join(", ")}`,
);
console.log(
  `yellow fever entry: ${count(summaries, (c) => c.yellowFever.entry)}; advice: ${count(summaries, (c) => c.yellowFever.advice)}; at risk: ${atRisk.size}`,
);
console.log(`foreign ministry notices: ${count(summaries, (c) => c.notice)}`);
console.log(
  `no vaccines: ${summaries
    .filter((c) => c.vaccines.length === 0)
    .map((c) => c.name.es)
    .join(", ")}`,
);
console.log(
  `not in the 2023 list: ${summaries
    .filter((c) => !list.has(c.iso))
    .map((c) => c.name.es)
    .join(", ")}`,
);
