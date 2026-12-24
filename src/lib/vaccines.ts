import type { Mention, Vaccine, VaccineId } from "./types";

export const GROUPS = ["everyone", "recommended", "depends", "longTrips", "special", "mentioned"] as const;
export type Group = (typeof GROUPS)[number];

/** Vaccines the Ministry ties to what you will do there: contact with animals or people, rural areas, risky activities. */
const DEPENDS = new Set<VaccineId>([
  "hepatitisB",
  "meningitis",
  "cholera",
  "rabies",
  "japaneseEncephalitis",
  "tickEncephalitis",
]);

/** The Ministry's own words decide the group; see the quotes in src/data/countries. */
export function groupOf(vaccine: Pick<Vaccine, "id" | "required" | "longTripsOnly">): Group {
  // Pilgrims to Mecca, or people who live where there is polio: never every traveller.
  if (vaccine.required) {
    return "special";
  }
  if (vaccine.longTripsOnly) {
    return "longTrips";
  }
  if (vaccine.id === "tetanus") {
    return "everyone";
  }
  return DEPENDS.has(vaccine.id) ? "depends" : "recommended";
}

/** How many vaccines there are to talk about at the appointment, whoever names them. */
export const reviewCount = ({ vaccines, mentions }: Omit<Stop, "iso">) =>
  vaccines.length + mentions.filter((id) => id !== "dengue").length;

type Stop = {
  iso: string;
  vaccines: Array<Pick<Vaccine, "id" | "required" | "longTripsOnly">>;
  mentions: Array<Mention>;
};
export type Need = { id: VaccineId; group: Group; stops: Array<string> };

/** The vaccines of several countries together, each with the strongest group it has in any of them. */
export function needsOf(stops: Array<Stop>, long: boolean): Array<Need> {
  const needs = new Map<VaccineId, Need>();
  const add = (id: VaccineId, group: Group, iso: string) => {
    if (group === "longTrips" && !long) {
      return;
    }
    const need = needs.get(id) ?? { id, group, stops: [] };
    need.stops.push(iso);
    if (GROUPS.indexOf(group) < GROUPS.indexOf(need.group)) {
      need.group = group;
    }
    needs.set(id, need);
  };
  for (const { iso, vaccines, mentions } of stops) {
    for (const vaccine of vaccines) {
      add(vaccine.id, groupOf(vaccine), iso);
    }
    for (const id of mentions) {
      if (id !== "dengue") {
        add(id, "mentioned", iso);
      }
    }
  }
  return [...needs.values()].toSorted((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group));
}
