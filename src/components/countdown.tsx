"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { appointment, isDate, today } from "@/lib/trip";
import { button } from "./button";
import { CountdownResult } from "./countdown-result";
import { DateField } from "./date-field";

const SOURCE =
  "https://www.sanidad.gob.es/areas/sanidadExterior/laSaludTambienViaja/centrosVacunacionInternacional/sisaex-vac.htm";

/** The date stays in this component: it is not stored nor sent anywhere. */
export function Countdown() {
  const t = useTranslations("countdown");
  const [date, setDate] = useState("");
  return (
    <section className="on-ink grid gap-8 px-2 py-12 text-paper sm:px-10 lg:grid-cols-5 lg:gap-0 lg:py-16">
      <div className="lg:col-span-2 lg:pr-10">
        <h2 className="type-display text-headline text-sheet">{t("title")}</h2>
        <p className="mt-4 max-w-prose text-lead">{t("intro")}</p>
        <a href={SOURCE} className="mt-2 inline-block underline underline-offset-4">
          {t("source")}
        </a>
      </div>
      <div className="flex flex-col gap-6 lg:col-span-3 lg:pl-10">
        <DateField label={t("date")} value={date} onChange={setDate} />
        <div aria-live="polite" className="min-h-36">
          {isDate(date) ? (
            <CountdownResult {...appointment(today(), date)} />
          ) : (
            <p className="max-w-prose text-lead">{t("empty")}</p>
          )}
        </div>
        <Link href="/centres" className={button({ tone: "sheet", className: "self-start" })}>
          {t("centres")}
        </Link>
      </div>
    </section>
  );
}
