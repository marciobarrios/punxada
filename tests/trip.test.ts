import { describe, expect, it } from "vitest";
import { appointment, isDate, readTrip, today, tripQuery, yellowFeverChecks } from "@/lib/trip";
import type { CountrySummary } from "@/lib/types";

const known = (iso: string) => ["KE", "TZ", "IN"].includes(iso);

const stop = (iso: string, entry: CountrySummary["yellowFever"]["entry"], atRisk: boolean) => ({
  iso,
  yellowFever: { entry, atRisk, advice: "no" as const, ageMonths: null, transitHours: null },
});

describe("appointment", () => {
  it.each([
    ["2027-03-01", "early", 60],
    ["2027-02-25", "now", 56],
    ["2027-01-28", "now", 28],
    ["2027-01-27", "late", 27],
    ["2026-12-31", "late", 0],
    ["2026-12-30", "past", -1],
  ])("leaving on %s it is %s", (departure, state, days) => {
    expect(appointment("2026-12-31", departure)).toMatchObject({ state, days });
  });

  it("gives the window from eight to four weeks before, across daylight saving", () => {
    expect(appointment("2027-01-01", "2027-04-10")).toMatchObject({ from: "2027-02-13", to: "2027-03-13" });
  });
});

describe("dates", () => {
  it("rejects what is not a real day", () => {
    expect(isDate("2027-02-28")).toBe(true);
    for (const wrong of ["2027-02-30", "28/02/2027", "", undefined]) {
      expect(isDate(wrong)).toBe(false);
    }
  });

  it("uses the day of the traveller, not the one of the server", () => {
    expect(today(new Date("2026-12-24T23:30:00Z"))).toBe("2026-12-25");
  });
});

describe("the trip in the address", () => {
  it("reads it and drops unknown, repeated and wrong values", () => {
    expect(readTrip({ p: "ke,XX,TZ,ke", d: "tomorrow", l: "1" }, known)).toEqual({
      stops: ["KE", "TZ"],
      date: null,
      long: true,
    });
    expect(readTrip({}, known)).toEqual({ stops: [], date: null, long: false });
  });

  it("writes back what it reads", () => {
    const trip = { stops: ["KE", "IN"], date: "2027-03-14", long: true };
    expect(readTrip(tripQuery(trip), known)).toEqual(trip);
  });
});

describe("yellow fever along the route", () => {
  const kenya = stop("KE", "fromRisk", true);
  const tanzania = stop("TZ", "fromRisk", false);
  const ghana = stop("GH", "all", true);
  const certificates = (stops: Array<ReturnType<typeof stop>>) =>
    yellowFeverChecks(stops).map((check) => check.certificate);

  it("depends on the order", () => {
    expect(certificates([kenya, tanzania])).toEqual(["none", "after"]);
    expect(certificates([tanzania, kenya])).toEqual(["none", "none"]);
  });

  it("names the country that causes it, and says whether another order avoids it", () => {
    expect(yellowFeverChecks([kenya, tanzania])[1]).toMatchObject({ because: ["KE"], avoidable: true });
    // Going to Kenya first would move the problem to the other country.
    expect(yellowFeverChecks([ghana, kenya])[1]).toMatchObject({ because: ["GH"], avoidable: false });
  });

  it("does not depend on it where everyone is asked, or nobody", () => {
    expect(certificates([ghana, stop("ES", "none", false), stop("TW", "unclear", false)])).toEqual([
      "all",
      "none",
      "unclear",
    ]);
  });
});
