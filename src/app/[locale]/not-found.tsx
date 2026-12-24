import { useTranslations } from "next-intl";
import { button } from "@/components/button";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("error");
  return (
    <section className="px-5 pt-6 pb-20 sm:px-10">
      <h1 className="max-w-5xl font-display text-title">{t("notFound")}</h1>
      <p className="mt-6 text-lead">{t("notFoundText")}</p>
      <Link href="/" className={button({ className: "on-ink mt-6" })}>
        {t("home")}
      </Link>
    </section>
  );
}
