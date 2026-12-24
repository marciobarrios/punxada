import { useTranslations } from "next-intl";
import { LEAFLETS, SOURCES } from "@/lib/links";
import type { Country, CountrySummary } from "@/lib/types";
import { OfficialText } from "./official-text";
import { Section } from "./section";
import { Stamp } from "./stamp";

export function YellowFeverSection({ country, summary }: { country: Country; summary: CountrySummary }) {
  const t = useTranslations("country");
  const sources = useTranslations("sources");
  const { yellowFever, otherRequirements } = country;
  const { entry, advice, ageMonths, transitHours } = summary.yellowFever;
  const asks = entry === "fromRisk" || entry === "all";
  const vaccine = entry === "all" || advice === "yes" || advice === "someAreas" || advice === "rarely";
  const list = useTranslations("list");
  const kind = entry === "all" ? "required" : advice === "yes" ? "recommended" : advice === "someAreas" ? advice : null;
  const stamp = kind && (
    <Stamp tone={kind === "recommended" ? "blue" : "red"} index={1} size="lg">
      {list(`yellowStamp.${kind}`)}
    </Stamp>
  );
  const dated = yellowFever?.year ? { year: String(yellowFever.year) } : null;
  return (
    <Section id="febre-groga" title={t("yellowFever")} stamp={stamp}>
      <div className="flex flex-col gap-4 text-lg">
        <p className="max-w-3xl text-2xl leading-snug font-bold">{t(`entry.${entry}`)}</p>
        <p className="max-w-3xl text-2xl leading-snug font-bold">{t(`advice.${advice}`)}</p>
        {asks && (ageMonths !== null || transitHours !== null) && (
          <p className="max-w-prose">
            {ageMonths !== null && t("age", { months: ageMonths })}{" "}
            {transitHours !== null && t("transit", { hours: transitHours })}
          </p>
        )}
        {vaccine && (
          <p className="max-w-prose">
            {t("tenDays")}{" "}
            <a href={LEAFLETS.yellowFever} className="font-bold underline underline-offset-4">
              {t("leaflet")}
            </a>
          </p>
        )}
        {yellowFever && (
          <div>
            {dated && <p>{yellowFever.before ? t("datedBefore", dated) : t("dated", dated)}</p>}
            <OfficialText title={t("quoteWho")} lang="en">
              <p>{yellowFever.quote}</p>
              <a href={SOURCES.list} className="mt-2 inline-block font-bold underline underline-offset-4">
                {sources("list.name")}
              </a>
            </OfficialText>
          </div>
        )}
        {otherRequirements && (
          <OfficialText title={t("otherRequirements")} lang="en">
            <p>{otherRequirements}</p>
          </OfficialText>
        )}
      </div>
    </Section>
  );
}
