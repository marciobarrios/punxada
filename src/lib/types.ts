export type Localized = { ca: string; es: string; en: string };

/** A piece of an official text, kept as plain text. */
export type Block = { kind: "heading" | "text" | "item"; text: string };

export type YellowFever = {
  /** Who has to show the certificate at the border. */
  entry: "none" | "fromRisk" | "all" | "unclear";
  ageMonths: number | null;
  /** Transit time that also counts as coming from a country with risk; 0 means any transit. */
  transitHours: number | null;
  /** What the WHO recommends to the traveller, apart from what the border asks for. */
  advice: "no" | "rarely" | "someAreas" | "yes" | "unclear";
  /** The country has yellow fever, so others may ask for the certificate after visiting it. */
  atRisk: boolean;
  year: number | null;
  before: boolean;
  quote: string;
};

export type Malaria = {
  /** medication: preventive pills in all or part of the country. bites: only avoiding mosquito bites. free: certified. */
  level: "none" | "free" | "bites" | "medication" | "unclear";
  types: Array<"A" | "B" | "C">;
  everywhere: boolean;
  year: number | null;
  before: boolean;
  quote: string | null;
};

export type WhoMalaria = { status: "cases" | "zero" | "certified" | "never"; year: number };

export type CdcMalaria = {
  url: string;
  areas: Array<string>;
  prophylaxis: Array<string>;
  medication: boolean;
  updated: string | null;
};

export type VaccineId =
  | "tetanus"
  | "hepatitisA"
  | "hepatitisB"
  | "typhoid"
  | "polio"
  | "meningitis"
  | "cholera"
  | "rabies"
  | "japaneseEncephalitis"
  | "tickEncephalitis"
  | "flu";

export type Vaccine = { id: VaccineId; required: boolean; longTripsOnly: boolean; quote: string };

export type DiseaseId = "dengue" | "chikungunya" | "schistosomiasis" | "chagas" | "leishmaniasis";

export type Disease = { id: DiseaseId; quote: string };

export type Mention = VaccineId | "dengue";

/** What the map, the search box and the route need for every country. */
export type CountrySummary = {
  iso: string;
  name: Localized;
  slug: Localized;
  region: "africa" | "americas" | "asia" | "europe" | "oceania";
  malaria: Pick<Malaria, "level" | "everywhere" | "types">;
  /** The Ministry's list and the WHO's latest data do not agree. */
  malariaDisputed: boolean;
  yellowFever: Pick<YellowFever, "entry" | "advice" | "atRisk" | "ageMonths" | "transitHours">;
  vaccines: Array<Pick<Vaccine, "id" | "required" | "longTripsOnly">>;
  diseases: Array<DiseaseId>;
  /** What the Foreign Ministry talks about and the Ministry of Health leaves out. */
  mentions: Array<Mention>;
  /** The Foreign Ministry has something specific to say about travelling there. null when it has no page. */
  notice: boolean | null;
};

export type Country = {
  iso: string;
  malaria: Malaria | null;
  yellowFever: YellowFever | null;
  otherRequirements: string | null;
  who: WhoMalaria | null;
  cdc: CdcMalaria | null;
  /** null when the Ministry of Health's advice tool has nothing on this country. */
  vaccines: Array<Vaccine> | null;
  diseases: Array<Disease>;
  maec: { url: string; updated: string | null; notes: Array<Block>; health: Array<Block>; entry: Array<Block> } | null;
};

export type Centre = {
  id: string;
  community: string;
  province: string;
  name: string;
  unit: string | null;
  address: string;
  city: string;
  phones: Array<string>;
  email: string | null;
  hours: Localized | null;
  bookingUrl: string | null;
  website: string | null;
  fee: Localized | null;
  notes: Localized | null;
  /** Whether it gives the yellow fever vaccine; null when nobody has checked. */
  yellowFever: boolean | null;
  /** changed and missing say how the Ministry's list differs. Set on the centres checked one by one against their own website. */
  checked: { status: "confirmed" | "changed" | "missing"; on: string; source: string | null } | null;
};
