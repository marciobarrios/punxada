import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export function SiteFooter() {
  const t = useTranslations();
  return (
    <footer className="on-ink grid gap-6 bg-ink px-5 py-10 text-paper sm:px-10 lg:grid-cols-2 print:hidden">
      <p className="max-w-prose text-lead">{t("footer.disclaimer")}</p>
      <p className="self-end lg:text-right">
        {t("footer.independent")}{" "}
        <Link href="/fonts" className="text-pop underline underline-offset-4">
          {t("sources.title")}
        </Link>
      </p>
    </footer>
  );
}
