import type { Metadata } from "next";
import { useFormatter, useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CentreCard } from "@/components/centre-card";
import { toLocale } from "@/i18n/routing";
import { centres, meta } from "@/lib/data";
import { SOURCES } from "@/lib/links";

type Props = PageProps<"/[locale]/centres">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: toLocale(locale), namespace: "centres" });
  return { title: t("title") };
}

export default async function CentresPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(toLocale(locale));
  return <CentresView />;
}

function CentresView() {
  const t = useTranslations("centres");
  const format = useFormatter();
  const checked = centres.filter((centre) => centre.checked);
  const provinces = Object.entries(Object.groupBy(checked, (centre) => centre.province));
  const others = Object.entries(
    Object.groupBy(
      centres.filter((centre) => !centre.checked),
      (centre) => centre.community,
    ),
  ).toSorted(([a], [b]) => a.localeCompare(b, "es"));
  return (
    <div data-palette="rabies">
      <div className="px-5 pb-10 sm:px-10">
        <h1 className="max-w-6xl font-display text-title">{t("title")}</h1>
        <p className="mt-6 max-w-prose text-lead font-semibold">{t("intro")}</p>
      </div>
      {provinces.map(([province, list]) => (
        <section key={province} className="px-5 pb-12 sm:px-10">
          <h2 className="font-display text-headline">{province}</h2>
          <div className="mt-5 grid gap-1.5 md:grid-cols-2 xl:grid-cols-3">
            {list?.map((centre) => (
              <CentreCard key={centre.id} centre={centre} />
            ))}
          </div>
        </section>
      ))}
      <section className="bg-pop px-5 py-14 sm:px-10 lg:py-20">
        <h2 className="max-w-5xl font-display text-headline text-balance">{t("unchecked")}</h2>
        <p className="mt-4 max-w-prose text-lg">
          {t("uncheckedIntro", { date: format.dateTime(new Date(meta.centres), { dateStyle: "long" }) })}{" "}
          <a href={SOURCES.centres} className="font-bold underline underline-offset-4">
            {t("ministryList")}
          </a>
        </p>
        <div className="mt-8 flex flex-col gap-1.5">
          {others.map(([community, list]) => (
            <details key={community} className="group">
              <summary className="flex items-baseline justify-between bg-paper px-5 py-3 font-display text-3xl group-open:bg-ink group-open:text-pop">
                {community}
                <span className="font-sans text-lg font-semibold">{t("count", { count: list?.length ?? 0 })}</span>
              </summary>
              <div className="mt-1.5 grid gap-1.5 md:grid-cols-2 xl:grid-cols-3">
                {list?.map((centre) => (
                  <CentreCard key={centre.id} centre={centre} />
                ))}
              </div>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
