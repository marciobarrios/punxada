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
import { VaccineGroups } from "@/components/vaccine-groups";
import { YellowFeverSection } from "@/components/yellow-fever-section";
import { Link, permanentRedirect } from "@/i18n/navigation";
import { toLocale } from "@/i18n/routing";
import { countries, countryOf, findBySlug, meta, outlineOf } from "@/lib/data";
import { SOURCES } from "@/lib/links";
import { paletteOf } from "@/lib/palette";
import type { Country, CountrySummary } from "@/lib/types";
import { cn } from "@/lib/utils";
import { reviewCount } from "@/lib/vaccines";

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

type ViewProps = { summary: CountrySummary; country: Country; outline: string | null };

function CountryView({ summary, country, outline }: ViewProps) {
  const t = useTranslations();
  const locale = useLocale();
  const name = summary.name[locale];
  // Long names break at their longest word, so that word decides the size.
  const longest = Math.max(...name.split(/[\s-]+/).map((word) => word.length));
  const { malaria, yellowFever } = summary;
  const facts = [
    {
      href: "#malaria",
      title: t("country.malaria"),
      text: t(
        `country.malariaFact.${malaria.level === "medication" && malaria.everywhere ? "everywhere" : malaria.level}`,
      ),
    },
    {
      href: "#febre-groga",
      title: t("country.yellowFever"),
      text: yellowFever.entry === "all" ? t("country.entry.all") : t(`country.advice.${yellowFever.advice}`),
    },
    {
      href: "#vacunes",
      title: t("country.vaccines"),
      text: t("country.vaccinesFact", { count: reviewCount(summary) }),
    },
  ];
  return (
    <div data-palette={paletteOf(summary)}>
      <div className="relative overflow-x-clip px-5 pb-10 sm:px-10">
        {outline !== null && (
          <svg
            viewBox="0 0 600 600"
            aria-hidden
            className="absolute top-4 right-4 h-72 w-2/3 fill-risk lg:top-0 lg:right-10 lg:h-full lg:w-1/2"
            preserveAspectRatio="xMaxYMid meet"
          >
            <path d={outline} />
          </svg>
        )}
        <div className="relative flex min-h-96 flex-col justify-between gap-12 lg:min-h-128">
          <h1
            className={cn(
              "min-h-60 max-w-6xl font-display text-balance",
              longest <= 7 && name.length <= 9
                ? "text-poster"
                : longest <= 11
                  ? "text-title"
                  : "text-headline lg:text-8xl",
            )}
          >
            {name}
          </h1>
          <ul aria-label={t("country.facts")} className="grid gap-1.5 lg:grid-cols-3">
            {facts.map(({ href, title, text }) => (
              <li key={href}>
                <a href={href} className="flex h-full flex-col gap-2 bg-paper p-6 hover:bg-pop">
                  <span className="font-display text-3xl">{title}</span>
                  <span className="text-lg leading-snug font-semibold">{text}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative mt-6 flex flex-wrap gap-3">
          <Link href={{ pathname: "/llista", query: { p: summary.iso } }} className={button({ className: "on-ink" })}>
            {t("country.list")}
          </Link>
          <Link href={{ pathname: "/ruta", query: { p: summary.iso } }} className={button({ tone: "paper" })}>
            {t("country.route")}
          </Link>
        </p>
      </div>

      <Section id="vacunes" title={t("country.vaccines")} className="bg-paper">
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
        <Section title={t("country.diseases")} className="bg-page">
          <ul className="grid gap-1.5 md:grid-cols-2">
            {country.diseases.map(({ id, quote }) => (
              <li key={id} className="bg-paper p-6 text-lg">
                <h3 className="font-display text-3xl">{t(`diseases.${id}.name`)}</h3>
                <p>{t(`diseases.${id}.text`)}</p>
                <OfficialText title={t("country.quote")} lang="es">
                  <p>{quote}</p>
                </OfficialText>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Section title={t("country.ask")} className="bg-pop">
        <p className="max-w-prose text-lead">{t("country.askText")}</p>
      </Section>
      <Countdown />
      <CountrySources country={country} />
    </div>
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
    <Section title={t("country.sources")} className="bg-page">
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
