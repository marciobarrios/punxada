import { useLocale, useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { button } from "@/components/button";
import { CentreCard } from "@/components/centre-card";
import { Countdown } from "@/components/countdown";
import { CountryTable } from "@/components/country-table";
import { Explorer } from "@/components/explorer";
import { Link } from "@/i18n/navigation";
import { toLocale } from "@/i18n/routing";
import { centres } from "@/lib/data";
import { mapCountries } from "@/lib/map-countries";

export default function Home({ params }: PageProps<"/[locale]">) {
  const { locale } = use(params);
  setRequestLocale(toLocale(locale));
  return <HomePage />;
}

function HomePage() {
  const t = useTranslations("home");
  const locale = useLocale();
  const barcelona = centres.filter((centre) => centre.checked && centre.city.endsWith(" Barcelona"));
  return (
    <>
      <Explorer countries={mapCountries(locale)} />
      <Countdown />
      <CountryTable />
      <section className="bg-risk px-5 py-14 sm:px-10 lg:py-20">
        <h2 className="font-display text-headline text-paper">{t("centresTitle")}</h2>
        <p className="mt-3 max-w-prose text-lead text-paper">{t("centresIntro")}</p>
        <div className="mt-8 grid gap-1.5 md:grid-cols-2 xl:grid-cols-4">
          {barcelona.map((centre) => (
            <CentreCard key={centre.id} centre={centre} />
          ))}
        </div>
        <Link href="/centres" className={button({ className: "on-ink mt-6" })}>
          {t("centresAll", { count: centres.length })}
        </Link>
      </section>
      <section className="bg-pop px-5 py-14 sm:px-10 lg:py-20">
        <h2 className="font-display text-headline">{t("routeTitle")}</h2>
        <p className="mt-3 max-w-prose text-lead">{t("routeIntro")}</p>
        <Link href="/ruta" className={button({ className: "on-ink mt-6" })}>
          {t("routeGo")}
        </Link>
      </section>
    </>
  );
}
