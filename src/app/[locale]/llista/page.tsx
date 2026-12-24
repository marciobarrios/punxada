import type { Metadata } from "next";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { button } from "@/components/button";
import { PrintButton } from "@/components/print-button";
import { Stamp, StampInk } from "@/components/stamp";
import type { Tone } from "@/components/stamp";
import { Link } from "@/i18n/navigation";
import { toLocale } from "@/i18n/routing";
import { isCountry, meta, summaryOf } from "@/lib/data";
import { readTrip, tripQuery, yellowFeverChecks } from "@/lib/trip";
import type { Trip } from "@/lib/trip";
import { needsOf } from "@/lib/vaccines";
import type { Group } from "@/lib/vaccines";

type Props = PageProps<"/[locale]/llista">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: toLocale(locale), namespace: "list" });
  return { title: t("title") };
}

export default async function ListPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(toLocale(locale));
  const trip = readTrip(await searchParams, isCountry);
  return <div data-palette="booklet">{trip.stops.length === 0 ? <Empty /> : <Booklet trip={trip} />}</div>;
}

function Empty() {
  const t = useTranslations("list");
  return (
    <section className="on-ink px-5 pt-6 pb-20 text-paper sm:px-10">
      <h1 className="max-w-5xl font-display text-title">{t("title")}</h1>
      <p className="mt-6 text-lead">{t("empty")}</p>
      <Link href="/ruta" className={button({ tone: "pop", className: "mt-6" })}>
        {t("emptyGo")}
      </Link>
    </section>
  );
}

const TONES: Record<Group, Tone> = {
  everyone: "blue",
  recommended: "blue",
  depends: "red",
  longTrips: "violet",
  special: "red",
  mentioned: "violet",
};

type Row = { key: string; title: string; text: string; where: Array<string>; stamp: string; tone: Tone };

/** One row for each thing to ask about, the most pressing first. */
function useRows(trip: Trip): Array<Row> {
  const t = useTranslations();
  const stops = trip.stops.map(summaryOf);
  const rows: Array<Row> = [];
  for (const level of ["medication", "bites", "unclear"] as const) {
    const where = stops.filter((stop) => stop.malaria.level === level).map((stop) => stop.iso);
    if (where.length > 0) {
      rows.push({
        key: `malaria-${level}`,
        title: t("list.malaria"),
        text: t(`country.malariaFact.${level}`),
        where,
        stamp: t(`list.malariaStamp.${level}`),
        tone: "red",
      });
    }
  }
  const checks = yellowFeverChecks(stops);
  const asked = checks
    .filter(({ certificate }) => certificate === "all" || certificate === "after")
    .map(({ iso }) => iso);
  if (asked.length > 0) {
    rows.push({
      key: "certificate",
      title: t("vaccines.yellowFever.name"),
      text: t("country.tenDays"),
      where: asked,
      stamp: t("list.yellowStamp.required"),
      tone: "red",
    });
  }
  for (const [advice, stamp] of [
    ["yes", "recommended"],
    ["someAreas", "someAreas"],
  ] as const) {
    const where = stops.filter((stop) => stop.yellowFever.advice === advice).map((stop) => stop.iso);
    if (where.length > 0) {
      rows.push({
        key: `yellow-${advice}`,
        title: t("vaccines.yellowFever.name"),
        text: t(`country.advice.${advice}`),
        where,
        stamp: t(`list.yellowStamp.${stamp}`),
        tone: advice === "yes" ? "blue" : "red",
      });
    }
  }
  for (const { id, group, stops: where } of needsOf(stops, trip.long)) {
    rows.push({
      key: id,
      title: t(`vaccines.${id}.name`),
      text: t(`vaccines.${id}.text`),
      where: group === "everyone" ? [] : where,
      stamp: t(`groups.${group}.stamp`),
      tone: TONES[group],
    });
  }
  return rows;
}

