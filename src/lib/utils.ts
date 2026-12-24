import { clsx } from "clsx";
import type { ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/** The type scale is our own, so tailwind-merge has to know its names to tell sizes from colours. */
const twMerge = extendTailwindMerge({
  extend: { classGroups: { "font-size": [{ text: ["poster", "title", "headline", "lead"] }] } },
});

export const cn = (...inputs: Array<ClassValue>) => twMerge(clsx(inputs));
