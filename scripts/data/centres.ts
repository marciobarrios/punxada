import { existsSync, readFileSync } from "node:fs";
import type { Centre, Localized } from "../../src/lib/types.ts";
import { fold } from "./names.ts";
import { text } from "./parse.ts";

type Verified = {
  id: string;
  province: string;
  name: string;
  unit: string | null;
  address: string;
  postcode: string;
  city: string;
  phones: string[];
  email: string | null;
  hours: Localized | null;
  bookingUrl: string | null;
  website: string | null;
  fee: Localized | null;
  notes: Localized | null;
  status: "confirmed" | "changed";
  inMinistryList: boolean;
  sources: string[];
  checkedOn: string;
};

const title = (name: string) =>
  name
    .toLowerCase()
    .replaceAll(/(^|[\s(/-])(\p{L})/gu, (whole, before: string, letter: string) => before + letter.toUpperCase())
    .replaceAll(/ (De|La|Las|Los|Y|Del|I)(?= )/g, (word) => word.toLowerCase());

/** Said on its own, so it is not missed among the other notes. */
const NO_YELLOW_FEVER = {
  ca: "No administra la vacuna de la febre groga.",
  es: "No administra la vacuna de la fiebre amarilla.",
  en: "Does not give the yellow fever vaccine.",
};

const ACCENTS: Record<string, string> = {
  "Castilla y Leon": "Castilla y León",
  Leon: "León",
  Avila: "Ávila",
  "Castilla la Mancha": "Castilla-La Mancha",
  Tenerife: "Santa Cruz de Tenerife",
  Santander: "Cantabria",
  "País Vasco O Euskadi": "Euskadi",
  "Comunidad Foral de Navarra": "Navarra",
  Pamplona: "Navarra",
  "Principado de Asturias": "Asturias",
  Gijón: "Asturias",
  "Región de Murcia": "Murcia",
  Cartagena: "Murcia",
  "San Sebastian": "Gipuzkoa",
  Vitoria: "Araba",
  Bilbao: "Bizkaia",
  Logroño: "La Rioja",
  "Ciudad Autónoma de Ceuta": "Ceuta",
  "Ciudad Autónoma de Melilla": "Melilla",
  Palma: "Mallorca",
  Ibiza: "Eivissa",
};

/** Drops the labels the ministry puts before a phone or an address, which the page already says in its own words. */
const phone = (line: string) => {
  const clean = line
    .replace(/^(otros )?(tel[eé]fonos?|tfnos?)\b[.:]?\s*/i, "")
    .replace(
      /^(para |de )?((solicitar|solicitud( de)?|concertaci[oó]n de|petici[oó]n de|informaci[oó]n y) )?cita previa\s*:?\s*/i,
      "",
    )
    .replace(/^(de contacto|centralita)\s*:?\s*/i, "")
    .replace(
      /^las citas en el cvi ser[aá]n asignadas a trav[eé]s de salud responde[.:]\s*(tel[eé]fono:\s*)?/i,
      "Salud Responde: ",
    )
    .replace(/^:\s*/, "")
    .trim();
  return /\d{3}/.test(clean) && !/^de atenci[oó]n/i.test(clean) ? [clean] : [];
};
const place = (line: string) =>
  line
    .replace(/^direcci[oó]n:\s*/i, "")
    .replace(/^(\d{5})\s*[.–-]\s*/, "$1 ")
    .replace(/\.$/, "")
    .trim();

/** The ministry's page is one long list, with the community and the province as headings. */
export function parseCentres(html: string, verifiedFile: string): Centre[] {
  const verified = existsSync(verifiedFile) ? (JSON.parse(readFileSync(verifiedFile, "utf8")) as Verified[]) : [];
  const result: Centre[] = [];
  let community = "";
  let province = "";
  // Provinces with several centres list them in <li>; those with one put it right after the heading.
  const marks = [...html.matchAll(/<h1[^>]*><b>([\s\S]*?)<\/b><\/h1>|<h2>(?:<a[^>]*>)?([\s\S]*?)<\/h2>|<li>/g)];
  for (const [index, mark] of marks.entries()) {
    if (mark[1] !== undefined) {
      community = title(text(mark[1]));
      community = ACCENTS[community] ?? community;
      province = "";
    }
    if (mark[2] !== undefined) {
      province = title(text(mark[2]));
      province = ACCENTS[province] ?? province;
    }
    const item = html.slice(mark.index + mark[0].length, marks[index + 1]?.index).split("</li>")[0];
    if (community === "" || fold(community) === "cataluna" || !/\b\d{5}\b/.test(text(item))) continue;
    const lines = [...item.matchAll(/<p[^>]*>([\s\S]*?)(?=<\/?p\b|$)/g)]
      .flatMap((part) => part[1].split(/<br\s*\/?>/i))
      .map((line) => ({ html: line, text: text(line) }))
      .filter((line) => line.text !== "");
    if (lines.length < 2) continue;
    const names = lines.filter((line) => line.html.includes("negrita")).map((line) => line.text);
    const [first = lines[0].text, second = null] = names.filter((label) => !label.endsWith(":"));
    const shout = first === first.toUpperCase() && second === null;
    const name = shout
      ? title(first)
      : first === first.toUpperCase() && second !== null
        ? `${second} ${title(first)}`
        : first;
    const extra = first === first.toUpperCase() ? null : second;
    // Some notes for the public are in bold too, like the name of the unit.
    const note = extra !== null && (extra.length > 90 || /horario|cita/i.test(extra)) ? extra : null;
    const unit = note === null && extra !== null ? (extra === extra.toUpperCase() ? title(extra) : extra) : null;
    const rest = lines.filter((line) => line.text !== first && line.text !== second);
    const is = (pattern: RegExp) => (line: { text: string }) => pattern.test(line.text);
    const postcode = rest.find(is(/\b\d{5}\b(?!\s*\d)/));
    const phoneLine = is(/tel[eé]fono|\btel\b|\btfno|\b[689]\d{2}[\s.]?\d{2,3}[\s.]?\d{2,3}/i);
    const hourLine = is(/horario|lunes|martes|mi[eé]rcoles|jueves|viernes|\d{1,2}[:.,]\d{2} ?h?/i);
    const ignore = is(
      /^fax|autogeneraci[oó]n|correo|e-?mail|direcci[oó]n web|ubicaci[oó]n|citaci[oó]n web|cita electr|^https?:|^web/i,
    );
    const address = rest.filter(
      (line) =>
        line !== postcode &&
        !phoneLine(line) &&
        !hourLine(line) &&
        !ignore(line) &&
        !/citas? /i.test(line.text) &&
        line.text.length < 130,
    );
    const links = [...item.matchAll(/href="(https?:[^"]+)"/g)].map((match) => match[1]);
    const booking = links.find((link) => /sisaex|cita|vacunacioninternacional|savi/i.test(link)) ?? null;
    const hours = rest
      .filter((line) => hourLine(line) && !/^tel/i.test(line.text))
      .map((line) => line.text.replace(/^horarios?( de atenci[oó]n( al p[uú]blico| en consulta)?)?:?\s*/i, ""))
      .join(". ");
    result.push({
      id: fold(`${province} ${name} ${result.length}`).replaceAll(" ", "-"),
      community,
      province: province || community,
      name,
      unit,
      address: address
        .map((line) => place(line.text))
        .filter((line) => !line.endsWith(":"))
        .join(", "),
      city: place(postcode?.text ?? ""),
      phones: rest.filter((line) => phoneLine(line) && !/^fax/i.test(line.text)).flatMap((line) => phone(line.text)),
      email: /mailto:([^"?]+)/.exec(item)?.[1]?.trim() ?? null,
      hours: hours ? { ca: hours, es: hours, en: hours } : null,
      bookingUrl: booking,
      website: links.find((link) => link !== booking && !/maps\./.test(link)) ?? null,
      fee: null,
      notes: note === null ? null : { ca: note, es: note, en: note },
      yellowFever: null,
      checked: null,
    });
  }
  const catalan = verified.map((centre): Centre => ({
    id: centre.id,
    community: "Catalunya",
    province: centre.province,
    name: centre.name,
    unit: centre.unit,
    address: centre.address,
    city: `${centre.postcode} ${centre.city}`,
    phones: centre.phones,
    email: centre.email,
    hours: centre.hours,
    bookingUrl: centre.bookingUrl,
    website: centre.website,
    fee: centre.fee,
    notes: centre.notes && {
      ca: centre.notes.ca.replace(NO_YELLOW_FEVER.ca, "").trim(),
      es: centre.notes.es.replace(NO_YELLOW_FEVER.es, "").trim(),
      en: centre.notes.en.replace(NO_YELLOW_FEVER.en, "").trim(),
    },
    yellowFever: !centre.notes?.ca.includes(NO_YELLOW_FEVER.ca),
    checked: {
      status: centre.inMinistryList ? centre.status : "missing",
      on: centre.checkedOn,
      source: centre.sources[0] ?? null,
    },
  }));
  return [...catalan, ...result];
}
