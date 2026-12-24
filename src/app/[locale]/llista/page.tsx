import type { Metadata } from "next";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { button } from "@/components/button";
import { PrintButton } from "@/components/print-button";
import { Stamp } from "@/components/stamp";
import { Link } from "@/i18n/navigation";
import { toLocale } from "@/i18n/routing";
import { isCountry, meta, summaryOf } from "@/lib/data";
import { rowsOf, stampKey, textKey, titleKey, toneOf } from "@/lib/stamps";
import { readTrip, tripQuery } from "@/lib/trip";
import type { Trip } from "@/lib/trip";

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
  return trip.stops.length === 0 ? <Empty /> : <Booklet trip={trip} />;
}

function Empty() {
  const t = useTranslations("list");
  return (
    <section className="leaf px-5 py-8 pb-20 sm:px-10 lg:py-12">
      <h1 className="max-w-5xl type-display text-title">{t("title")}</h1>
      <p className="mt-6 text-lead">{t("empty")}</p>
      <Link href="/ruta" className={button({ className: "on-ink mt-6" })}>
        {t("emptyGo")}
      </Link>
    </section>
  );
}

function Booklet({ trip }: { trip: Trip }) {
  const t = useTranslations();
  const locale = useLocale();
  const format = useFormatter();
  const rows = rowsOf(trip.stops.map(summaryOf), trip.long);
  const long = (date: string) => format.dateTime(new Date(`${date}T12:00:00Z`), { dateStyle: "long" });
  const names = trip.stops.map((iso) => summaryOf(iso).name[locale]);
  const missing = trip.stops.filter((iso) => summaryOf(iso).vaccines.length === 0);
  const cell = "border-3 border-ink p-4 text-left align-top print:border-2 print:px-3 print:py-1.5";
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-4 px-2 text-paper sm:px-0 print:hidden">
        <p className="grow text-lead">{t("list.intro")}</p>
        <PrintButton>{t("list.print")}</PrintButton>
        <Link href={{ pathname: "/ruta", query: tripQuery(trip) }} className={button({ tone: "sheet" })}>
          {t("list.edit")}
        </Link>
      </div>
      <article className="leaf p-5 sm:p-10 print:rounded-none print:text-sm print:bg-paper print:p-0">
        <h1 className="text-4xl leading-none font-extrabold tracking-tight sm:text-6xl print:text-4xl">
          {t("list.title")}
        </h1>
        <dl className="mt-8 grid border-3 print:mt-4 border-ink sm:grid-cols-4 print:grid-cols-4">
          <div className="border-ink p-4 print:p-2 max-sm:border-b-3 sm:col-span-2 sm:border-r-3 print:col-span-2">
            <dt>{t("list.trip")}</dt>
            <dd className="text-2xl font-bold print:text-base">{format.list(names, { type: "unit" })}</dd>
          </div>
          <div className="border-ink p-4 print:p-2 max-sm:border-b-3 sm:border-r-3">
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
              <tr
                key={`${row.id}-${row.stamp}-${row.where.join()}`}
                className="break-inside-avoid max-sm:mb-3 max-sm:grid max-sm:grid-cols-3"
              >
                <th scope="row" className={`${cell} font-medium max-sm:col-span-3 max-sm:border-b-0`}>
                  <span className="block text-2xl leading-tight font-bold print:text-lg">{t(titleKey(row))}</span>
                  {t(textKey(row))}
                  {row.stamp !== "everyone" && trip.stops.length > 1 && (
                    <span className="block font-bold">
                      {format.list(row.where.map((iso) => summaryOf(iso).name[locale]))}
                    </span>
                  )}
                </th>
                <td className={`${cell} align-middle max-sm:col-span-2 max-sm:border-r-0`}>
                  <Stamp tone={toneOf(row)} index={index}>
                    {t(stampKey(row))}
                  </Stamp>
                </td>
                <td className={cell}>
                  <span aria-hidden className="block size-9 border-3 border-ink print:size-6 print:border-2" />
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
          <section className="min-h-48 break-inside-avoid print:min-h-32 border-3 border-ink p-4">
            <h2 className="text-2xl font-bold">{t("list.notes")}</h2>
          </section>
        </div>
        <p className="mt-6">{t("list.footer", { date: long(meta.sanidad) })}</p>
      </article>
    </>
  );
}
