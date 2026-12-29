"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale } from "next-intl";
import { DayPicker } from "react-day-picker";
import type { DayPickerLocale } from "react-day-picker";
import { ca } from "react-day-picker/locale/ca";
import { enGB } from "react-day-picker/locale/en-GB";
import { es } from "react-day-picker/locale/es";
import type { Locale } from "@/i18n/routing";

const LOCALES = { ca, es, en: enGB } satisfies Record<Locale, DayPickerLocale>;

const arrow =
  "grid size-11 cursor-pointer place-items-center hover:bg-sheet hover:text-ink aria-disabled:pointer-events-none aria-disabled:opacity-30";

// The calendar works with local dates and the rest of the app with plain days, so they never go through UTC.
const toLocal = (day: string) => {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date);
};
const toDay = (date: Date) =>
  [
    String(date.getFullYear()).padStart(4, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

type Props = {
  /** Days as YYYY-MM-DD. */
  value: string | null;
  today: string;
  onPick: (day: string) => void;
};

/** One month of days to leave on. The ones already gone cannot be chosen. */
export function Calendar({ value, today, onPick }: Props) {
  const locale = useLocale();
  const now = toLocal(today);
  const selected = value === null ? undefined : toLocal(value);
  return (
    <DayPicker
      mode="single"
      required
      selected={selected}
      onSelect={(date) => onPick(toDay(date))}
      defaultMonth={selected ?? now}
      startMonth={now}
      disabled={{ before: now }}
      today={now}
      locale={LOCALES[locale]}
      fixedWeeks
      classNames={{
        months: "relative",
        nav: "absolute top-0 right-0 flex",
        button_previous: arrow,
        button_next: arrow,
        month_caption: "flex h-11 items-center pl-3 text-xl font-bold",
        month_grid: "mt-2 border-collapse",
        weekday: "h-9 text-base font-semibold text-paper/75",
        day: "group size-11 p-0",
        day_button:
          "grid size-11 cursor-pointer place-items-center border-2 border-transparent text-lg font-semibold tabular-nums group-data-today:border-paper hover:bg-paper hover:text-ink disabled:pointer-events-none disabled:font-normal disabled:text-paper/45 group-data-selected:border-sheet group-data-selected:bg-sheet group-data-selected:font-extrabold group-data-selected:text-ink focus-visible:-outline-offset-4 group-data-selected:focus-visible:outline-ink",
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === "left" ? (
            <ChevronLeft aria-hidden strokeWidth={3} />
          ) : (
            <ChevronRight aria-hidden strokeWidth={3} />
          ),
      }}
    />
  );
}
