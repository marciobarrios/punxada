import countries from "world-countries";

export const fold = (text: string) =>
  text
    .normalize("NFD")
    .replaceAll(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, " ")
    .trim();

/** Names the sources use that no dictionary has. An empty code means the entry is left out on purpose. */
const OVERRIDES: Record<string, string> = {
  // World Health Organization country list
  "bahamas the": "BS",
  "bolivia plurinational state of": "BO",
  bonaire: "BQ",
  saba: "BQ",
  "sint eustatius": "BQ",
  "cabo verde the republic of": "CV",
  congo: "CG",
  "democratic people s republic of korea": "KP",
  "eswatini kingdom of": "SZ",
  "iran islamic republic of": "IR",
  "korea republic of": "KR",
  "micronesia federated states of": "FM",
  "moldova republic of": "MD",
  "netherlands the": "NL",
  "north macedonia republic of": "MK",
  "tanzania united republic of": "TZ",
  "united kingdom with channel islands and isle of man": "GB",
  "venezuela bolivarian republic of": "VE",
  "christmas island indian ocean": "CX",
  "pitcairn islands": "PN",
  "wake island": "",
  turkey: "TR",
  "saint helena": "SH",
  // Foreign Ministry
  botsuana: "BW",
  brunei: "BN",
  corea: "KR",
  esuatini: "SZ",
  fiyi: "FJ",
  "guinea bissau": "GW",
  irak: "IQ",
  lesoto: "LS",
  "macedonia del norte": "MK",
  palaos: "PW",
  "puerto rico eeuu": "PR",
  "republica del congo": "CG",
  "republica democratica del congo": "CD",
  "santa sede": "VA",
  yibuti: "DJ",
  zimbabue: "ZW",
  bahrein: "BH",
  mali: "ML",
  malawi: "MW",
  kirguistan: "KG",
  kazajstan: "KZ",
  // CDC
  burma: "MM",
  "cape verde": "CV",
  "cocos islands": "CC",
  "democratic republic of congo": "CD",
  "east timor": "TL",
  "faroe island": "FO",
  "hong kong sar": "HK",
  "ivory coast": "CI",
  "macau sar": "MO",
  "st kitts and nevis": "KN",
  "the bahamas": "BS",
  "the gambia": "GM",
  "turks and caicos": "TC",
  "usvirgin islands": "VI",
  "south georgia south sandwich islands": "GS",
  azores: "",
  "canary islands": "",
  "easter island": "",
  "madeira islands": "",
};

/** Codes of the Ministry of Health's form that are not ISO, and regions that are not destinations. */
const SISAEX: Record<string, string> = {
  AK: "",
  IA: "",
  CE: "",
  XC: "",
  ZZ: "",
  FX: "",
  HW: "",
  XL: "",
  MI: "",
  XA: "",
  XO: "",
  XZ: "",
  RA: "",
  XI: "",
  EU: "",
  AN: "",
  XP: "PS",
  KV: "XK",
  TE: "TL",
  YI: "DJ",
};

const byName = new Map<string, string>();
const english = new Intl.DisplayNames("en", { type: "region" });
const spanish = new Intl.DisplayNames("es", { type: "region" });
// Main names win over alternative spellings, some of which two countries share.
for (const pick of [
  (c: (typeof countries)[number]) => [
    c.name.common,
    english.of(c.cca2),
    spanish.of(c.cca2),
    c.translations.spa?.common,
  ],
  (c: (typeof countries)[number]) => [c.name.official, c.translations.spa?.official],
  (c: (typeof countries)[number]) => c.altSpellings.filter((name) => name.length > 3),
])
  for (const country of countries)
    for (const name of pick(country)) if (name && !byName.has(fold(name))) byName.set(fold(name), country.cca2);

export function toIso(name: string) {
  const key = fold(name);
  const code = OVERRIDES[key] ?? byName.get(key);
  if (code === undefined) throw new Error(`Unknown country name: ${name}`);
  return code === "" ? null : code;
}

export function fromSisaex(code: string) {
  const iso = SISAEX[code] ?? code;
  return iso === "" ? null : iso;
}

export { countries };
