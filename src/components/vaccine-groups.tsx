import { useTranslations } from "next-intl";
import { LEAFLETS } from "@/lib/links";
import type { Mention, Vaccine } from "@/lib/types";
import { GROUPS, groupOf } from "@/lib/vaccines";
import { OfficialText } from "./official-text";

export function VaccineGroups({ vaccines, mentions }: { vaccines: Array<Vaccine>; mentions: Array<Mention> }) {
  const t = useTranslations();
  const mentioned = mentions.filter((id) => id !== "dengue");
  return (
    <div className="flex flex-col gap-12">
      {GROUPS.map((group) => {
        const list = vaccines.filter((vaccine) => groupOf(vaccine) === group);
        if (list.length === 0) {
          return null;
        }
        return (
          <section key={group}>
            <h3 className="text-2xl font-extrabold">{t(`groups.${group}.title`)}</h3>
            <p className="max-w-prose text-lg">{t(`groups.${group}.text`)}</p>
            <ul className="mt-4 border-t-2 border-ink">
              {list.map(({ id, quote }) => (
                <li key={id} className="grid gap-x-8 border-b-2 border-ink py-4 md:grid-cols-2">
                  <h4 className="type-display text-3xl">{t(`vaccines.${id}.name`)}</h4>
                  <div className="text-lg">
                    <p>{t(`vaccines.${id}.text`)}</p>
                    <OfficialText title={t("country.quote")} lang="es">
                      <p>{quote}</p>
                      {LEAFLETS[id] && (
                        <a href={LEAFLETS[id]} className="mt-2 inline-block font-bold underline underline-offset-4">
                          {t("country.leaflet")}
                        </a>
                      )}
                    </OfficialText>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {mentioned.length > 0 && (
        <section className="border-3 border-dashed border-ink p-6">
          <h3 className="text-2xl font-extrabold">{t("groups.mentioned.title")}</h3>
          <p className="max-w-prose text-lg">{t("groups.mentioned.text")}</p>
          <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-2 type-display text-3xl">
            {mentioned.map((id) => (
              <li key={id}>{t(`vaccines.${id}.name`)}</li>
            ))}
          </ul>
          <a href="#exteriors" className="mt-4 inline-block text-lg font-bold underline underline-offset-4">
            {t("country.notices")}
          </a>
        </section>
      )}
    </div>
  );
}