function Booklet({ trip }: { trip: Trip }) {
  const t = useTranslations();
  const locale = useLocale();
  const format = useFormatter();
  const rows = useRows(trip);
  const long = (date: string) => format.dateTime(new Date(`${date}T12:00:00Z`), { dateStyle: "long" });
  const names = trip.stops.map((iso) => summaryOf(iso).name[locale]);
  const missing = trip.stops.filter((iso) => summaryOf(iso).vaccines.length === 0);
  const cell = "border-3 border-booklet-ink p-4 text-left align-top print:border-2 print:px-3 print:py-1.5";
  return (
    <div className="px-3 pb-16 sm:px-10 print:p-0">
      <StampInk />
      <div className="mx-auto mb-6 flex max-w-6xl flex-wrap items-center gap-4 px-2 text-paper sm:px-0 print:hidden">
        <p className="grow text-lead">{t("list.intro")}</p>
        <PrintButton>{t("list.print")}</PrintButton>
        <Link href={{ pathname: "/ruta", query: tripQuery(trip) }} className={button({ tone: "paper" })}>
          {t("list.edit")}
        </Link>
      </div>
      <article className="mx-auto max-w-6xl rounded-l-lg rounded-r-3xl bg-booklet p-5 text-booklet-ink sm:p-10 print:rounded-none print:text-sm print:bg-paper print:p-0">
        <h1 className="text-4xl leading-none font-extrabold tracking-tight sm:text-6xl print:text-4xl">
          {t("list.title")}
        </h1>
        <dl className="mt-8 grid border-3 print:mt-4 border-booklet-ink sm:grid-cols-4 print:grid-cols-4">
          <div className="border-booklet-ink p-4 print:p-2 max-sm:border-b-3 sm:col-span-2 sm:border-r-3 print:col-span-2">
            <dt>{t("list.trip")}</dt>
            <dd className="text-2xl font-bold print:text-base">{format.list(names, { type: "unit" })}</dd>
          </div>
          <div className="border-booklet-ink p-4 print:p-2 max-sm:border-b-3 sm:border-r-3">
            <dt>{t("list.departure")}</dt>
            <dd className="text-2xl font-bold print:text-base">
              {trip.date === null ? t("list.noDate") : long(trip.date)}
            </dd>
          </div>
          <div className="p-4 print:p-2">
            <dt>{t("list.length")}</dt>
            <dd className="text-2xl font-bold print:text-base">{t(trip.long ? "list.long" : "list.short")}</dd>
          </div>
        </dl>

        <table className="mt-6 w-full border-collapse max-sm:block print:mt-3">
          <thead className="max-sm:sr-only">
            <tr>
              <th scope="col" className={cell}>
                {t("list.vaccine")}
              </th>
              <th scope="col" className={cell}>
                {t("list.stamp")}
              </th>
              <th scope="col" className={cell}>
                {t("list.have")}
              </th>
            </tr>
          </thead>
          <tbody className="max-sm:block">
            {rows.map((row, index) => (
              <tr key={row.key} className="break-inside-avoid max-sm:mb-3 max-sm:grid max-sm:grid-cols-3">
                <th scope="row" className={`${cell} font-medium max-sm:col-span-3 max-sm:border-b-0`}>
                  <span className="block text-2xl leading-tight font-bold print:text-lg">{row.title}</span>
                  {row.text}
                  {row.where.length > 0 && trip.stops.length > 1 && (
                    <span className="block font-bold">
                      {format.list(row.where.map((iso) => summaryOf(iso).name[locale]))}
                    </span>
                  )}
                </th>
                <td className={`${cell} align-middle max-sm:col-span-2 max-sm:border-r-0`}>
                  <Stamp tone={row.tone} index={index}>
                    {row.stamp}
                  </Stamp>
                </td>
                <td className={cell}>
                  <span aria-hidden className="block size-9 border-3 border-booklet-ink print:size-6 print:border-2" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {missing.map((iso) => (
          <p key={iso} className="mt-4 text-lg">
            <strong>{summaryOf(iso).name[locale]}.</strong> {t("country.noVaccines")}
          </p>
        ))}

        <div className="mt-8 grid gap-6 sm:grid-cols-2 print:mt-4 print:grid-cols-2">
          <section className="break-inside-avoid">
            <h2 className="text-2xl font-bold">{t("list.askTitle")}</h2>
            <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-lg print:text-sm">
              {(["ask1", "ask2", "ask3", "ask4"] as const).map((key) => (
                <li key={key}>{t(`list.${key}`)}</li>
              ))}
            </ul>
          </section>
          <section className="min-h-48 break-inside-avoid print:min-h-32 border-3 border-booklet-ink p-4">
            <h2 className="text-2xl font-bold">{t("list.notes")}</h2>
          </section>
        </div>
        <p className="mt-6">{t("list.footer", { date: long(meta.sanidad) })}</p>
      </article>
    </div>
  );
}
