import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { button } from "@/components/button";
import { Countdown } from "@/components/countdown";
import { MalariaSection } from "@/components/malaria-section";
import { NoticesSection } from "@/components/notices-section";
import { OfficialText } from "@/components/official-text";
import { Section } from "@/components/section";
import { StampRows } from "@/components/stamp-rows";
import { VaccineGroups } from "@/components/vaccine-groups";
import { YellowFeverSection } from "@/components/yellow-fever-section";
import { Link, permanentRedirect } from "@/i18n/navigation";
import { toLocale } from "@/i18n/routing";
import { countries, countryOf, findBySlug, meta, outlineOf } from "@/lib/data";
import { SOURCES } from "@/lib/links";
import { rowsOf } from "@/lib/stamps";
import type { Country, CountrySummary } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = PageProps<"/[locale]/pais/[slug]">;

export const generateStaticParams = ({ params }: { params: { locale: string } }) =>
  countries.map((country) => ({ slug: country.slug[toLocale(params.locale)] }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const summary = findBySlug(slug, toLocale(locale));
  return summary ? { title: summary.name[toLocale(locale)] } : {};
}

export default async function CountryPage({ params }: Props) {
  const { slug, locale: requested } = await params;
  const locale = toLocale(requested);
  setRequestLocale(locale);
  const summary = findBySlug(decodeURIComponent(slug), locale);
  if (!summary) {
    notFound();
  }
  if (summary.slug[locale] !== slug) {
    permanentRedirect({ href: { pathname: "/pais/[slug]", params: { slug: summary.slug[locale] } }, locale });
  }
  const [country, outline] = await Promise.all([countryOf(summary.iso), outlineOf(summary.iso)]);
  return <CountryView summary={summary} country={country} outline={outline} />;
}

const ANCHORS: Partial<Record<string, string>> = { malaria: "#malaria", yellowFever: "#febre-groga" };

type ViewProps = { summary: CountrySummary; country: Country; outline: string | null };

function CountryView({ summary, country, outline }: ViewProps) {
  const t = useTranslations();
  const locale = useLocale();
  const name = summary.name[locale];
  // Long names break at their longest word, so that word decides the size.
  const longest = Math.max(...name.split(/[\s-]+/).map((word) => word.length));
  const rows = rowsOf([summary], true);
  return (
    <>
      <div className="leaf lg:grid lg:grid-cols-5">
        <div className="flex flex-col gap-8 px-5 py-8 sm:px-10 lg:col-span-3 lg:py-12">
          <h1
            className={cn(
              "type-display text-balance",
              longest <= 8 && name.length <= 12 ? "text-poster" : longest <= 11 ? "text-title" : "text-headline",
            )}
          >
            {name}
          </h1>
          {outline !== null && (
            <svg viewBox="-6 -6 612 612" aria-hidden className="mx-auto h-64 w-full grow lg:h-80">
              <pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="2.5" height="9" fill="var(--color-ink)" />
              </pattern>
              <path
                d={outline}
                fill="url(#hatch)"
                stroke="var(--color-ink)"
                strokeWidth="3"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          )}
          <p className="mt-auto flex flex-wrap gap-3">
            <Link href={{ pathname: "/llista", query: { p: summary.iso } }} className={button({ className: "on-ink" })}>
              {t("country.list")}
            </Link>
            <Link href={{ pathname: "/ruta", query: { p: summary.iso } }} className={button({ tone: "line" })}>
              {t("country.route")}
            </Link>
          </p>
        </div>
        <div className="fold px-5 pb-8 sm:px-10 lg:col-span-2 lg:py-12">
          {rows.length > 0 ? (
            <StampRows rows={rows} label={t("country.facts")} href={({ id }) => ANCHORS[id] ?? "#vacunes"} />
          ) : (
            <p className="text-lead">{t("country.noVaccines")}</p>
          )}
        </div>
      </div>

      <Section id="vacunes" title={t("country.vaccines")}>
        {country.vaccines ? (
          <p className="mb-10 max-w-prose text-lg">{t("country.gaps")}</p>
        ) : (
          <p className="mb-10 max-w-prose text-lead">{t("country.noVaccines")}</p>
        )}
        <VaccineGroups vaccines={country.vaccines ?? []} mentions={summary.mentions} />
      </Section>
      <MalariaSection country={country} summary={summary} />
      <YellowFeverSection country={country} summary={summary} />
      <NoticesSection maec={country.maec} />
      {country.diseases.length > 0 && (
        <Section title={t("country.diseases")}>
          <ul className="grid pt-0.5 pl-0.5 md:grid-cols-2">
            {country.diseases.map(({ id, quote }) => (
              <li key={id} className="-mt-0.5 -ml-0.5 border-2 border-ink p-5 text-lg">
                <h3 className="type-display text-3xl">{t(`diseases.${id}.name`)}</h3>
                <p>{t(`diseases.${id}.text`)}</p>
                <OfficialText title={t("country.quote")} lang="es">
                  <p>{quote}</p>
                </OfficialText>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Section title={t("country.ask")}>
        <p className="max-w-prose text-lead">{t("country.askText")}</p>
      </Section>
      <Countdown />
      <CountrySources country={country} />
    </>
  );
}

function CountrySources({ country }: { country: Country }) {
  const t = useTranslations();
  const format = useFormatter();
  const day = (date: string) => format.dateTime(new Date(date), { dateStyle: "long" });
  const sources = [
    country.vaccines && { href: SOURCES.sisaex, name: t("sources.sisaex.name"), date: meta.sanidad },
    (country.malaria ?? country.yellowFever) && {
      href: SOURCES.list,
      name: t("sources.list.name"),
      date: meta.sanidad,
    },
    country.maec && { href: country.maec.url, name: t("sources.maec.name"), date: meta.maec },
    country.who && {
      href: SOURCES.who,
      name: t("sources.who.name", { year: String(country.who.year) }),
      date: meta.who,
    },
    country.cdc && { href: country.cdc.url, name: t("sources.cdc.name"), date: meta.cdc },
  ].filter((source) => source !== null && source !== undefined);
  return (
    <Section title={t("country.sources")}>
      <ul className="flex flex-col gap-3 text-lg">
        {sources.map(({ href, name, date }) => (
          <li key={href}>
            <a href={href} className="font-bold underline underline-offset-4">
              {name}
            </a>
            <br />
            {t("country.sourcesDate", { date: day(date) })}
          </li>
        ))}
      </ul>
    </Section>
  );
}
