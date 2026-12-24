import { describe, expect, it } from "vitest";
import { mentionsOf } from "../scripts/data/parse";

const text = (value: string) => ({ kind: "text" as const, text: value });

describe("vaccines named by the Foreign Ministry", () => {
  it("counts them only when it is talking about vaccines", () => {
    expect(mentionsOf([text("Se recomienda vacunarse contra la hepatitis A y B y la rabia.")])).toEqual([
      "hepatitisA",
      "hepatitisB",
      "rabies",
    ]);
    expect(mentionsOf([text("Hay casos de cólera en el norte. No hay vacunas obligatorias.")])).toEqual([]);
  });

  it("reads the lists under a heading about vaccines", () => {
    const blocks = [{ kind: "heading" as const, text: "Vacunas" }, text("Recomendadas: fiebre tifoidea, polio.")];
    expect(mentionsOf(blocks)).toEqual(["typhoid", "polio"]);
  });

  it("does not take bird flu for flu", () => {
    expect(mentionsOf([text("No hay vacuna contra la gripe aviar.")])).toEqual([]);
  });

  it("notices dengue anywhere in the health advice", () => {
    expect(mentionsOf([text("El dengue es endémico.")])).toEqual(["dengue"]);
  });
});
