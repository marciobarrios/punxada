import { cva } from "class-variance-authority";

/** The boxes of the form that do something. sheet is for the blue of the desk, line for the yellow of the booklet. */
export const button = cva(
  "inline-flex min-h-12 items-center justify-center gap-2 px-5 py-3 text-lg leading-tight font-bold transition-transform active:translate-y-0.5",
  {
    variants: {
      tone: {
        ink: "bg-ink text-sheet hover:text-paper",
        sheet: "on-ink bg-sheet text-ink hover:bg-paper",
        line: "border-3 border-ink text-ink hover:bg-ink hover:text-sheet",
      },
    },
    defaultVariants: { tone: "ink" },
  },
);
