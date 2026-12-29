"use client";

import { Popover } from "@base-ui/react/popover";
import { CalendarDays } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useId, useRef, useState } from "react";
import { isDate, today } from "@/lib/trip";
import { Calendar } from "./calendar";

/** The value is a day as YYYY-MM-DD, or empty. */
type Props = { label: string; value: string; onChange: (value: string) => void };

export function DateField({ label, value, onChange }: Props) {
  const t = useTranslations("dateField");
  const format = useFormatter();
  const id = useId();
  const popup = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const date = isDate(value) ? value : null;
  const change = (next: string) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <div className="flex w-full max-w-88 flex-col gap-2">
      <span id={`${id}-label`} className="text-lg font-bold">
        {label}
      </span>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger
          id={id}
          aria-labelledby={`${id}-label ${id}-value`}
          className="flex h-18 w-full cursor-pointer items-center justify-between gap-3 border-3 border-ink bg-paper px-5 text-left text-xl font-semibold text-ink"
        >
          <span id={`${id}-value`} className={date === null ? "text-ink/70" : undefined}>
            {date === null ? t("empty") : format.dateTime(new Date(`${date}T12:00:00Z`), { dateStyle: "long" })}
          </span>
          <CalendarDays aria-hidden className="size-7 shrink-0" />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner align="start" sideOffset={6} collisionPadding={12} className="z-50">
            <Popover.Popup
              ref={popup}
              aria-labelledby={`${id}-label`}
              // Straight to the chosen day, or to today, so the arrow keys work at once.
              initialFocus={() => popup.current?.querySelector<HTMLElement>('[role="grid"] [tabindex="0"]') ?? true}
              className="on-ink bg-ink p-3 text-paper sm:p-5.5 outline-none"
            >
              <Calendar value={date} today={today()} onPick={change} />
              {date !== null && (
                <button
                  type="button"
                  onClick={() => change("")}
                  className="mt-2 min-h-11 w-full cursor-pointer text-lg font-bold underline underline-offset-4 hover:text-sheet"
                >
                  {t("clear")}
                </button>
              )}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
