/**
 * Downloads the official pages into data/raw. Usage: pnpm data:download [sanidad|pdf|maec|who|cdc] [--refresh]
 * Nothing personal is sent: the Ministry of Health's form gets the same made-up adult for every country.
 */
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { promisify } from "node:util";
import { page, pool, RAW, refresh, saved, session } from "./http.ts";
import { countries, toIso } from "./names.ts";

const SISAEX = "https://sisaex-vac-cita.mscbs.gob.es/sanitarios/consejos/";
const MAEC = "https://www.exteriores.gob.es/es/ServiciosAlCiudadano/Paginas/";
const CVI =
  "https://www.sanidad.gob.es/areas/sanidadExterior/laSaludTambienViaja/centrosVacunacionInternacional/centrosvacu.htm";
/** The WHO list of requirements by country, 2023, and its annex of countries with yellow fever. */
const PDF = "https://www.sanidad.gob.es/areas/sanidadExterior/laSaludTambienViaja/consejosSanitarios/docs/";
const PDFS = ["Listado_de_paises_2023", "Anexo_1_2023"];
const CDC = "https://wwwnc.cdc.gov/travel/destinations/";

/** The advice changes with the length of the trip, from 30 days on: more vaccines are recommended. */
const DURATIONS = { short: "15", long: "60" };

async function toRoute(send: ReturnType<typeof session>) {
  await send("datosViajero/iniciarConsejos.do");
  return send("datosViajero/siguiente.do", [
    ["dia", "1"],
    ["mes", "1"],
    ["anyo", "1990"],
    ["sexo", "H"],
    ["continuar", "Continuar"],
  ]);
}

async function sanidad() {
  await saved("sanidad/centres.html", () => page(CVI));
  const form = await saved("sanidad/countries.html", () => toRoute(session(SISAEX)));
  const codes = [...new Set([...form.matchAll(/<option value="([A-Z]{2})"/g)].map((match) => match[1]))];
  const batches: { file: string; codes: string[]; days: string }[] = [];
  for (const [name, days] of Object.entries(DURATIONS))
    for (let start = 0; start < codes.length; start += 10)
      batches.push({ file: `sanidad/advice-${name}-${start / 10}.html`, codes: codes.slice(start, start + 10), days });
  await pool(batches, 3, async (batch) => {
    await saved(batch.file, async () => {
      const send = session(SISAEX);
      await toRoute(send);
      await send("seleccionarRuta/incluirPais.do", [
        ...batch.codes.map((code): [string, string] => ["codigoPais", code]),
        ["incluir", "Incluir"],
      ]);
      await send("seleccionarRuta/siguiente.do", [["continuar", "Continuar"]]);
      await send("seleccionarTiposViaje/incluirTipo.do", [
        ["codigoTipo", "1"],
        ["incluir", "Incluir"],
      ]);
      await send("seleccionarTiposViaje/siguiente.do", [["continuar", "Continuar"]]);
      const result = await send("seleccionarFechaViaje/siguiente.do", [
        ["dia", "1"],
        ["mes", "5"],
        ["anyo", String(new Date().getFullYear() + 1)],
        ["duracion", batch.days],
        ["continuar", "Continuar"],
      ]);
      if (!result.includes("siguientes recomendaciones")) throw new Error(`No advice in ${batch.file}`);
      return result;
    });
  });
  console.log(`sanidad: ${codes.length} countries, ${batches.length} pages`);
}

/** Needs pdftotext, from poppler. */
async function pdf() {
  await mkdir(path.join(RAW, "sanidad-pdf"), { recursive: true });
  for (const name of PDFS) {
    const file = path.join(RAW, "sanidad-pdf", `${name}.pdf`);
    if (existsSync(file) && !refresh) continue;
    const response = await fetch(`${PDF}${name}.pdf`);
    if (!response.ok) throw new Error(`${response.status} ${name}.pdf`);
    await writeFile(file, Buffer.from(await response.arrayBuffer()));
    await promisify(execFile)("pdftotext", ["-layout", file]);
  }
  console.log(`pdf: ${PDFS.length} files`);
}

async function maec() {
  const list = await saved("maec/index.html", () => page(`${MAEC}Recomendaciones-de-viaje.aspx`));
  const slugs = [...new Set([...list.matchAll(/recomendaciones-de-viaje\.aspx\?trc=([^"&]+)"/gi)].map((m) => m[1]))];
  // The site answers 429 to anything faster.
  for (const slug of slugs)
    await saved(`maec/${decodeURIComponent(slug).replaceAll("/", "_")}.html`, async () => {
      await sleep(6000);
      return page(`${MAEC}Detalle-recomendaciones-de-viaje.aspx?trc=${slug}`);
    });
  console.log(`maec: ${slugs.length} countries`);
}

async function who() {
  const api = "https://ghoapi.azureedge.net/api/";
  for (const code of ["MALARIA_INDIG_STATUS", "MALARIA_EST_CASES", "MALARIA_EST_INCIDENCE"])
    await saved(`who/${code}.json`, () =>
      page(`${api}${code}?$filter=SpatialDimType eq 'COUNTRY' and TimeDim ge 2021`),
    ).catch((error: unknown) => console.error(`who: ${code}: ${String(error)}`));
  console.log("who: done");
}

/** Countries where the WHO has counted malaria cases, or did until recently. The CDC is only used to contrast malaria. */
async function malariaCountries() {
  const rows = JSON.parse(await readFile(path.join(RAW, "who/MALARIA_INDIG_STATUS.json"), "utf8")) as {
    value: { SpatialDim: string; Value: string }[];
  };
  const codes = new Set(rows.value.filter((row) => row.Value !== "No Malaria").map((row) => row.SpatialDim));
  return new Set(countries.filter((country) => codes.has(country.cca3)).map((country) => country.cca2));
}

/** One page every 20 seconds, as the CDC's robots.txt asks. */
async function cdc() {
  const list = await saved("cdc/index.html", () => page(`${CDC}list`));
  const all = [...new Set([...list.matchAll(/destinations\/traveler\/none\/([a-z0-9-]+)/g)].map((m) => m[1]))];
  const malaria = await malariaCountries();
  const wanted = all.filter((slug) => malaria.has(toIso(slug.replaceAll("-", " ")) ?? ""));
  let downloaded = 0;
  for (const slug of wanted) {
    await saved(`cdc/${slug}.html`, async () => {
      await sleep(20_000);
      downloaded += 1;
      return page(`${CDC}clinician/none/${slug}`);
    }).catch((error: unknown) => console.error(`cdc: ${slug}: ${String(error)}`));
  }
  console.log(`cdc: ${wanted.length} countries, ${downloaded} downloaded`);
}

const sources = { sanidad, pdf, maec, who, cdc };
const wanted = process.argv.slice(2).filter((name): name is keyof typeof sources => name in sources);
console.log(`Downloading${refresh ? " again" : ""}: ${(wanted.length > 0 ? wanted : Object.keys(sources)).join(", ")}`);
await Promise.all(
  (wanted.length > 0 ? wanted : (Object.keys(sources) as (keyof typeof sources)[])).map((n) => sources[n]()),
);
