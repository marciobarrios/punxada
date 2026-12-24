import { useFormatter, useTranslations } from "next-intl";
import type { Appointment } from "@/lib/trip";

export function CountdownResult({ state, days, from, to }: Appointment) {
  const t = useTranslations("countdown");
  const format = useFormatter();
  const day = (date: string) => format.dateTime(new Date(`${date}T12:00:00Z`), { day: "numeric", month: "long" });
  return (
    <>
      <p className="font-display text-headline">{t(state)}</p>
      <p className="mt-3 max-w-prose text-lead">
        {state === "past" ? t("pastText") : t(`${state}Text`, { days, from: day(from), to: day(to) })}
      </p>
    </>
  );
}
