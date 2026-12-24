import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { byName, countries } from "@/lib/data";
import { LAYERS, levelOf, ROUTE_NAMES, ROUTES } from "@/lib/layers";

const REGIONS = ["africa", "americas", "asia", "europe", "oceania"] as const;

/** What the map says, for whoever cannot use a map. */
export function CountryTable() {
  const t = useTranslations();
  const locale = useLocale();
  return (
    <section id="paisos" className="px-5 py-14 sm:px-10 lg:py-20">
      <h2 className="font-display text-headline">{t("home.tableTitle")}</h2>
      <p className="mt-3 text-lead">{t("home.tableIntro")}</p>
      <div className="mt-8 flex flex-col gap-1.5">
        {REGIONS.map((region) => {
          const list = countries.filter((country) => country.region === region).toSorted(byName(locale));
          return (
            <details key={region} className="group bg-paper">
              <summary className="flex items-baseline justify-between px-5 py-3 font-display text-3xl group-open:bg-pop">
                {t(`regions.${region}`)}
                <span className="font-sans text-lg font-semibold">{list.length}</span>
              </summary>
              <div className="overflow-x-auto px-5 pb-5">
                <table className="w-full min-w-220 text-left">
                  <thead>
                    <tr>
                      <td />
                      {ROUTE_NAMES.map((route) => (
                        <th
                          key={route}
                          scope="colgroup"
                          colSpan={ROUTES[route].length}
                          className="pt-4 pr-4 font-semibold"
                        >
                          {t(`routes.${route}`)}
                        </th>
                      ))}
                    </tr>
                    <tr className="border-b-3 border-ink align-bottom">
                      <th scope="col" className="py-3 pr-4">
                        {t("home.country")}
                      </th>
                      {LAYERS.map((layer) => (
                        <th key={layer} scope="col" className="py-3 pr-4">
                          {t(`layers.${layer}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((country) => (
                      <tr key={country.iso} className="border-b border-ink/25">
                        <th scope="row" className="py-2 pr-4 text-lg font-bold">
                          <Link
                            href={{ pathname: "/pais/[slug]", params: { slug: country.slug[locale] } }}
                            prefetch={false}
                            className="underline decoration-2 underline-offset-4 hover:bg-pop"
                          >
                            {country.name[locale]}
                          </Link>
                        </th>
                        {LAYERS.map((layer) => {
                          const level = levelOf(country, layer);
                          return (
                            <td key={layer} className="py-2 pr-4">
                              <span className="flex items-center gap-2">
                                <span className="swatch" data-level={level} />
                                {t(`short.${layer}.${level}`)}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
}
