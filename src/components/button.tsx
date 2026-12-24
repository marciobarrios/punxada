import { cva } from "class-variance-authority";

/** Solid blocks with no corners to round, like everything else on the poster. */
export const button = cva(
  "inline-flex min-h-12 items-center justify-center gap-2 px-5 py-3 text-lg leading-tight font-bold transition-transform active:translate-y-0.5",
  {
    variants: {
      tone: {
        ink: "bg-ink text-pop hover:text-paper",
        pop: "bg-pop text-ink hover:bg-paper",
        paper: "bg-paper text-ink hover:bg-pop",
      },
    },
    defaultVariants: { tone: "ink" },
  },
);
