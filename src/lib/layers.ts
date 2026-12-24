import type { CountrySummary } from "./types";

export const LAYERS = ["malaria", "yellowFever", "dengue", "rabies", "typhoid"] as const;
export type Layer = (typeof LAYERS)[number];

/** high and mid are drawn solid and striped; unknown means that no official source we read covers the country. */
export type Level = "high" | "mid" | "none" | "unknown";

export function levelOf(country: CountrySummary, layer: Layer): Level {
  if (layer === "malaria") {
    const { level } = country.malaria;
    if (level === "medication") {
      return "high";
    }
    if (level === "bites") {
      return "mid";
    }
    return level === "unclear" ? "unknown" : "none";
  }
  if (layer === "yellowFever") {
    const { atRisk, entry } = country.yellowFever;
    if (atRisk) {
      return "high";
    }
    if (entry === "fromRisk" || entry === "all") {
      return "mid";
    }
    return entry === "unclear" ? "unknown" : "none";
  }
  const listed =
    layer === "dengue" ? country.diseases.includes("dengue") : country.vaccines.some((vaccine) => vaccine.id === layer);
  if (listed) {
    return "high";
  }
  if (country.mentions.includes(layer)) {
    return "mid";
  }
  // Every country the Ministry's tool covers has at least the tetanus advice.
  return country.vaccines.length === 0 ? "unknown" : "none";
}
