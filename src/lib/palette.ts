import type { Layer } from "./layers";
import type { CountrySummary } from "./types";

/** The colours of a country's page say the most important thing about it before anyone reads it. */
export function paletteOf({ malaria, yellowFever }: Pick<CountrySummary, "malaria" | "yellowFever">): Layer {
  if (malaria.level === "medication") {
    return "malaria";
  }
  if (yellowFever.atRisk || yellowFever.entry === "all") {
    return "yellowFever";
  }
  if (malaria.level === "bites") {
    return "dengue";
  }
  return malaria.level === "unclear" ? "typhoid" : "rabies";
}
