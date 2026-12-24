import { useFormatter, useLocale, useTranslations } from "next-intl";
import type { Centre } from "@/lib/types";
import { button } from "./button";

/** The first number in "987 296 380 ext. 12", ready to call. */
const dial = (phone: string) => /\d[\d\s]{7,}\d/.exec(phone)?.[0].replaceAll(/\s/g, "").slice(0, 9);

export function CentreCard({ centre }: { centre: Centre }) {
  const t = useTranslations("centres");
  const locale = useLocale();
  const format = useFormatter();
  const { name, unit, address, city, phones, hours, fee, notes, email, bookingUrl, website, checked } = centre;
  // The Ministry only publishes its list in Spanish.
  const lang = checked ? undefined : "es";
  return (
    <article className="flex min-w-0 flex-col -mt-0.5 -ml-0.5 gap-3 border-2 border-ink p-5">
      <header lang={lang}>
        <h3 className="type-display text-3xl">{name}</h3>
        {unit && <p className="font-semibold">{unit}</p>}
      </header>
      <address className="not-italic" lang={lang}>
        {[address, city].filter(Boolean).join(", ")}
      </address>
      {phones.length > 0 && (
        <ul className="flex flex-col text-xl font-bold">
          {phones.map((phone) => (
            <li key={phone}>
              <span className="sr-only">{t("phone")} </span>
              {dial(phone) ? (
                <a
                  href={`tel:+34${dial(phone)}`}
                  className="underline decoration-2 underline-offset-4 hover:decoration-4"
                >
                  {phone}
                </a>
              ) : (
                phone
              )}
            </li>
          ))}
        </ul>
      )}
      {email && (
        <a href={`mailto:${email}`} className="wrap-anywhere underline underline-offset-4">
          {email}
        </a>
      )}
      {hours && <p lang={lang}>{hours[locale]}</p>}
      {fee && <p>{fee[locale].replaceAll(" €", "\u00A0€")}</p>}
      {notes && <p lang={lang}>{notes[locale]}</p>}
      {centre.yellowFever === false && (
        <p className="self-start bg-ink px-2 py-1 font-bold text-sheet">{t("noYellowFever")}</p>
      )}
      {(bookingUrl ?? website) && (
        <p className="mt-auto flex flex-wrap items-center gap-4 pt-2">
          {bookingUrl && (
            <a href={bookingUrl} className={button()}>
              {t("book")}
              <span className="sr-only">: {name}</span>
            </a>
          )}
          {website && (
            <a href={website} className="font-bold underline underline-offset-4">
              {t("website")}
              <span className="sr-only">: {name}</span>
            </a>
          )}
        </p>
      )}
      {checked && (
        <p className="border-t-2 border-ink pt-3 text-sm">
          {t("checked", { date: format.dateTime(new Date(checked.on), { dateStyle: "long" }) })}.{" "}
          {checked.status !== "confirmed" && t(checked.status)}
        </p>
      )}
    </article>
  );
}
