import type { Metadata } from "next";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { button } from "@/components/button";
import { CountdownResult } from "@/components/countdown-result";
import { RoutePlanner } from "@/components/route-planner";
import { Section } from "@/components/section";
import { Link } from "@/i18n/navigation";
import { toLocale } from "@/i18n/routing";
import { isCountry, summaryOf } from "@/lib/data";
import { searchItems } from "@/lib/map-countries";
import { appointment, readTrip, today, tripQuery, yellowFeverChecks } from "@/lib/trip";
import type { Trip } from "@/lib/trip";
import type { CountrySummary } from "@/lib/types";
import { needsOf } from "@/lib/vaccines";

type Props = PageProps<"/[locale]/ruta">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: toLocale(locale), namespace: "route" });
  return { title: t("title") };
}

export default async function RoutePage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(toLocale(locale));
  return <RouteView trip={readTrip(await searchParams, isCountry)} />;
}

function RouteView({ trip }: { trip: Trip }) {
  const t = useTranslations("route");
  const locale = useLocale();
  const stops = trip.stops.map(summaryOf);
  return (
    <div data-palette="yellowFever">
      <div className="grid gap-x-16 gap-y-10 px-5 pb-14 sm:px-10 lg:grid-cols-2 lg:pb-20">
        <div>
          <h1 className="font-display text-title">{t("title")}</h1>
          <p className="mt-6 max-w-prose text-lead font-semibold">{t("intro")}</p>
          <p className="mt-3 max-w-prose text-lg">{t("share")}</p>
        </div>
        <RoutePlanner trip={trip} items={searchItems(locale)} />
      </div>
      {trip.date !== null && (
        <div className="on-ink bg-ink px-5 py-12 text-paper sm:px-10">
          <CountdownResult {...appointment(today(), trip.date)} />
        </div>
      )}
      {stops.length > 0 && <Answers trip={trip} stops={stops} />}
    </div>
  );
}

function Answers({ trip, stops }: { trip: Trip; stops: Array<CountrySummary> }) {
  const t = useTranslations();
  const locale = useLocale();
  const format = useFormatter();
  const name = (iso: string) => summaryOf(iso).name[locale];
  const malaria = stops.filter(
    ({ malaria: { level } }) => level === "medication" || level === "bites" || level === "unclear",
  );
  const missing = stops.filter((stop) => stop.vaccines.length === 0);
  return (
    <>
      <Section title={t("route.yellowTitle")} intro={t("route.yellowIntro")} className="bg-paper">
        <ol className="border-t-3 border-ink">
          {yellowFeverChecks(stops).map(({ iso, certificate, because, avoidable }, index) => {
            const { advice } = stops[index].yellowFever;
            const countries = format.list(because.map(name));
            return (
              <li key={iso} className="grid gap-x-8 border-b-3 border-ink py-5 text-lg md:grid-cols-2">
                <h3 className="font-display text-3xl">{name(iso)}</h3>
                <div className="flex flex-col gap-2">
                  <p
                    className={
                      certificate === "all" || certificate === "after"
                        ? "self-start bg-risk px-3 py-1.5 font-bold text-paper"
                        : "font-bold"
                    }
                  >
                    {t(`route.certificate.${certificate}`, { countries })}
                  </p>
                  {certificate === "after" && avoidable && <p>{t("route.avoid", { countries })}</p>}
                  <p>{t(`country.advice.${advice}`)}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </Section>
      <Section title={t("route.needs")} intro={t("route.needsIntro")} className="bg-pop">
        <h3 className="text-2xl font-extrabold">{t("route.malaria")}</h3>
        {malaria.length === 0 ? (
          <p className="mt-2 text-lg">{t("route.malariaNone")}</p>
        ) : (
          <ul className="mt-2 border-t-3 border-ink">
            {malaria.map(({ iso, malaria: { level, everywhere } }) => (
              <li key={iso} className="grid gap-x-8 border-b-3 border-ink py-4 text-lg md:grid-cols-2">
                <h4 className="font-display text-3xl">{name(iso)}</h4>
                <p>{t(`country.malariaFact.${level === "medication" && everywhere ? "everywhere" : level}`)}</p>
              </li>
            ))}
          </ul>
        )}
        <h3 className="mt-10 text-2xl font-extrabold">{t("country.vaccines")}</h3>
        <ul className="mt-2 border-t-3 border-ink">
          {needsOf(stops, trip.long).map(({ id, group, stops: where }) => (
            <li key={id} className="grid gap-x-8 border-b-3 border-ink py-4 text-lg md:grid-cols-2">
              <h4 className="font-display text-3xl">{t(`vaccines.${id}.name`)}</h4>
              <p>
                <strong>{t(`groups.${group}.title`)}</strong>
                <br />
                {format.list(where.map(name))}
              </p>
            </li>
          ))}
        </ul>
        {missing.map(({ iso }) => (
          <p key={iso} className="mt-4 max-w-prose text-lg">
            <strong>{name(iso)}.</strong> {t("country.noVaccines")}
          </p>
        ))}
        <Link href={{ pathname: "/llista", query: tripQuery(trip) }} className={button({ className: "on-ink mt-8" })}>
          {t("route.list")}
        </Link>
      </Section>
    </>
  );
}
