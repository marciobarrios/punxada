import { describe, expect, it } from "vitest";
import index from "@/data/index.json";
import { rowsOf, textKey } from "@/lib/stamps";
import type { CountrySummary } from "@/lib/types";

const countries = new Map((index as Array<CountrySummary>).map((country) => [country.iso, country]));
const rows = (isos: Array<string>, long = false) =>
  rowsOf(
    isos.flatMap((iso) => countries.get(iso) ?? []),
    long,
  );
const certificate = (isos: Array<string>) =>
  rows(isos).find(({ id, stamp }) => id === "yellowFever" && stamp === "required")?.where;

describe("rowsOf", () => {
  it("keeps apart malaria all over the country and malaria in some areas", () => {
    const malaria = rows(["KE", "IN"]).filter(({ id }) => id === "malaria");
    expect(malaria.map(({ where }) => where)).toEqual([["KE"], ["IN"]]);
    expect(malaria.map(textKey)).toEqual(["country.malariaFact.everywhere", "country.malariaFact.medication"]);
  });

  it("asks for the yellow fever certificate only when the order calls for it", () => {
    expect(certificate(["KE", "TZ"])).toEqual(["TZ"]);
    expect(certificate(["TZ", "KE"])).toBeUndefined();
  });

  it("adds the vaccines of long trips only when the trip is long", () => {
    expect(rows(["KE"]).map(({ stamp }) => stamp)).not.toContain("longTrips");
    expect(rows(["KE"], true).map(({ stamp }) => stamp)).toContain("longTrips");
  });
});
