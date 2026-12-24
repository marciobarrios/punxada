import { describe, expect, it } from "vitest";
import { groupOf, needsOf, reviewCount } from "@/lib/vaccines";
import type { VaccineId } from "@/lib/types";

const vaccine = (id: VaccineId, extra = {}) => ({ id, required: false, longTripsOnly: false, ...extra });

describe("vaccines", () => {
  it("groups them by what the Ministry says", () => {
    expect(groupOf(vaccine("tetanus"))).toBe("everyone");
    expect(groupOf(vaccine("typhoid"))).toBe("recommended");
    expect(groupOf(vaccine("rabies"))).toBe("depends");
    expect(groupOf(vaccine("rabies", { longTripsOnly: true }))).toBe("longTrips");
    expect(groupOf(vaccine("polio", { required: true }))).toBe("special");
  });

  it("adds up the countries of a route, with the strongest reason first", () => {
    const stops = [
      { iso: "IN", vaccines: [vaccine("cholera", { longTripsOnly: true })], mentions: ["typhoid", "dengue"] as const },
      { iso: "KE", vaccines: [vaccine("typhoid")], mentions: [] },
    ].map((stop) => ({ ...stop, mentions: [...stop.mentions] }));
    expect(needsOf(stops, false)).toEqual([{ id: "typhoid", group: "recommended", stops: ["IN", "KE"] }]);
    expect(needsOf(stops, true)).toContainEqual({ id: "cholera", group: "longTrips", stops: ["IN"] });
    expect(reviewCount(stops[0])).toBe(2);
  });
});
