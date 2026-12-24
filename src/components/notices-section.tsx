import { useFormatter, useTranslations } from "next-intl";
import type { Country } from "@/lib/types";
import { Blocks } from "./official-text";
import { Section } from "./section";

export function NoticesSection({ maec }: { maec: Country["maec"] }) {
  const t = useTranslations("country");
  const format = useFormatter();
  if (maec === null) {
    return (
      <Section title={t("notices")} className="bg-paper">
        <p className="text-lead">{t("noNotices")}</p>
      </Section>
    );
  }
  const parts = [
    { title: t("health"), blocks: maec.health, open: true },
    { title: t("entryRequirements"), blocks: maec.entry, open: false },
    { title: t("general"), blocks: maec.notes, open: false },
  ];
  const updated = maec.updated
    ? t("noticesUpdated", { date: format.dateTime(new Date(maec.updated), { dateStyle: "long" }) })
    : t("noNoticesDate");
  return (
    <Section id="exteriors" title={t("notices")} intro={`${t("noticesIntro")} ${updated}`} className="bg-paper">
      <div className="border-t-3 border-ink">
        {parts
          .filter(({ blocks }) => blocks.length > 0)
          .map(({ title, blocks, open }) => (
            <details key={title} open={open} className="border-b-3 border-ink">
              <summary className="py-4 font-display text-3xl">
                <h3 className="inline">{title}</h3>
              </summary>
              <div className="pb-6">
                <Blocks blocks={blocks} />
              </div>
            </details>
          ))}
      </div>
      <a href={maec.url} className="mt-6 inline-block text-lg font-bold underline underline-offset-4">
        {t("readMaec")}
      </a>
    </Section>
  );
}
