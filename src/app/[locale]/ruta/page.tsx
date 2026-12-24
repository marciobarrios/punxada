import type { Metadata } from "next";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { button } from "@/components/button";
import { CountdownResult } from "@/components/countdown-result";
import { RoutePlanner } from "@/components/route-planner";
import { Section } from "@/components/section";
import { StampRows } from "@/components/stamp-rows";
import { Link } from "@/i18n/navigation";
import { toLocale } from "@/i18n/routing";
import { isCountry, summaryOf } from "@/lib/data";
import { searchItems } from "@/lib/map-countries";
import { rowsOf, textKey } from "@/lib/stamps";
import { appointment, readTrip, today, tripQuery, yellowFeverChecks } from "@/lib/trip";
import type { Trip } from "@/lib/trip";
import type { CountrySummary } from "@/lib/types";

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
    <>
      <div className="leaf lg:grid lg:grid-cols-5">
        <div className="px-5 py-8 sm:px-10 lg:col-span-2 lg:py-12">
          <h1 className="type-display text-title">{t("title")}</h1>
          <p className="mt-6 max-w-prose text-lead font-semibold">{t("intro")}</p>
          <p className="mt-3 max-w-prose text-lg">{t("share")}</p>
        </div>
        <div className="fold min-w-0 px-5 pb-8 sm:px-10 lg:col-span-3 lg:py-12">
          <RoutePlanner trip={trip} items={searchItems(locale)} />
        </div>
      </div>
      {trip.date !== null && (
        <div className="px-2 py-10 text-paper sm:px-10">
          <CountdownResult {...appointment(today(), trip.date)} />
        </div>
      )}
      {stops.length > 0 && <Answers trip={trip} stops={stops} />}
    </>
  );
}

function Answers({ trip, stops }: { trip: Trip; stops: Array<CountrySummary> }) {
  const t = useTranslations();
  const locale = useLocale();
  const format = useFormatter();
  const name = (iso: string) => summaryOf(iso).name[locale];
  // Yellow fever has its own pages, because the order of the trip changes it.
  const rows = rowsOf(stops, trip.long).filter(({ id }) => id !== "yellowFever");
  const missing = stops.filter((stop) => stop.vaccines.length === 0);
  return (
    <>
      <Section title={t("route.yellowTitle")} intro={t("route.yellowIntro")}>
        <ol className="border-t-2 border-ink">
          {yellowFeverChecks(stops).map(({ iso, certificate, because, avoidable }, index) => {
            const { advice } = stops[index].yellowFever;
            const countries = format.list(because.map(name));
            return (
              <li key={iso} className="grid gap-x-8 border-b-2 border-ink py-5 text-lg md:grid-cols-2">
                <h3 className="type-display text-3xl">{name(iso)}</h3>
                <div className="flex flex-col gap-2">
                  <p
                    className={
                      certificate === "all" || certificate === "after"
                        ? "self-start bg-stamp-red px-3 py-1.5 font-bold text-paper"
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
      <Section title={t("route.needs")} intro={t("route.needsIntro")}>
        <StampRows rows={rows} label={t("route.needs")}>
          {(row) => (
            <>
              <p>{t(textKey(row))}</p>
              <p className="font-bold">{format.list(row.where.map(name))}</p>
            </>
          )}
        </StampRows>
        {rows[0]?.id !== "malaria" && <p className="mt-4 text-lg">{t("route.malariaNone")}</p>}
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
