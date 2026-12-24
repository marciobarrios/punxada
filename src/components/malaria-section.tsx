import { useTranslations } from "next-intl";
import { SOURCES } from "@/lib/links";
import type { Country, CountrySummary } from "@/lib/types";
import { OfficialText } from "./official-text";
import { Section } from "./section";
import { Stamp } from "./stamp";

export function MalariaSection({ country, summary }: { country: Country; summary: CountrySummary }) {
  const t = useTranslations("country");
  const { malaria, who, cdc } = country;
  const { level, everywhere } = summary.malaria;
  const risky = level === "medication" || level === "bites";
  const list = useTranslations("list");
  const sources = useTranslations("sources");
  const stamp = (risky || level === "unclear") && (
    <Stamp tone="red" index={0} size="lg">
      {list(`malariaStamp.${level}`)}
    </Stamp>
  );
  const dated = malaria?.year ? { year: String(malaria.year) } : null;
  return (
    <Section id="malaria" title={t("malaria")} stamp={stamp}>
      <div className="flex flex-col gap-4 text-lg">
        <p className="max-w-3xl text-2xl leading-snug font-bold">
          {t(`malariaFact.${level === "medication" && everywhere ? "everywhere" : level}`)}
        </p>
        {malaria?.types.map((type) => (
          <p key={type} className="max-w-prose">
            {t(`types.${type}`)}
          </p>
        ))}
        {level === "medication" && <p className="max-w-prose font-bold">{t("prescription")}</p>}
        {malaria?.quote && (
          <div>
            {dated && <p>{malaria.before ? t("datedBefore", dated) : t("dated", dated)}</p>}
            <OfficialText title={t("quoteWho")} lang="en">
              <p>{malaria.quote}</p>
              <a href={SOURCES.list} className="mt-2 inline-block font-bold underline underline-offset-4">
                {sources("list.name")}
              </a>
            </OfficialText>
          </div>
        )}
      </div>

      {(who !== null || cdc !== null) && (
        <div className="mt-10 border-2 border-ink p-6">
          <h3 className="text-2xl font-extrabold">{t("contrast")}</h3>
          <p className="text-lg">{t("contrastIntro")}</p>
          {summary.malariaDisputed && who && (
            <p className="mt-4 bg-ink p-4 text-lg font-bold text-sheet">
              {t(risky ? "disputedRisk" : "disputedFree", { year: String(who.year) })}{" "}
              {risky && malaria?.quote?.includes("knowlesi") && t("knowlesi")}
            </p>
          )}
          <dl className="mt-6 grid gap-8 text-lg md:grid-cols-2">
            {who && (
              <div>
                <dt className="font-bold">
                  <a href={SOURCES.who} className="underline underline-offset-4">
                    {t("who.label", { year: String(who.year) })}
                  </a>
                </dt>
                <dd>{t(`who.${who.status}`)}</dd>
              </div>
            )}
            {cdc && (
              <div>
                <dt className="font-bold">
                  <a href={cdc.url} className="underline underline-offset-4">
                    {t("cdc.label")}
                  </a>
                </dt>
                <dd>
                  {t(cdc.medication ? "cdc.medication" : "cdc.noMedication")}
                  {cdc.areas.length > 0 && (
                    <OfficialText title={t("cdc.areas")} lang="en">
                      <ul className="flex flex-col gap-2">
                        {cdc.areas.map((area) => (
                          <li key={area}>{area}</li>
                        ))}
                      </ul>
                    </OfficialText>
                  )}
                </dd>
              </div>
            )}
          </dl>
        </div>
      )}
    </Section>
  );
}
