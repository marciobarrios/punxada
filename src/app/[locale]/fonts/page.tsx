import type { Metadata } from "next";
import { useFormatter, useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Section } from "@/components/section";
import { toLocale } from "@/i18n/routing";
import { meta } from "@/lib/data";
import { SOURCES } from "@/lib/links";

type Props = PageProps<"/[locale]/fonts">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: toLocale(locale), namespace: "sources" });
  return { title: t("title") };
}

export default async function SourcesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(toLocale(locale));
  return <SourcesView />;
}

const LIST = [
  ["maec", meta.maec],
  ["sisaex", meta.sanidad],
  ["list", meta.sanidad],
  ["centres", meta.centres],
  ["who", meta.who],
  ["cdc", meta.cdc],
] as const;

function SourcesView() {
  const t = useTranslations("sources");
  const format = useFormatter();
  return (
    <div data-palette="dengue">
      <div className="px-5 pb-14 sm:px-10">
        <h1 className="max-w-6xl font-display text-title">{t("title")}</h1>
        <p className="mt-6 max-w-prose text-lead font-semibold">{t("intro")}</p>
      </div>
      <Section title={t("used")} intro={t("translated")} className="bg-paper">
        <ul className="border-t-3 border-ink">
          {LIST.map(([key, date]) => (
            <li key={key} className="border-b-3 border-ink py-5 text-lg">
              <h3 className="text-2xl leading-tight font-extrabold">
                {t(`${key}.name`, { year: String(meta.whoYear) })}
              </h3>
              <p className="mt-2 max-w-prose">{t(`${key}.text`)}</p>
              <p className="mt-2">
                {t("consulted", { date: format.dateTime(new Date(date), { dateStyle: "long" }) })}.{" "}
                <a href={SOURCES[key]} className="font-bold underline underline-offset-4">
                  {t("open")}
                </a>
              </p>
            </li>
          ))}
        </ul>
      </Section>
      <Section title={t("limits")} className="bg-pop">
        <ul className="flex max-w-prose flex-col gap-5 text-lead">
          {(["limit1", "limit2", "limit3"] as const).map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
