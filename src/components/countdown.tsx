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
    <section className="on-ink grid gap-8 bg-ink px-5 py-14 text-paper sm:px-10 lg:grid-cols-2 lg:gap-16 lg:py-20">
      <div>
        <h2 className="font-display text-headline text-pop">{t("title")}</h2>
        <p className="mt-4 max-w-prose text-lead">{t("intro")}</p>
        <a href={SOURCE} className="mt-2 inline-block underline underline-offset-4">
          {t("source")}
        </a>
      </div>
      <div className="flex flex-col gap-6">
        <DateField label={t("date")} value={date} onChange={setDate} />
        <div aria-live="polite" className="min-h-36">
          {isDate(date) ? (
            <CountdownResult {...appointment(today(), date)} />
          ) : (
            <p className="max-w-prose text-lead">{t("empty")}</p>
          )}
        </div>
        <Link href="/centres" className={button({ tone: "pop", className: "self-start" })}>
          {t("centres")}
        </Link>
      </div>
    </section>
  );
}
