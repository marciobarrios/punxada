import { yellowFeverChecks } from "./trip";
import type { CountrySummary, VaccineId } from "./types";
import { needsOf } from "./vaccines";
import type { Group } from "./vaccines";

export type Tone = "red" | "blue" | "violet";
type MalariaStamp = "medication" | "bites" | "unclear";
type YellowStamp = "required" | "recommended" | "someAreas";

/** One thing to ask about at the appointment, with the stamp it gets in the booklet. */
export type Row = (
  | { id: "malaria"; stamp: MalariaStamp; everywhere: boolean }
  | { id: "yellowFever"; stamp: YellowStamp }
  | { id: VaccineId; stamp: Group }
) & { where: Array<string> };

type Stop = Pick<CountrySummary, "iso" | "malaria" | "yellowFever" | "vaccines" | "mentions">;

const TONES: Record<Group, Tone> = {
  everyone: "blue",
  recommended: "blue",
  depends: "red",
  longTrips: "violet",
  special: "red",
  mentioned: "violet",
};

export const toneOf = (row: Row): Tone => {
  if (row.id === "malaria") {
    return "red";
  }
  if (row.id === "yellowFever") {
    return row.stamp === "recommended" ? "blue" : "red";
  }
  return TONES[row.stamp];
};

/** The keys of the messages of a row. */
export const titleKey = (row: Row) => (row.id === "malaria" ? "list.malaria" : (`vaccines.${row.id}.name` as const));

export const stampKey = (row: Row) => {
  if (row.id === "malaria") {
    return `list.malariaStamp.${row.stamp}` as const;
  }
  return row.id === "yellowFever" ? (`list.yellowStamp.${row.stamp}` as const) : (`groups.${row.stamp}.stamp` as const);
};

export const textKey = (row: Row) => {
  if (row.id === "malaria") {
    return `country.malariaFact.${row.everywhere ? "everywhere" : row.stamp}` as const;
  }
  if (row.id === "yellowFever") {
    return row.stamp === "required"
      ? "country.tenDays"
      : (`country.advice.${row.stamp === "recommended" ? "yes" : "someAreas"}` as const);
  }
  return `vaccines.${row.id}.text` as const;
};

const yellow = (stamp: YellowStamp, where: Array<string>): Row => ({ id: "yellowFever", stamp, where });

/** Everything to ask about for a trip, the most pressing first. */
export function rowsOf(stops: Array<Stop>, long: boolean): Array<Row> {
  const isos = (list: Array<Stop>) => list.map(({ iso }) => iso);
  const malaria = (stamp: MalariaStamp, everywhere: boolean): Row => ({
    id: "malaria",
    stamp,
    everywhere,
    where: isos(
      stops.filter(
        ({ malaria: risk }) => risk.level === stamp && (stamp === "medication" && risk.everywhere) === everywhere,
      ),
    ),
  });
  const advised = (advice: "yes" | "someAreas") =>
    isos(stops.filter(({ yellowFever }) => yellowFever.advice === advice));
  const asked = yellowFeverChecks(stops).filter(({ certificate }) => certificate === "all" || certificate === "after");
  return [
    malaria("medication", true),
    malaria("medication", false),
    malaria("bites", false),
    malaria("unclear", false),
    yellow(
      "required",
      asked.map(({ iso }) => iso),
    ),
    yellow("recommended", advised("yes")),
    yellow("someAreas", advised("someAreas")),
    ...needsOf(stops, long).map(({ id, group, stops: where }): Row => ({ id, stamp: group, where })),
  ].filter(({ where }) => where.length > 0);
}
